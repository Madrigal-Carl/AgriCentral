import { translateChildren, useT } from "@/i18n";

export function StatusPill({ tone = "neutral", children }) {
  const t = useT();
  const map = {
    success: "bg-accent-soft text-foreground border-accent",
    warning: "bg-[#fff7e6] dark:bg-[#f59e0b]/15 text-foreground border-[#f59e0b]",
    danger: "bg-[#ffecec] dark:bg-danger-10 text-foreground border-danger",
    neutral: "bg-muted text-foreground border-border",
    info: "bg-[#e8f1ff] dark:bg-[#3b82f6]/15 text-foreground border-[#3b82f6]",
    purple: "bg-[#f3e8ff] dark:bg-[#8b5cf6]/15 text-foreground border-[#8b5cf6]",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 border-l-2 px-2.5 py-1 text-xs font-semibold capitalize ${map[tone]}`}
    >
      <span
        className={`h-1.5 w-1.5 ${
          tone === "success"
            ? "bg-accent"
            : tone === "warning"
              ? "bg-[#f59e0b]"
              : tone === "danger"
                ? "bg-danger"
                : tone === "info"
                  ? "bg-[#3b82f6]"
                  : tone === "purple"
                    ? "bg-[#8b5cf6]"
                    : "bg-secondary"
        }`}
      />
      {translateChildren(t, children)}
    </span>
  );
}
