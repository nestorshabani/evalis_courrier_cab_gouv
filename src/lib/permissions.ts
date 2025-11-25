// src/lib/permissions.ts
// =======================
// TYPES ET INTERFACES
// =======================

// DÉFINITION DE VALEUR (pour l'exécution)
export const RoleUtilisateur = {
  SUPER_ADMIN: "SUPER_ADMIN",
  DIRECTEUR_CABINET: "DIRECTEUR_CABINET",
  MINISTRE_FINANCES: "MINISTRE_FINANCES",
  CONSEILLER: "CONSEILLER",
  CHARGE_ETUDES: "CHARGE_ETUDES",
  AGENT_RECEPTION: "AGENT_RECEPTION",
} as const;

// DÉFINITION DE TYPE (pour le typage)
export type RoleUtilisateur =
  (typeof RoleUtilisateur)[keyof typeof RoleUtilisateur];

export type TypeAction = "read" | "write" | "delete" | "validate" | "assign";
export type TypeRessource =
  | "dossiers"
  | "courriers"
  | "utilisateurs"
  | "coordinations"
  | "documents"
  | "rapports"
  | "audit"
  | "parametres"
  | "notifications";

export interface UtilisateurContexte {
  userId: string;
  role: RoleUtilisateur;
  coordinationId?: string;
  email: string;
}

export interface Permission {
  role: RoleUtilisateur;
  ressources: {
    [key in TypeRessource]?: {
      actions: TypeAction[];
      restrictions?: {
        coordination?: boolean;
        propreDonnees?: boolean;
        validationRequise?: boolean;
      };
    };
  };
  routesAutorisees: string[];
}

// =======================
// DÉFINITION DES PERMISSIONS
// =======================

