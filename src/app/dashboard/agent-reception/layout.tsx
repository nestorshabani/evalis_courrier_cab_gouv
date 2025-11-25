//src/app/dashboard/agent-reception/layout:tsx
import { AuthServerService } from "@/lib/auth-server";
import { redirect } from "next/navigation";
import { Toaster } from "sonner";
import AgentReceptionSidebar from "./components/agent-reception-sidebar";
import AgentReceptionHeader from "./components/agent-reception-header";

function isAgentReception(role: string): boolean {
  return role === "AGENT_RECEPTION";
}

function DashboardFooter() {
  return (
    <footer className="bg-white border-t border-gray-200 px-8 py-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600">
          © {new Date().getFullYear()} Cabinet du Gouverneur - du Maniema
        </p>
        <p className="text-sm text-gray-500">
          Système de Gestion Administrative
        </p>
      </div>
    </footer>
  );
}

export default async function AgentReceptionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  console.log("🔐 AgentReceptionLayout - Début (LAYOUT INDÉPENDANT)");

  let user;
  try {
    user = await AuthServerService.getCurrentUser();
    console.log(
      "🔐 AgentReceptionLayout - User:",
      user ? `${user.email} (${user.role})` : "NULL"
    );
  } catch (error) {
    console.error("🔐 AgentReceptionLayout - Erreur:", error);
    user = null;
  }

  if (!user) {
    console.log("🔐 AgentReceptionLayout - REDIRECTION VERS LOGIN");
    redirect("/login?error=auth-required");
  }

  if (!isAgentReception(user.role)) {
    console.log(
      `🚫 AgentReceptionLayout - Accès refusé pour rôle: ${user.role}`
    );
    redirect("/non-autorise");
  }

  console.log("✅ AgentReceptionLayout - Affichage layout indépendant");

  return (
    <div className="flex h-screen bg-gray-50">
      <AgentReceptionSidebar user={user} />
      <div className="flex-1 flex flex-col min-w-0">
        <AgentReceptionHeader user={user} />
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
      />
    </div>
  );
}
