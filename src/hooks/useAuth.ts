// src/hooks/useAuth.ts
import { useState, useEffect, useCallback } from "react";

export interface User {
  id: string;
  email: string;
  nom: string;
  prenom?: string | null;
  telephone?: string | null;
  role: string;
  coordinationId?: string | null;
  estActif: boolean;
  derniereConnexion?: Date | null;
}

interface AuthResponse {
  success: boolean;
  user?: User;
  error?: string;
}

interface UseAuthReturn {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  hasRole: (role: string | string[]) => boolean;
  refreshUser: () => Promise<void>;
}

export function useAuth(): UseAuthReturn {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchCurrentUser = useCallback(async (): Promise<User | null> => {
    try {
      let token: string | null = null;
      if (typeof window !== "undefined") {
        token = localStorage.getItem("auth-token");
      }

      console.log("🔐 useAuth - Token présent:", !!token);

      if (!token) {
        console.log("🔐 useAuth - Aucun token trouvé");
        return null;
      }

      const response = await fetch("/api/auth/me", {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      console.log("🔐 useAuth - Réponse API:", response.status);

      if (response.ok) {
        const result: AuthResponse = await response.json();
        console.log("🔐 useAuth - Données reçues:", result);

        if (result.success && result.user) {
          console.log("✅ useAuth - Utilisateur récupéré:", result.user.role);
          return result.user;
        } else {
          console.log("❌ useAuth - Réponse API invalide:", result);
          //  NETTOYER SI TOKEN INVALIDE
          if (typeof window !== "undefined") {
            localStorage.removeItem("auth-token");
          }
        }
      } else {
        console.log("❌ useAuth - Erreur HTTP:", response.status);
        //  NETTOYER SI ERREUR 401
        if (response.status === 401) {
          if (typeof window !== "undefined") {
            localStorage.removeItem("auth-token");
          }
        }
      }

      return null;
    } catch (error) {
      console.error("🔐 useAuth - Erreur récupération utilisateur:", error);
      return null;
    }
  }, []);

  const refreshUser = useCallback(async () => {
    console.log("🔄 useAuth - Rafraîchissement utilisateur");
    const userData = await fetchCurrentUser();
    setUser(userData);
  }, [fetchCurrentUser]);

  useEffect(() => {
    const initAuth = async () => {
      try {
        setIsLoading(true);
        console.log("🔄 useAuth - Initialisation...");
        const userData = await fetchCurrentUser();
        console.log("🔄 useAuth - Utilisateur après fetch:", userData);
        setUser(userData);
      } catch (error) {
        console.error("🔐 useAuth - Erreur initialisation:", error);
        setUser(null);
      } finally {
        setIsLoading(false);
        console.log("🔐 useAuth - Chargement terminé");
      }
    };

    initAuth();
  }, [fetchCurrentUser]);

  const hasRole = useCallback(
    (role: string | string[]): boolean => {
      if (!user) {
        console.log("🔐 hasRole - Aucun utilisateur");
        return false;
      }

      const hasAccess = Array.isArray(role)
        ? role.includes(user.role)
        : user.role === role;

      console.log(`🔐 hasRole - ${user.role} vs ${role}: ${hasAccess}`);
      return hasAccess;
    },
    [user]
  );

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
    hasRole,
    refreshUser,
  };
}
