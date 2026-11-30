import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { primaryButtonClass } from "@/components/auth/authStyles";
import { verifyEmail } from "@/services/auth.service";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { useT } from "@/i18n";
import { AuthCard } from "./AuthCard";

// Opened from the emailed link. useQuery (not an effect) so StrictMode's double render can't spend the single-use token twice.
export default function VerifyEmailPage() {
  const t = useT();
  const token = useSearchParams()[0].get("token") ?? "";
  const { data, error, isPending } = useQuery({
    queryKey: ["verify-email", token],
    queryFn: () => verifyEmail(token),
    enabled: Boolean(token),
    retry: false,
    staleTime: Infinity,
    gcTime: Infinity,
  });

  const signIn = (
    <Link to="/auth" className={`${primaryButtonClass} mt-6 w-full`}>
      {t("Go to sign in")}
    </Link>
  );

  if (!token || error) {
    return (
      <AuthCard title={t("Link not valid")}>
        <p>{t(token ? getErrorMessage(error) : "This verification link is incomplete.")}</p>
        <p className="mt-2">{t("Sign in with your email and password and we'll send you a new link.")}</p>
        {signIn}
      </AuthCard>
    );
  }
  if (isPending) return <AuthCard title={t("Verifying your email…")}><p>{t("This only takes a moment.")}</p></AuthCard>;

  return (
    <AuthCard title={t("Email verified")}>
      <p>
        {data.pendingApproval
          ? t("Thank you! An administrator will now review your account. We'll email you once it's approved.")
          : t("Thank you! You can now sign in.")}
      </p>
      {signIn}
    </AuthCard>
  );
}
