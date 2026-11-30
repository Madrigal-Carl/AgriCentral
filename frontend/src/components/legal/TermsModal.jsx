import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, X } from "lucide-react";
import { getCurrentLegal } from "@/services/legal.service";
import { useT } from "@/i18n";

const TABS = ["terms", "privacy"];

export const useLegal = (enabled = true) =>
  useQuery({ queryKey: ["legal", "current"], queryFn: getCurrentLegal, staleTime: Infinity, enabled });

/**
 * Terms and Conditions + Privacy Policy (from KapeKonek). Text comes from `GET /legal/current`.
 * `mode="read"`: Close / I agree. `mode="accept"`: can't be dismissed; a checkbox, then Sign out / Agree and continue.
 */
export function TermsModal({ mode = "read", tab: initialTab = "terms", pending, error, onClose, onAgree, onSignOut }) {
  const t = useT();
  const accept = mode === "accept";
  const [tab, setTab] = useState(initialTab);
  const [checked, setChecked] = useState(false);
  const legal = useLegal();
  const doc = legal.data?.[tab];
  const label = tab === "terms" ? t("Terms and Conditions") : t("Privacy Policy");

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-foreground-40 p-4" onClick={accept ? undefined : onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="terms-title"
        className="flex max-h-[90vh] w-full max-w-[640px] flex-col overflow-hidden border border-border bg-surface shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="relative shrink-0 px-6 pt-5">
          <span className="label-eyebrow">{accept ? t("Before you start") : "AgriCentral"}</span>
          <h2 id="terms-title" className="mt-1.5 text-xl font-semibold text-foreground">{accept ? t("Agree to our terms") : label}</h2>
          {accept && <p className="mt-1 text-sm text-secondary">{t("We updated our terms. Read and agree to them to keep using AgriCentral.")}</p>}
          {!accept && (
            <button type="button" aria-label={t("Close")} onClick={onClose} className="absolute right-4 top-4 grid h-9 w-9 place-items-center text-secondary hover:bg-muted hover:text-foreground">
              <X className="h-4 w-4" />
            </button>
          )}
          <div role="tablist" className="mt-4 flex gap-1 border-b border-border">
            {TABS.map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={`-mb-px border-b-2 px-3.5 py-2.5 text-sm ${tab === key ? "border-accent font-semibold text-foreground" : "border-transparent text-secondary hover:text-foreground"}`}
              >
                {key === "terms" ? t("Terms and Conditions") : t("Privacy Policy")}
              </button>
            ))}
          </div>
        </header>
        <div role="tabpanel" tabIndex={0} className="min-h-0 flex-1 overflow-y-auto px-6 pb-5 pt-4 outline-none">
          {legal.isPending ? (
            <div className="grid place-items-center py-10 text-secondary"><Loader2 className="h-5 w-5 animate-spin" /></div>
          ) : legal.isError ? (
            <p role="alert" className="text-sm text-secondary">{t("We couldn’t load the terms. Check your connection and try again.")}</p>
          ) : (
            <>
              <p className="mb-4 text-xs text-secondary">{`${t("Version")} ${legal.data.version}.0 · ${t("Last updated")} ${legal.data.updatedAt}`}</p>
              <div className="flex flex-col gap-4">
                {doc.map((section) => (
                  <section key={section.heading}>
                    <h3 className="text-[14.5px] font-semibold text-foreground">{section.heading}</h3>
                    {section.paragraphs.map((p) => <p key={p.slice(0, 40)} className="mt-1.5 text-[13.5px] leading-relaxed text-secondary">{p}</p>)}
                  </section>
                ))}
              </div>
            </>
          )}
        </div>
        <footer className="flex shrink-0 flex-col gap-3 border-t border-border bg-muted-30 px-6 py-4">
          {accept && (
            <label className="flex cursor-pointer items-start gap-2.5 text-[13.5px] text-foreground">
              <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[#00A36C]" />
              {t("I’ve read and agree to the Terms and Conditions and the Privacy Policy.")}
            </label>
          )}
          {error && <p role="alert" className="text-[13px] text-danger">{error}</p>}
          <div className="flex flex-wrap justify-end gap-2.5">
            <button type="button" onClick={accept ? onSignOut : onClose} className="border border-border px-4 py-2 text-sm text-foreground hover:bg-muted">
              {accept ? t("Sign out") : t("Close")}
            </button>
            <button
              type="button"
              disabled={(accept && !checked) || !legal.data || pending}
              onClick={() => onAgree(legal.data.version)}
              className="inline-flex items-center gap-2 bg-accent px-4 py-2 text-sm font-medium text-accent-foreground disabled:opacity-50"
            >
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}
              {accept ? t("Agree and continue") : t("I agree")}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
