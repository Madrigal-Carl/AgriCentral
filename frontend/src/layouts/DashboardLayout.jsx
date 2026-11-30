import { useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Sidebar, Navbar } from "@/components/public";
import { TermsGate } from "@/components/legal/TermsGate";
import { canOpenPage } from "@/constants/permissions";
import useAuth from "@/hooks/useAuth";
import { useDashboardTheme } from "@/theme";

export default function Dashboardlayout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const { permissions } = useAuth();
  useDashboardTheme();

  // Pages are per role (/aew/farms), but admins can take a page's permission away from a role.
  const page = pathname.split("/")[2] ?? "";
  if (!canOpenPage(page, permissions)) return <Navigate to="/unauthorized" replace />;

  return (
    <div className="min-h-screen bg-background">
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="lg:pl-[240px]">
        <Navbar onMenu={() => setOpen(true)} />

        <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
          <Outlet />
        </main>
      </div>
      <TermsGate />
    </div>
  );
}
