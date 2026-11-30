import { useEffect, useState } from "react";
import { Eye, EyeOff, Languages, Moon, Palette, Sun } from "lucide-react";
import useAuth from "@/hooks/useAuth";
import useAuthStore from "@/stores/auth.store";
import { useUpdateUser } from "@/hooks/useUsers";
import { PageHeader } from "@/components/public";
import { Button } from "@/components/ui";
import { PhoneInput, phoneDigits } from "@/components/ui/PhoneInput";
import { PHONE_MESSAGE } from "@/schemas/rules";
import { useThemeStore } from "@/theme";
import { LANGUAGES, useLanguageStore, useT } from "@/i18n";
import { getErrorMessage } from "@/utils/getErrorMessage";

// One Preferences row: what it is on the left, a segmented control on the right (stacks on phones).
function PreferenceRow({ icon: Icon, label, description, options, value, onChange }) {
  return (
    <div className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md bg-accent-soft text-accent">
          <Icon className="h-4 w-4" />
        </span>
        <div>
          <div className="text-sm font-semibold text-foreground">{label}</div>
          <p className="text-xs text-secondary">{description}</p>
        </div>
      </div>
      <div role="radiogroup" aria-label={label} className="inline-flex self-start rounded-md border border-border bg-background p-0.5 sm:self-auto">
        {options.map((o) => {
          const selected = value === o.value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(o.value)}
              className={`inline-flex min-w-[88px] items-center justify-center gap-1.5 rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                selected ? "bg-surface text-foreground shadow-sm ring-1 ring-border" : "text-secondary hover:text-foreground"
              }`}
            >
              {o.icon && <o.icon className={`h-4 w-4 ${selected ? "text-accent" : ""}`} />}
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Field({ label, ...rest }) {
  return (
    <label className="block">
      <span className="label-eyebrow !text-[10px]">{label}</span>
      <input
        {...rest}
        className="mt-2 block w-full border border-border bg-surface px-3 py-2.5 text-sm text-foreground outline-none focus:border-foreground"
      />
    </label>
  );
}

function PasswordField({ label, visible, onToggleVisible, ...rest }) {
  return (
    <label className="block">
      <span className="label-eyebrow !text-[10px]">{label}</span>
      <div className="relative mt-2">
        <input
          {...rest}
          type={visible ? "text" : "password"}
          className="block w-full border border-border bg-surface px-3 py-2.5 pr-10 text-sm text-foreground outline-none focus:border-foreground"
        />
        <button
          type="button"
          onClick={onToggleVisible}
          tabIndex={-1}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-secondary hover:text-foreground"
          aria-label={visible ? "Hide password" : "Show password"}
        >
          {visible ? (
            <EyeOff className="h-4 w-4" />
          ) : (
            <Eye className="h-4 w-4" />
          )}
        </button>
      </div>
    </label>
  );
}

function Section({ title, description, children }) {
  return (
    <section className="bg-surface border border-border rounded-lg">
      <header className="border-b border-border px-6 py-5">
        <h2 className="font-display text-lg text-foreground">{title}</h2>
        {description && (
          <p className="mt-1 text-sm text-secondary">{description}</p>
        )}
      </header>
      <div className="p-6">{children}</div>
    </section>
  );
}

const blankForm = {
  fullname: "",
  email: "",
  contactNumber: "",
  current: "",
  next: "",
  confirm: "",
};

export function SettingsPage() {
  const { user } = useAuth();
  const t = useT();
  const { theme, setTheme } = useThemeStore();
  const { language, setLanguage } = useLanguageStore();
  // useAuth's `user` comes from this Zustand store, not React Query — so
  // after we PATCH our own user record, invalidating React Query's user
  // cache does nothing for the header/avatar's idea of "me". Re-pull it
  // from the store directly so we can refresh it after a successful save.
  const fetchCurrentUser = useAuthStore((state) => state.fetchCurrentUser);

  const [form, setForm] = useState(blankForm);
  const [showPassword, setShowPassword] = useState({
    current: false,
    next: false,
    confirm: false,
  });
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // useAuth's `user` loads asynchronously (fetchCurrentUser runs in an
  // effect inside useAuth), so it's still null on first render here.
  // Re-sync whenever it actually becomes available/changes, otherwise the
  // fields just stay permanently blank.
  useEffect(() => {
    if (user) {
      setForm((s) => ({
        ...s,
        fullname: user.fullname ?? "",
        email: user.email ?? "",
        contactNumber: phoneDigits(user.contactNumber),
      }));
    }
  }, [user]);

  const update = (k) => (e) => setForm((s) => ({ ...s, [k]: e.target.value }));
  const toggleShowPassword = (k) =>
    setShowPassword((s) => ({ ...s, [k]: !s[k] }));

  const { mutateAsync: updateUserMutateAsync, isPending: isSaving } =
    useUpdateUser({
      onError: (err) => {
        setError(
          err?.response?.data?.message ||
            err.message ||
            "Failed to save changes",
        );
      },
    });

  const handleCancel = () => {
    setError(null);
    setSuccess(null);
    setShowPassword({ current: false, next: false, confirm: false });
    setForm({
      ...blankForm,
      fullname: user?.fullname ?? "",
      email: user?.email ?? "",
      contactNumber: phoneDigits(user?.contactNumber),
    });
  };

  const handleSave = async () => {
    setError(null);
    setSuccess(null);

    if (!user?._id) return;

    if (form.contactNumber && !/^9\d{9}$/.test(form.contactNumber)) {
      setError(t(PHONE_MESSAGE));
      return;
    }

    const wantsPasswordChange = form.next || form.confirm || form.current;

    if (wantsPasswordChange) {
      if (!form.current) {
        setError(t("Enter your current password to set a new one."));
        return;
      }
      if (!form.next) {
        setError(t("Enter a new password."));
        return;
      }
      if (form.next !== form.confirm) {
        setError(t("New password and confirmation don't match."));
        return;
      }
    }

    const payload = {
      id: user._id,
      fullname: form.fullname,
      email: form.email,
      ...(form.contactNumber ? { contactNumber: form.contactNumber } : {}),
      ...(wantsPasswordChange ? { password: form.next, currentPassword: form.current } : {}),
    };

    try {
      await updateUserMutateAsync(payload);
      await fetchCurrentUser();
      setForm((s) => ({ ...s, current: "", next: "", confirm: "" }));
      setShowPassword({ current: false, next: false, confirm: false });
      setSuccess(t("Settings saved."));
    } catch (err) {
      setError(t(getErrorMessage(err, "Failed to save changes")));
    }
  };

  return (
    <div>
      <PageHeader
        title={t("Settings")}
        subtitle={t("Account preferences and security.")}
      />

      {error && (
        <div className="mb-4 rounded-md bg-red-50 dark:bg-danger-10 px-3 py-2 text-sm text-red-600 dark:text-danger">
          {error}
        </div>
      )}
      {success && (
        <div className="mb-4 rounded-md bg-green-50 dark:bg-accent-soft px-3 py-2 text-sm text-green-700 dark:text-accent">
          {success}
        </div>
      )}

      <div className="space-y-6">
        <Section
          title={t("Profile Information")}
          description={t("This information is visible to your team.")}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label={t("Full Name")}
              value={form.fullname}
              onChange={update("fullname")}
            />
            <Field
              label={t("Email")}
              type="email"
              value={form.email}
              onChange={update("email")}
            />
            <label className="block">
              <span className="label-eyebrow !text-[10px]">{t("Contact Number")}</span>
              <PhoneInput className="mt-2" value={form.contactNumber} onChange={update("contactNumber")} />
            </label>
          </div>
        </Section>

        <Section
          title={t("Preferences")}
          description={t("Saved on this device.")}
        >
          <div className="divide-y divide-border">
            <PreferenceRow
              icon={Palette}
              label={t("Theme")}
              description={t("Dark mode applies to the dashboard only.")}
              value={theme}
              onChange={setTheme}
              options={[
                { value: "light", label: t("Light"), icon: Sun },
                { value: "dark", label: t("Dark"), icon: Moon },
              ]}
            />
            <PreferenceRow
              icon={Languages}
              label={t("Language")}
              description={t("Menus, buttons and labels.")}
              value={language}
              onChange={setLanguage}
              options={LANGUAGES}
            />
          </div>
        </Section>

        <Section
          title={t("Change Password")}
          description={t("Use a strong password you don't use elsewhere. Leave blank to keep your current password.")}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <PasswordField
              label={t("Current Password")}
              value={form.current}
              onChange={update("current")}
              visible={showPassword.current}
              onToggleVisible={() => toggleShowPassword("current")}
            />
            <PasswordField
              label={t("New Password")}
              value={form.next}
              onChange={update("next")}
              visible={showPassword.next}
              onToggleVisible={() => toggleShowPassword("next")}
            />
            <PasswordField
              label={t("Confirm Password")}
              value={form.confirm}
              onChange={update("confirm")}
              visible={showPassword.confirm}
              onToggleVisible={() => toggleShowPassword("confirm")}
            />
          </div>
        </Section>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={handleCancel} disabled={isSaving}>
            {t("Cancel")}
          </Button>
          <Button variant="accent" onClick={handleSave} disabled={isSaving}>
            {isSaving ? t("Saving…") : t("Save Changes")}
          </Button>
        </div>
      </div>
    </div>
  );
}