export const PERMISSIONS_PAR_ROLE: Permission[] = [
  {
    role: RoleUtilisateur.SUPER_ADMIN,
    ressources: {
      dossiers: { actions: ["read", "write", "delete", "validate", "assign"] },
      courriers: { actions: ["read", "write", "delete", "assign"] },
      utilisateurs: { actions: ["read", "write", "delete", "assign"] },
      coordinations: { actions: ["read", "write", "delete"] },
      documents: { actions: ["read", "write", "delete"] },
      rapports: { actions: ["read", "write", "delete"] },
      audit: { actions: ["read", "write", "delete"] },
      parametres: { actions: ["read", "write", "delete"] },
      notifications: { actions: ["read", "write", "delete"] },
    },
    routesAutorisees: [
      "/dashboard",
      "/admin",
      "/utilisateurs",
      "/rapports",
      "/audit",
      "/coordinations",
      "/dashboard/personnel",
      "/parametres",
      "/api/rapports/performance",
      "/api/rapports/create",
      "/api/rapports/generer",
      "/api/rapports/coordination",
      "/api/personnel",
      "/api/dossiers/mes-dossiers",
    ],
  },
  {
    role: RoleUtilisateur.DIRECTEUR_CABINET,
    ressources: {
      dossiers: {
        actions: ["read", "write", "assign", "validate"],
        restrictions: { validationRequise: false },
      },
      courriers: {
        actions: ["read", "write", "assign"],
        restrictions: { coordination: false },
      },
      coordinations: {
        actions: ["read", "write"],
      },
      utilisateurs: {
        actions: ["read"],
      },
      documents: {
        actions: ["read", "write"],
      },
      rapports: {
        actions: ["read", "write"],
      },
      audit: {
        actions: ["read"],
      },
      parametres: {
        actions: ["read", "write"],
      },
      notifications: {
        actions: ["read", "write"],
      },
    },
    routesAutorisees: [
      "/dashboard",
      "/gestion-dossiers",
      "/assignation",
      "/validation",
      "/rapports",
      "/mes-dossiers",
      "/coordinations",
      "/dashboard/directeur-cabinet/supervision",
      "/dashboard/directeur-cabinet/supervision/tableaux",
      "/dashboard/directeur-cabinet/delais-echeances",
      "/api/dashboard/stats",
      "/api/dossiers/recent",
      "/api/dossiers",
      "/api/coordinations",
      "/api/coordinations/list",
      "/api/coordinations/all",
      "/api/coordinations/active",
      "/api/coordinations/with-stats",
      "/api/coordinations/with-users",
      "/api/coordinations/stats",
      "/api/coordinations/count",
      "/api/personnel",
      "/api/rapports/performance",
      "/api/rapports/create",
      "/api/rapports/generer",
      "/api/rapports/coordination",
      "/api/supervision/indicateurs",
      "/api/supervision/alertes",
      "/api/supervision/performance-coordinations",
      "/api/supervision/delais",
      "/api/supervision/echeances-critiques",
    ],
  },

  {
    role: RoleUtilisateur.MINISTRE_FINANCES,
    ressources: {
      dossiers: {
        actions: ["read", "validate"],
        restrictions: {
          coordination: true,
          validationRequise: true,
        },
      },
      courriers: {
        actions: ["read"],
        restrictions: { coordination: true },
      },
      coordinations: {
        actions: ["read"],
        restrictions: { coordination: true },
      },
      documents: {
        actions: ["read"],
      },
      rapports: {
        actions: ["read", "write"],
      },
      audit: {
        actions: ["read"],
      },
      parametres: {
        actions: ["read"],
      },
      notifications: {
        actions: ["read", "write"],
      },
    },
    routesAutorisees: [
      "/dashboard",
      "/dashboard/ministre-finances",
      "/dashboard/ministre-finances/dossiers-validation",
      "/dashboard/ministre-finances/rapports-sectoriels",
      "/dashboard/ministre-finances/tableaux-bord",
      "/dashboard/ministre-finances/coordination",
      "/api/dossiers/en-validation",
      "/api/dossiers/[id]/valider",
      "/api/rapports/sectoriel",
      "/api/rapports/performance",
      "/api/statistiques/coordination",
      "/api/supervision/indicateurs",
    ],
  },
  {
    role: RoleUtilisateur.CONSEILLER,
    ressources: {
      dossiers: {
        actions: ["read", "write"],
        restrictions: {
          coordination: true,
          propreDonnees: true,
        },
      },
      documents: {
        actions: ["read", "write"],
        restrictions: { propreDonnees: true },
      },
      parametres: { actions: ["read", "write"] },
      notifications: { actions: ["read", "write"] },
    },
    routesAutorisees: [
      "/dashboard",
      "/analyse",
      "/notes-techniques",
      "/propositions",
      "/mes-dossiers",
    ],
  },
  {
    role: RoleUtilisateur.CHARGE_ETUDES,
    ressources: {
      dossiers: {
        actions: ["read", "write"],
        restrictions: {
          coordination: true,
          propreDonnees: true,
        },
      },
      documents: {
        actions: ["read", "write"],
        restrictions: { propreDonnees: true },
      },
      parametres: { actions: ["read", "write"] },
      notifications: { actions: ["read", "write"] },
    },
    routesAutorisees: [
      "/dashboard",
      "/etudes",
      "/recherche",
      "/documents",
      "/mes-dossiers",
    ],
  },
  {
    role: RoleUtilisateur.AGENT_RECEPTION,
    ressources: {
      courriers: {
        actions: ["read", "write"],
        restrictions: { coordination: false },
      },
      documents: {
        actions: ["read", "write"],
        restrictions: { propreDonnees: true },
      },
      rapports: {
        actions: ["read"],
        restrictions: { propreDonnees: true },
      },
      parametres: {
        actions: ["read", "write"],
        restrictions: { propreDonnees: true },
      },
      notifications: {
        actions: ["read", "write"],
        restrictions: { propreDonnees: true },
      },

      coordinations: {
        actions: ["read"],
        restrictions: { coordination: false },
      },
    },
    routesAutorisees: [
      "/dashboard",
      "/dashboard/agent-reception",
      "/dashboard/courriers",
      "/dashboard/courriers/reception",
      "/dashboard/courriers/reception/nouveau",
      "/api/notifications",
      "/api/courriers",
      "/api/courriers/reception",
      "/api/courriers/search",
      "/api/courriers/statistiques",
      "/api/coordinations",
    ],
  },
];

