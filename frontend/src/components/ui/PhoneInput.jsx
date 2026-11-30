import { forwardRef } from "react";

// The 10 local digits after +63: drops a leading 63 or 0 from a pasted number, keeps digits only.
export const phoneDigits = (phone) => {
  const digits = String(phone ?? "").replace(/\D/g, "");
  const local = digits.startsWith("63") && digits.length > 10 ? digits.slice(2) : digits.startsWith("0") ? digits.slice(1) : digits;
  return local.slice(0, 10);
};

/**
 * Mobile number (from KapeKonek): a fixed "+63" prefix, then the 10 digits after it (9XXXXXXXXX).
 * Only digits stay in the field. Works with react-hook-form `register`.
 */
export const PhoneInput = forwardRef(function PhoneInput({ className = "", invalid, onChange, ...props }, ref) {
  const keepDigits = (e) => {
    const digits = phoneDigits(e.target.value);
    if (digits !== e.target.value) e.target.value = digits;
    onChange?.(e);
  };
  return (
    <div
      className={`flex items-stretch overflow-hidden border bg-surface focus-within:border-foreground ${
        invalid ? "border-danger" : "border-border"
      } ${className}`}
    >
      <span aria-hidden="true" className="flex shrink-0 items-center border-r border-border bg-muted px-3 text-sm font-medium text-secondary">
        +63
      </span>
      {/* No maxLength: the browser would cut a pasted 0917… number before keepDigits trims the 0. */}
      <input
        ref={ref}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        placeholder="9XX XXX XXXX"
        aria-invalid={invalid || undefined}
        className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-sm text-foreground outline-none placeholder:text-secondary"
        onChange={keepDigits}
        {...props}
      />
    </div>
  );
});
