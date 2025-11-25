// src/app/dashboard/layout.tsx
import { AuthServerService } from "@/lib/auth-server";
import DashboardSidebar from "./components/sidebar";
import DashboardHeader from "./components/header";
import DashboardFooter from "./components/footer";
import { Toaster } from "sonner";
import { redirect } from "next/navigation";

// Rôles qui ont leur propre layout COMPLET
const ROLES_AVEC_LAYOUT_PROPRE = [
  "DIRECTEUR_CABINET",
  "AGENT_RECEPTION",
  "CHARGE_ETUDES",
  "CONSEILLER",
  "MINISTRE_FINANCES",
];

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let user;
  try {
    user = await AuthServerService.getCurrentUser();
    console.log(
      "🔐 DashboardLayout - User:",
      user ? `${user.email} (${user.role})` : "NULL"
    );
  } catch (error) {
    console.error("🔐 DashboardLayout - Erreur:", error);
    redirect("/login?error=auth-required");
  }

  if (!user) {
    console.log("🔐 DashboardLayout - REDIRECTION VERS LOGIN");
    redirect("/login?error=auth-required");
  }

  // ⭐⭐⭐ SOLUTION RADICALE : Bypass par ROLE au lieu de pathname ⭐⭐⭐
  const aLayoutPropre = ROLES_AVEC_LAYOUT_PROPRE.includes(user.role);

  console.log("🔍 DEBUG Layout - aLayoutPropre (par rôle):", aLayoutPropre);
  console.log("🔍 DEBUG Layout - user role:", user.role);

  if (aLayoutPropre) {
    console.log(
      "🔐 DashboardLayout - Rôle avec layout propre → bypass layout général"
    );
    return <>{children}</>;
  }

  console.log(
    "✅ DashboardLayout - Affichage layout général dashboard (Super Admin seulement)"
  );

  return (
    <div className="flex h-screen bg-gray-50">
      <DashboardSidebar user={user} />
      <div className="flex-1 flex flex-col min-w-0">
        <DashboardHeader user={user} />
        <main className="flex-1 overflow-auto p-6">{children}</main>
        <DashboardFooter />
      </div>
      <Toaster
        position="top-right"
        duration={4000}
        expand={true}
        closeButton
        richColors
        theme="light"
        toastOptions={{
          style: {
            background: "white",
            color: "#1f2937",
            border: "1px solid #e5e7eb",
            borderRadius: "12px",
            boxShadow: "0 4px 12px rgba(0, 0, 0, 0.1)",
            fontSize: "14px",
            fontWeight: "500",
            fontFamily: "system-ui, -apple-system, sans-serif",
          },
        }}
      />
    </div>
  );
}
