// src/app/dashboard/directeur-cabinet/layout.tsx
import { AuthServerService } from "@/lib/auth-server";
import { redirect } from "next/navigation";
import DirecteurCabinetSidebar from "./components/directeur-cabinet-sidebar";
import DirecteurCabinetHeader from "./components/directeur-cabinet-header";
import { Toaster } from "sonner";

function isDirecteurCabinet(role: string): boolean {
  return role === "DIRECTEUR_CABINET";
}

function DashboardFooter() {
  return (
    <footer className="bg-white border-t border-gray-200 px-8 py-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600">
          © {new Date().getFullYear()} Cabinet du Gouverneur du Maniema
        </p>
        <p className="text-sm text-gray-500">
          Système de Gestion Administrative
        </p>
      </div>
    </footer>
  );
}

export default async function DirecteurCabinetLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  console.log("🔐 DirecteurCabinetLayout - Début (LAYOUT INDÉPENDANT)");

  let user;
  try {
    user = await AuthServerService.getCurrentUser();
    console.log(
      "🔐 DirecteurCabinetLayout - User:",
      user ? `${user.email} (${user.role})` : "NULL"
    );
  } catch (error) {
    console.error("🔐 DirecteurCabinetLayout - Erreur:", error);
    user = null;
  }

  if (!user) {
    console.log("🔐 DirecteurCabinetLayout - REDIRECTION VERS LOGIN");
    redirect("/login?error=auth-required");
  }

  if (!isDirecteurCabinet(user.role)) {
    console.log(
      `🚫 DirecteurCabinetLayout - Accès refusé pour rôle: ${user.role}`
    );
    redirect("/non-autorise");
  }

  console.log("✅ DirecteurCabinetLayout - Affichage layout indépendant");

  return (
    <div className="flex h-screen bg-gray-50">
      <DirecteurCabinetSidebar user={user} />
      <div className="flex-1 flex flex-col min-w-0">
        <DirecteurCabinetHeader user={user} />
        <main className="flex-1 overflow-auto p-6 bg-gray-50">{children}</main>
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
          },
        }}
      />
    </div>
  );
}
