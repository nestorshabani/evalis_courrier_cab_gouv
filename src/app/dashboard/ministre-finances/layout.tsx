// src/app/dashboard/ministre-finances/layout.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2, AlertTriangle, ChevronLeft } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import MinistreFinancesHeader from "./components/header";
import MinistreFinancesSidebar from "./components/sidebar";
import { Toaster } from "sonner";

interface MinistreFinancesLayoutProps {
  children: React.ReactNode;
}

export default function MinistreFinancesLayout({
  children,
}: MinistreFinancesLayoutProps) {
  const router = useRouter();
  const { user, isLoading, isAuthenticated } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [accessChecked, setAccessChecked] = useState(false);

  // Vérification des accès et permissions
  useEffect(() => {
    if (!isLoading) {
      // 1. Vérifier si l'utilisateur est authentifié
      if (!isAuthenticated || !user) {
        console.log(
          "🔐 Layout Ministre - Non authentifié, redirection vers login"
        );
        router.push("/login?error=auth-required");
        return;
      }

      // 2. Vérifier si l'utilisateur a le rôle MINISTRE_FINANCES
      if (user.role !== "MINISTRE_FINANCES") {
        console.log(
          `🔐 Layout Ministre - Rôle incorrect: ${user.role}, redirection`
        );

        // Rediriger vers le dashboard approprié selon le rôle
        const redirectPaths: Record<string, string> = {
          SUPER_ADMIN: "/dashboard",
          DIRECTEUR_CABINET: "/dashboard/directeur-cabinet",
          CONSEILLER: "/dashboard/conseiller",
          CHARGE_ETUDES: "/dashboard/charge-etudes",
          AGENT_RECEPTION: "/dashboard/agent-reception",
        };

        const redirectPath = redirectPaths[user.role] || "/dashboard";
        router.push(redirectPath);
        return;
      }

      // 3. Accès autorisé
      console.log("✅ Layout Ministre - Accès autorisé pour:", user.email);
      setAccessChecked(true);
    }
  }, [user, isLoading, isAuthenticated, router]);

  // Affichage pendant le chargement
  if (isLoading || !accessChecked) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
          <div className="space-y-2">
            <p className="text-lg font-semibold text-gray-900">
              Vérification des accès
            </p>
            <p className="text-gray-600">
              Chargement de l'espace Ministre des Finances...
            </p>
            <div className="flex items-center justify-center space-x-2 text-sm text-gray-500">
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
              <div
                className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"
                style={{ animationDelay: "0.2s" }}
              ></div>
              <div
                className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"
                style={{ animationDelay: "0.4s" }}
              ></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Si l'utilisateur n'est pas ministre après vérification
  if (user?.role !== "MINISTRE_FINANCES") {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-8 h-8 text-red-600" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">
            Accès non autorisé
          </h2>
          <p className="text-gray-600 mb-4">
            Vous n'avez pas les permissions nécessaires pour accéder à cet
            espace.
          </p>
          <button
            onClick={() => router.push("/dashboard")}
            className="flex items-center justify-center space-x-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors mx-auto"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Retour au tableau de bord</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <div
        className={`
        fixed inset-y-0 left-0 z-50 lg:z-auto lg:static lg:inset-auto
        transform transition-transform duration-300 ease-in-out lg:transform-none
        ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
      `}
      >
        <MinistreFinancesSidebar
          onClose={() => setSidebarOpen(false)}
          user={{
            ...user,
            role: user.role.toString(), // Conversion en string pour cohérence
          }}
        />
      </div>

      {/* Overlay mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-gray-600 bg-opacity-75 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 lg:ml-0">
        <MinistreFinancesHeader
          onMenuClick={() => setSidebarOpen(!sidebarOpen)}
          sidebarOpen={sidebarOpen}
          user={{
            ...user,
            role: user.role.toString(), 
          }}
        />

        <main className="flex-1 overflow-auto">{children}</main>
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