// =======================
// FONCTIONS DE VÉRIFICATION
// =======================

export function peutAccederRoute(
  role: RoleUtilisateur,
  pathname: string
): boolean {
  const permission = PERMISSIONS_PAR_ROLE.find((p) => p.role === role);
  if (!permission) return false; // Routes communes à tous les rôles authentifiés

  const routesCommunes = ["/dashboard", "/profile", "/mes-dossiers"];
  if (routesCommunes.some((route) => pathname.startsWith(route))) {
    return true;
  } // Vérification des routes spécifiques au rôle

  return permission.routesAutorisees.some((route) =>
    pathname.startsWith(route)
  );
}

export function peutEffectuerAction(
  utilisateur: UtilisateurContexte,
  ressource: TypeRessource,
  action: TypeAction,
  coordinationCible?: string,
  proprietaireDonnees?: string
): boolean {
  const permission = PERMISSIONS_PAR_ROLE.find(
    (p) => p.role === utilisateur.role
  );
  if (!permission) return false;

  const ressourceConfig = permission.ressources[ressource];
  if (!ressourceConfig || !ressourceConfig.actions.includes(action)) {
    return false;
  } // Vérification des restrictions

  const restrictions = ressourceConfig.restrictions;
  if (restrictions) {
    // Restriction par coordination
    if (restrictions.coordination && coordinationCible) {
      if (utilisateur.coordinationId !== coordinationCible) {
        return false;
      }
    } // Restriction aux propres données

    if (restrictions.propreDonnees && proprietaireDonnees) {
      if (utilisateur.userId !== proprietaireDonnees) {
        return false;
      }
    }
  }

  return true;
}

export function getPermissionsPourRole(
  role: RoleUtilisateur
): Permission | undefined {
  return PERMISSIONS_PAR_ROLE.find((p) => p.role === role);
}

export function peutAccederDossier(
  utilisateur: UtilisateurContexte,
  dossierCoordinationId: string,
  dossierAssignéA?: string
): boolean {
  return peutEffectuerAction(
    utilisateur,
    "dossiers",
    "read",
    dossierCoordinationId,
    dossierAssignéA
  );
}

export function peutValiderDossier(
  utilisateur: UtilisateurContexte,
  dossierCoordinationId: string
): boolean {
  return peutEffectuerAction(
    utilisateur,
    "dossiers",
    "validate",
    dossierCoordinationId
  );
}

export function peutAssignerDossier(utilisateur: UtilisateurContexte): boolean {
  return peutEffectuerAction(utilisateur, "dossiers", "assign");
}

// =======================
// UTILITAIRES
// =======================

export function getLibelleRole(role: RoleUtilisateur): string {
  const libelles: Record<RoleUtilisateur, string> = {
    [RoleUtilisateur.SUPER_ADMIN]: "Super Administrateur",
    [RoleUtilisateur.DIRECTEUR_CABINET]: "Directeur de Cabinet",
    [RoleUtilisateur.MINISTRE_FINANCES]: "Ministre des Finances",
    [RoleUtilisateur.CONSEILLER]: "Conseiller",
    [RoleUtilisateur.CHARGE_ETUDES]: "Chargé d'Études",
    [RoleUtilisateur.AGENT_RECEPTION]: "Agent de Réception",
  };
  return libelles[role];
}

export function getTousLesRoles(): RoleUtilisateur[] {
  return Object.values(RoleUtilisateur);
}
