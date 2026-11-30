import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Lock } from "lucide-react";
import { PageHeader } from "@/components/public";
import { Button } from "@/components/ui";
import { getRoles, updateRolePermissions } from "@/services/role.service";
import useAuthStore from "@/stores/auth.store";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { useT } from "@/i18n";

const GROUP_LABELS = {
  dashboard: "Dashboard",
  analytics: "Analytics",
  map: "Farm Maps",
  associations: "Associations",
  farmers: "Farmers",
  farms: "Farms",
  crops: "Crops",
  equipments: "Equipment",
  livestocks: "Livestock",
  reports: "Reports",
  requests: "Requests",
  users: "Users",
  maintenance: "Maintenance",
};

// Admin page: which permissions each role holds (the `roles` collection). Changes apply on save.
export function RolesPage() {
  const t = useT();
  const queryClient = useQueryClient();
  const { data, isLoading, isError, error } = useQuery({ queryKey: ["roles"], queryFn: getRoles });
  const [edits, setEdits] = useState({}); // role slug → permission slugs, only for roles changed here
  const [message, setMessage] = useState(null);

  const roles = data?.roles ?? [];
  const groups = useMemo(() => {
    const byGroup = new Map();
    for (const p of data?.permissions ?? []) byGroup.set(p.group, [...(byGroup.get(p.group) ?? []), p]);
    return [...byGroup];
  }, [data]);

  const held = (role) => edits[role.slug] ?? role.permissions;
  const toggle = (role, slug) => {
    const current = held(role);
    const next = current.includes(slug) ? current.filter((s) => s !== slug) : [...current, slug];
    setMessage(null);
    setEdits((e) => ({ ...e, [role.slug]: next }));
  };
  const changed = roles.filter((r) => edits[r.slug] && [...edits[r.slug]].sort().join() !== [...r.permissions].sort().join());

  const save = useMutation({
    mutationFn: () => Promise.all(changed.map((r) => updateRolePermissions(r.slug, edits[r.slug]))),
    onSuccess: async () => {
      setEdits({});
      setMessage({ tone: "success", text: t("Permissions saved.") });
      await queryClient.invalidateQueries({ queryKey: ["roles"] });
      await useAuthStore.getState().fetchCurrentUser(); // your own menu and buttons follow the new permissions
    },
    onError: (err) => setMessage({ tone: "danger", text: t(getErrorMessage(err, "Failed to save changes")) }),
  });

  return (
    <div>
      <PageHeader
        title="Roles & Permissions"
        subtitle="Choose what each role can do. Changes apply to everyone with that role."
        action={
          <div className="flex gap-2">
            <Button variant="outline" disabled={!changed.length || save.isPending} onClick={() => setEdits({})}>
              Cancel
            </Button>
            <Button variant="accent" disabled={!changed.length || save.isPending} onClick={() => save.mutate()}>
              {save.isPending ? "Saving…" : "Save Changes"}
            </Button>
          </div>
        }
      />

      {message && (
        <div
          role="status"
          className={`mb-4 rounded-md px-3 py-2 text-sm ${
            message.tone === "success" ? "bg-accent-soft text-foreground" : "bg-red-50 text-red-600 dark:bg-danger-10 dark:text-danger"
          }`}
        >
          {message.text}
        </div>
      )}
      {isError && (
        <div className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-danger-10 dark:text-danger">
          {t(getErrorMessage(error, "Failed to load roles"))}
        </div>
      )}

      <div className="overflow-x-auto border border-border bg-surface">
        <table className="w-full min-w-[720px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="label-eyebrow px-4 py-3 text-left">{t("Permission")}</th>
              {roles.map((r) => (
                <th key={r.slug} className="label-eyebrow px-3 py-3 text-center">
                  {r.name}
                  {changed.includes(r) && <span className="ml-1 text-accent" title={t("Unsaved changes")}>•</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td colSpan={roles.length + 1} className="px-4 py-8 text-center text-secondary">
                  {t("Loading…")}
                </td>
              </tr>
            )}
            {groups.map(([group, permissions]) => [
              <tr key={group} className="bg-muted">
                <td colSpan={roles.length + 1} className="label-eyebrow px-4 py-2">
                  {t(GROUP_LABELS[group] ?? group)}
                </td>
              </tr>,
              ...permissions.map((p) => (
                <tr key={p.slug} className="border-t border-border">
                  <td className="px-4 py-2.5 text-foreground">{t(p.name)}</td>
                  {roles.map((r) => {
                    const locked = r.locked.includes(p.slug);
                    return (
                      <td key={r.slug} className="px-3 py-2.5 text-center">
                        {locked ? (
                          <Lock className="mx-auto h-4 w-4 text-secondary" aria-label={t("Always on for this role")} />
                        ) : (
                          <input
                            type="checkbox"
                            className="h-4 w-4 cursor-pointer accent-[var(--accent)]"
                            aria-label={`${r.name}: ${p.name}`}
                            checked={held(r).includes(p.slug)}
                            onChange={() => toggle(r, p.slug)}
                          />
                        )}
                      </td>
                    );
                  })}
                </tr>
              )),
            ])}
          </tbody>
        </table>
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-xs text-secondary">
        <Lock className="h-3.5 w-3.5" />
        {t("Admins always keep Manage users and Manage roles and permissions, so no one gets locked out.")}
      </p>
    </div>
  );
}
