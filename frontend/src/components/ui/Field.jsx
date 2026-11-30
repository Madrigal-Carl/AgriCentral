import { useT } from "@/i18n";

export function Field({ label, children, full, error, required }) {
  const t = useT();
  return (
    <div className={full ? "sm:col-span-2" : ""}>
      <label className="label-eyebrow mb-1.5 block">
        {t(label)}
        {required && <span className="ml-0.5 text-red-600" aria-hidden="true">*</span>}
      </label>
      {children}
      {error && <p className="mt-1 text-xs text-red-600">{t(error)}</p>}
    </div>
  );
}
