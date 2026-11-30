import { Link } from "react-router-dom";
import { primaryButtonClass } from "@/components/auth/authStyles";
import { useT } from "@/i18n";
import { AuthCard } from "./AuthCard";

export default function UnauthorizedPage() {
  const t = useT();
  return (
    <AuthCard title={t("Unauthorized")}>
      <p>{t("You are not authorized to access this page.")}</p>
      <Link to="/redirect" className={`${primaryButtonClass} mt-6 w-full`}>
        {t("Back to my dashboard")}
      </Link>
    </AuthCard>
  );
}
