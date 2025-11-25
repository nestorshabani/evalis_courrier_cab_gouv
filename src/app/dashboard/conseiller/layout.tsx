// src/app/dashboard/conseiller/layout.tsx

import { AuthServerService } from "@/lib/auth-server";
import { redirect } from "next/navigation";
import { Toaster } from "sonner";
import ConseillerSidebar from "./components/conseiller-sidebar";
import ConseillerHeader from "./components/conseiller-header";

function isConseiller(role: string): boolean {
  return role === "CONSEILLER";
}

function DashboardFooter() {
  return (
    <footer className="bg-white border-t border-gray-200 px-8 py-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600">
          © {new Date().getFullYear()} Cabinet du Gouverneur
        </p>
        <p className="text-sm text-gray-500">
          Système de Gestion Administrative
        </p>
      </div>
    </footer>
  );
}

export default async function ConseillerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  console.log("🔐 ConseillerLayout - Début (LAYOUT INDÉPENDANT)");

  let user;
  try {
    user = await AuthServerService.getCurrentUser();
    console.log(
      "🔐 ConseillerLayout - User:",
      user ? `${user.email} (${user.role})` : "NULL"
    );
  } catch (error) {
    console.error("🔐 ConseillerLayout - Erreur:", error);
    user = null;
  }

  if (!user) {
    console.log("🔐 ConseillerLayout - REDIRECTION VERS LOGIN");
    redirect("/login?error=auth-required");
  }

  if (!isConseiller(user.role)) {
    console.log(`🚫 ConseillerLayout - Accès refusé pour rôle: ${user.role}`);
    redirect("/non-autorise");
  }

  console.log("✅ ConseillerLayout - Affichage layout indépendant");

  return (
    <div className="flex h-screen bg-gray-50">
      <ConseillerSidebar user={user} />
      <div className="flex-1 flex flex-col min-w-0">
        <ConseillerHeader user={user} />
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
          },
        }}
      />
    </div>
  );
}
