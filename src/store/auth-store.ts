// src/store/auth-store.ts
// Store d'authentification et utilisateur

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { RoleUtilisateur } from "@prisma/client";

// Interface COHÉRENTE avec notre schéma Prisma
interface User {
  id: string;
  email: string;
  nom: string;
  prenom?: string | null;
  telephone?: string | null;
  role: RoleUtilisateur;
  coordinationId?: string | null;
  estActif: boolean;
  derniereConnexion?: Date | null;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  lastLogin: Date | null;

  // Actions
  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
  logout: () => void;
  updateUserProfile: (updates: Partial<User>) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: true,
      lastLogin: null,

      setUser: (user) =>
        set({
          user,
          isAuthenticated: !!user,
          isLoading: false,
          lastLogin: user ? new Date() : null,
        }),

      setLoading: (isLoading) => set({ isLoading }),

      logout: () =>
        set({
          user: null,
          isAuthenticated: false,
          isLoading: false,
          lastLogin: null,
        }),

      updateUserProfile: (updates) => {
        const { user } = get();
        if (user) {
          set({
            user: {
              ...user,
              ...updates,
            },
          });
        }
      },
    }),
    {
      name: "auth-storage-cabinet-gouverneur",
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        lastLogin: state.lastLogin,
      }),
      // Version pour invalider le cache si le schéma change
      version: 1,
    }
  )
);

// Hook utilitaire pour vérifier les permissions
export const useAuthPermissions = () => {
  const { user } = useAuthStore();

  const hasRole = (role: RoleUtilisateur | RoleUtilisateur[]): boolean => {
    if (!user) return false;

    const roles = Array.isArray(role) ? role : [role];
    return roles.includes(user.role);
  };

  const canAccess = (requiredRole: RoleUtilisateur): boolean => {
    if (!user) return false;

    const roleHierarchy: Record<RoleUtilisateur, number> = {
      SUPER_ADMIN: 5,
      DIRECTEUR_CABINET: 4,
      MINISTRE_FINANCES: 3,
      CONSEILLER: 2,
      CHARGE_ETUDES: 1,
      AGENT_RECEPTION: 0,
    };

    return roleHierarchy[user.role] >= roleHierarchy[requiredRole];
  };

  const canManageUsers = (): boolean => {
    return hasRole(["SUPER_ADMIN", "DIRECTEUR_CABINET"]);
  };

  const canViewReports = (): boolean => {
    return hasRole(["SUPER_ADMIN", "DIRECTEUR_CABINET", "MINISTRE_FINANCES"]);
  };

  const canProcessDossiers = (): boolean => {
    return hasRole([
      "CONSEILLER",
      "CHARGE_ETUDES",
      "DIRECTEUR_CABINET",
      "SUPER_ADMIN",
    ]);
  };

  const isSuperAdmin = (): boolean => {
    return user?.role === "SUPER_ADMIN";
  };

  return {
    hasRole,
    canAccess,
    canManageUsers,
    canViewReports,
    canProcessDossiers,
    isSuperAdmin,
    currentUser: user,
  };
};

// Hook pour les données d'authentification courantes
export const useCurrentAuth = () => {
  return useAuthStore();
};
