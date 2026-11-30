import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui";
import { useT } from "@/i18n";

// Confirms restoring an archived record; every page opens it through useRestore().ask().
export function RestoreConfirmModal({ name, error, busy, onCancel, onConfirm }) {
  const t = useT();
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground-40 p-4"
      onClick={busy ? undefined : onCancel}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="restore-title"
        className="w-full max-w-sm bg-surface border border-border shadow-xl p-6 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 grid h-12 w-12 place-items-center bg-accent-soft text-accent">
          <RotateCcw className="h-6 w-6" />
        </div>
        <h3 id="restore-title" className="font-display text-lg tracking-tight text-foreground mb-1">
          {t("Restore Record?")}
        </h3>
        <p className="text-sm text-secondary mb-4">
          {t("Are you sure you want to restore")}{" "}
          {name && <strong className="text-foreground">{name}</strong>}?{" "}
          {t("It will appear in the active list again.")}
        </p>
        {error && (
          <p className="mb-4 rounded-md bg-red-50 dark:bg-danger-10 px-3 py-2 text-sm text-red-600 dark:text-danger">
            {t(error)}
          </p>
        )}
        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
          <Button variant="accent" onClick={onConfirm} disabled={busy} autoFocus>
            {busy ? t("Restoring…") : t("Restore")}
          </Button>
        </div>
      </div>
    </div>
  );
}
