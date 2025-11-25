// src/hooks/useRequireAuth.ts
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./useAuth";

interface UseRequireAuthOptions {
  requiredRole?: string | string[];
  redirectTo?: string;
}

interface UseRequireAuthReturn {
  user: ReturnType<typeof useAuth>["user"];
  isLoading: boolean;
  isAuthenticated: boolean;
  hasRequiredRole: boolean;
  isAuthorized: boolean;
}

export function useRequireAuth(
  options: UseRequireAuthOptions = {}
): UseRequireAuthReturn {
  const { user, isLoading, isAuthenticated, hasRole } = useAuth();
  const router = useRouter();
  const { requiredRole, redirectTo = "/login" } = options;
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [hasChecked, setHasChecked] = useState(false);

  useEffect(() => {
    // ⛔ Ne rien faire si encore en chargement
    if (isLoading) {
      console.log("🔐 useRequireAuth - En cours de chargement...");
      return;
    }

    // ⛔ Éviter les vérifications multiples
    if (hasChecked) {
      return;
    }

    setHasChecked(true);
    console.log("🔐 useRequireAuth - Vérification des permissions...");

    // ✅ Le middleware gère déjà l'authentification de base
    // On ne fait que vérifier les rôles spécifiques si besoin

    if (requiredRole && user && !hasRole(requiredRole)) {
      console.log(
        "🚫 useRequireAuth - Rôle insuffisant:",
        user.role,
        "requis:",
        requiredRole
      );
      // ✅ Redirection douce vers le dashboard
      setTimeout(() => {
        router.replace("/dashboard");
      }, 100);
      return;
    }

    // ✅ Tout est bon - autoriser l'accès
    console.log("✅ useRequireAuth - Accès autorisé pour le rôle:", user?.role);
    setIsAuthorized(true);
  }, [
    isAuthenticated,
    isLoading,
    user,
    requiredRole,
    hasRole,
    router,
    redirectTo,
    hasChecked,
  ]);

  return {
    user,
    isLoading,
    isAuthenticated,
    hasRequiredRole: requiredRole ? hasRole(requiredRole) : true,
    isAuthorized,
  };
}
