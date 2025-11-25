// src/middleware/authorization.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";
import {
  peutEffectuerAction,
  type UtilisateurContexte,
  type TypeRessource,
  type TypeAction,
  RoleUtilisateur,
} from "../lib/permissions";

interface UserContext {
  userId: string;
  role: string;
  coordinationId?: string;
  email: string;
}

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET ||
    "votre-cle-secrete-super-longue-pour-la-securite-absolue-du-systeme-gouvernorat-2024"
);

// ======================= CONFIGURATION DES AUTORISATIONS API =======================
const API_AUTH_CONFIG: {
  [key: string]: {
    ressource: TypeRessource;
    action: TypeAction;
    coordinationRequise?: boolean;
    validationProprietaire?: boolean;
    besoinDonneesReelles?: boolean;
  };
} = {
  // ======================= DOSSIERS =======================
  "/api/dossiers": {
    ressource: "dossiers",
    action: "read",
  },
  "/api/dossiers/en-attente": {
    ressource: "dossiers",
    action: "read",
  },
  "/api/dossiers/en-traitement": {
    ressource: "dossiers",
    action: "read",
  },
  "/api/dossiers/en-validation": {
    ressource: "dossiers",
    action: "read",
  },
  "/api/dossiers/mes-dossiers": {
    ressource: "dossiers",
    action: "read",
    validationProprietaire: true,
  },
  "/api/dossiers/recent": {
    ressource: "dossiers",
    action: "read",
  },
  "/api/dossiers/search": {
    ressource: "dossiers",
    action: "read",
  },
  "/api/dossiers/statistiques": {
    ressource: "rapports",
    action: "read",
  },
  "/api/dossiers/export": {
    ressource: "dossiers",
    action: "read",
  },

  "GET:/api/dossiers/[id]": {
    ressource: "dossiers",
    action: "read",
    besoinDonneesReelles: true,
  },

  "POST:/api/dossiers": {
    ressource: "dossiers",
    action: "write",
  },

  "PUT:/api/dossiers/[id]": {
    ressource: "dossiers",
    action: "write",
    besoinDonneesReelles: true,
  },
  "PATCH:/api/dossiers/[id]": {
    ressource: "dossiers",
    action: "write",
    besoinDonneesReelles: true,
  },

  "DELETE:/api/dossiers/[id]": {
    ressource: "dossiers",
    action: "delete",
    besoinDonneesReelles: true,
  },

  "/api/dossiers/[id]/attribuer": {
    ressource: "dossiers",
    action: "assign",
    besoinDonneesReelles: true,
  },
  "/api/dossiers/[id]/prendre-en-charge": {
    ressource: "dossiers",
    action: "write",
    validationProprietaire: true,
    besoinDonneesReelles: true,
  },
  "/api/dossiers/[id]/soumettre": {
    ressource: "dossiers",
    action: "write",
    validationProprietaire: true,
    besoinDonneesReelles: true,
  },
  "/api/dossiers/[id]/valider": {
    ressource: "dossiers",
    action: "validate",
    besoinDonneesReelles: true,
  },
  "/api/dossiers/[id]/rejeter": {
    ressource: "dossiers",
    action: "write",
    besoinDonneesReelles: true,
  },
  "/api/dossiers/[id]/cloturer": {
    ressource: "dossiers",
    action: "write",
    besoinDonneesReelles: true,
  }, // ======================= COURRIERS =======================

  "/api/courriers": {
    ressource: "courriers",
    action: "read",
  },
  "/api/courriers/reception": {
    ressource: "courriers",
    action: "write",
  },
  "/api/courriers/envoi": {
    ressource: "courriers",
    action: "write",
  },
  "/api/courriers/export": {
    ressource: "courriers",
    action: "read",
  },
  "/api/courriers/statistiques": {
    ressource: "rapports",
    action: "read",
  },

  "POST:/api/courriers": {
    ressource: "courriers",
    action: "write",
  },
  "PUT:/api/courriers/[id]": {
    ressource: "courriers",
    action: "write",
    besoinDonneesReelles: true,
  },
  "DELETE:/api/courriers/[id]": {
    ressource: "courriers",
    action: "delete",
    besoinDonneesReelles: true,
  },

  "/api/courriers/[id]/attribuer": {
    ressource: "courriers",
    action: "assign",
    besoinDonneesReelles: true,
  },
  "/api/courriers/[id]/creer-dossier": {
    ressource: "dossiers",
    action: "write",
    besoinDonneesReelles: true,
  },
  "/api/documents-courrier/upload": {
    ressource: "documents",
    action: "write",
  },

  "/api/courriers/en-attente/count": {
    ressource: "courriers",
    action: "read",
  },
  "/api/courriers/en-attente": {
    ressource: "courriers",
    action: "read",
  }, // ======================= DASHBOARD =======================

  "/api/dashboard/stats": {
    ressource: "rapports",
    action: "read",
  }, // ======================= UTILISATEURS =======================

  "/api/admin/utilisateurs": {
    ressource: "utilisateurs",
    action: "read",
  },
  "/api/admin/utilisateurs/[id]/profil": {
    ressource: "utilisateurs",
    action: "read",
  },
  "GET:/api/admin/utilisateurs/[id]/profil": {
    ressource: "utilisateurs",
    action: "read",
  },
  "/api/personnel": {
    ressource: "utilisateurs",
    action: "read",
  },
  "/api/utilisateurs/eligibles": {
    ressource: "utilisateurs",
    action: "read",
  },
  "POST:/api/admin/utilisateurs": {
    ressource: "utilisateurs",
    action: "write",
  },
  "PUT:/api/admin/utilisateurs/[id]": {
    ressource: "utilisateurs",
    action: "write",
    besoinDonneesReelles: true,
  },
  "DELETE:/api/admin/utilisateurs/[id]": {
    ressource: "utilisateurs",
    action: "delete",
    besoinDonneesReelles: true,
  }, // ======================= COORDINATIONS =======================

  "/api/coordinations": {
    ressource: "coordinations",
    action: "read",
  },
  "GET:/api/coordinations/[id]": {
    ressource: "coordinations",
    action: "read",
    besoinDonneesReelles: true,
  },
  "/api/coordinations/list": {
    ressource: "coordinations",
    action: "read",
  },
  "/api/coordinations/stats": {
    ressource: "coordinations",
    action: "read",
  },
  "POST:/api/coordinations": {
    ressource: "coordinations",
    action: "write",
  },
  "PUT:/api/coordinations/[id]": {
    ressource: "coordinations",
    action: "write",
    besoinDonneesReelles: true,
  },
  "DELETE:/api/coordinations/[id]": {
    ressource: "coordinations",
    action: "delete",
    besoinDonneesReelles: true,
  }, // ======================= RAPPORTS =======================

  "/api/rapports": {
    ressource: "rapports",
    action: "read",
  },
  "/api/rapports/performance": {
    ressource: "rapports",
    action: "read",
  },
  "/api/rapports/create": {
    ressource: "rapports",
    action: "write",
  },
  "/api/rapports/generer": {
    ressource: "rapports",
    action: "write",
  },
  "/api/rapports/coordination": {
    ressource: "rapports",
    action: "read",
  },
  "/api/supervision/indicateurs": {
    ressource: "rapports",
    action: "read",
  },
  "/api/supervision/alertes": {
    ressource: "rapports",
    action: "read",
  },
  "/api/supervision/performance-coordinations": {
    ressource: "rapports",
    action: "read",
  },
  "/api/supervision/delais": {
    ressource: "rapports",
    action: "read",
  },
  "/api/supervision/echeances-critiques": {
    ressource: "rapports",
    action: "read",
  },
  "/api/supervision/equipes": {
    ressource: "rapports",
    action: "read",
  },
  "/api/supervision/coordinations": {
    ressource: "rapports",
    action: "read",
  },
  "/api/statistiques/overview": {
    ressource: "rapports",
    action: "read",
  },
  "/api/statistiques/performance": {
    ressource: "rapports",
    action: "read",
  },
  "/api/statistiques/charge-etudes": {
    ressource: "rapports",
    action: "read",
  },
  "/api/personnel/stats": {
    ressource: "rapports",
    action: "read",
  },
  "/api/statistiques/reception": {
    ressource: "rapports",
    action: "read",
  },
  "/api/rapports/instantane": {
    ressource: "rapports",
    action: "read",
  },
  "/api/rapports/sectoriel": {
    ressource: "rapports",
    action: "read",
  },
  "/api/statistiques/coordination": {
    ressource: "rapports",
    action: "read",
  }, // ======================= AUDIT =======================

  "/api/audit": {
    ressource: "audit",
    action: "read",
  },
  "/api/audit/activites": {
    ressource: "audit",
    action: "read",
  },
  "/api/audit/alertes": {
    ressource: "audit",
    action: "read",
  }, // ======================= PARAMÈTRES =======================

  "/api/parametres": {
    ressource: "parametres",
    action: "read",
  },
  "PUT:/api/parametres": {
    ressource: "parametres",
    action: "write",
  }, // ======================= AUTRES =======================

  "/api/notes-techniques": {
    ressource: "documents",
    action: "read",
  },
  "POST:/api/notes-techniques": {
    ressource: "documents",
    action: "write",
  },
  "/api/actions-traitement": {
    ressource: "audit",
    action: "read",
  }, // ======================= STATISTIQUES =======================

  "/api/statistiques/evolution": {
    ressource: "rapports",
    action: "read",
  },
  "/api/statistiques/priorites": {
    ressource: "rapports",
    action: "read",
  }, // ======================= CALENDRIER =======================

  "/api/calendrier/evenements": {
    ressource: "documents",
    action: "read",
  },
};

// ======================= FONCTIONS UTILITAIRES =======================
async function getUserContextFromHeaders(
  request: NextRequest
): Promise<UserContext | null> {
  try {
    const userId = request.headers.get("X-User-ID");
    const role = request.headers.get("X-User-Role");
    const coordinationId =
      request.headers.get("X-User-Coordination") || undefined;
    const email = request.headers.get("X-User-Email");

    if (userId && role && email) {
      return {
        userId,
        role,
        coordinationId,
        email,
      };
    }

    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return null;
    }

    const token = authHeader.substring(7);

    try {
      const { payload } = await jwtVerify(token, JWT_SECRET);
      const potentialPayload = payload as unknown;

      if (
        typeof potentialPayload === "object" &&
        potentialPayload !== null &&
        "userId" in potentialPayload &&
        "email" in potentialPayload &&
        "nom" in potentialPayload &&
        "role" in potentialPayload
      ) {
        const tokenPayload = potentialPayload as {
          userId: string;
          email: string;
          nom: string;
          prenom?: string;
          role: string;
          coordinationId?: string;
        };

        return {
          userId: tokenPayload.userId,
          role: tokenPayload.role,
          coordinationId: tokenPayload.coordinationId || undefined,
          email: tokenPayload.email,
        };
      }
    } catch {
      return null;
    }

    return null;
  } catch (_error) {
    return null;
  }
}

async function getDonneesEntite(
  entityType: string,
  entityId: string
): Promise<{
  coordinationId?: string;
  assigneAId?: string;
  proprietaireId?: string;
} | null> {
  try {
    const { prisma } = await import("../lib/db");

    switch (entityType) {
      case "dossiers":
        const dossier = await prisma.dossier.findUnique({
          where: { id: entityId },
          select: { coordinationId: true, assigneAId: true, traiteParId: true },
        });
        return dossier
          ? {
              coordinationId: dossier.coordinationId,
              assigneAId: dossier.assigneAId || undefined,
              proprietaireId:
                dossier.traiteParId || dossier.assigneAId || undefined,
            }
          : null;

      case "courriers":
        const courrier = await prisma.courrier.findUnique({
          where: { id: entityId },
          select: {
            coordinationProposeeId: true,
            enregistreParId: true,
          },
        });
        return courrier
          ? {
              coordinationId: courrier.coordinationProposeeId || undefined,
              proprietaireId: courrier.enregistreParId,
            }
          : null;

      case "utilisateurs":
        const utilisateur = await prisma.utilisateur.findUnique({
          where: { id: entityId },
          select: {
            coordinationId: true,
            id: true,
          },
        });
        return utilisateur
          ? {
              coordinationId: utilisateur.coordinationId || undefined,
              proprietaireId: entityId,
            }
          : null;

      default:
        return null;
    }
  } catch (_error) {
    return null;
  }
}

function findAuthConfig(pathname: string, method: string) {
  const exactMatch = `${method}:${pathname}`;

  if (API_AUTH_CONFIG[exactMatch]) {
    return API_AUTH_CONFIG[exactMatch];
  }

  const pathWithParams = pathname.replace(/\/[^/]+$/, "/[id]");
  const exactMatchWithParams = `${method}:${pathWithParams}`;

  if (API_AUTH_CONFIG[exactMatchWithParams]) {
    return API_AUTH_CONFIG[exactMatchWithParams];
  }

  if (API_AUTH_CONFIG[pathname]) {
    return API_AUTH_CONFIG[pathname];
  }

  if (API_AUTH_CONFIG[pathWithParams]) {
    return API_AUTH_CONFIG[pathWithParams];
  }

  return null;
}

function extractEntityInfo(pathname: string): {
  entityType?: string;
  entityId?: string;
} {
  // Ignorer les routes UI (dashboard) - ne traiter que les routes API
  if (!pathname.startsWith("/api/")) {
    return {};
  }

  const motsClesListe = [
    "recent",
    "search",
    "en-attente",
    "en-traitement",
    "statistiques",
    "export",
    "count",
    "list",
    "create",
    "generer",
    "performance",
    "coordination",
    "activites",
    "alertes",
    "overview",
    "evolution",
    "priorites",
    "evenements",
    "eligibles",
  ];

  const match = pathname.match(/\/api\/([^\/]+\/)?([^\/]+)\/([^\/]+)/);
  if (match) {
    const entityId = match[3]; // Ignorer les mots-clés de liste et actions

    if (motsClesListe.includes(entityId)) {
      return {};
    }

    return {
      entityType: match[2],
      entityId: entityId,
    };
  }
  return {};
}

// ======================= FONCTION PRINCIPALE D'AUTORISATION =======================
export async function authorizeApiRequest(
  request: NextRequest,
  _context?: { params?: Promise<{ [key: string]: string }> }
): Promise<NextResponse | null> {
  const { pathname } = request.nextUrl;
  const method = request.method;

  const publicRoutes = [
    "/api/auth",
    "/api/auth/login",
    "/api/auth/logout",
    "/api/auth/forgot-password",
    "/api/auth/reset-password",
    "/api/auth/verify-reset-token",
  ];

  if (publicRoutes.some((route) => pathname.startsWith(route))) {
    return null;
  }

  const userContext = await getUserContextFromHeaders(request);

  if (!userContext) {
    return NextResponse.json(
      {
        success: false,
        error: "Authentification requise",
      },
      { status: 401 }
    );
  }

  // CORRECTION CRITIQUE : SUPER_ADMIN peut accéder à toutes les routes
  if (userContext.role === RoleUtilisateur.SUPER_ADMIN) {
    const response = NextResponse.next();
    response.headers.set("X-Permission-Checked", "true");
    response.headers.set("X-Allowed-Ressource", "super-admin-bypass");
    response.headers.set("X-Allowed-Action", "all");
    return null;
  }

  const authConfig = findAuthConfig(pathname, method);

  if (!authConfig) {
    return NextResponse.json(
      {
        success: false,
        error: "Route non configurée dans le système d'autorisation",
      },
      { status: 403 }
    );
  }

  const utilisateurContexte: UtilisateurContexte = {
    userId: userContext.userId,
    role: userContext.role as RoleUtilisateur,
    coordinationId: userContext.coordinationId,
    email: userContext.email,
  };

  const hasBasicPermission = peutEffectuerAction(
    utilisateurContexte,
    authConfig.ressource,
    authConfig.action
  );

  if (!hasBasicPermission) {
    return NextResponse.json(
      {
        success: false,
        error: "Permissions insuffisantes pour accéder à cette ressource",
      },
      { status: 403 }
    );
  }

  let coordinationCible: string | undefined;
  let proprietaireDonnees: string | undefined;

  if (authConfig.besoinDonneesReelles) {
    const { entityType, entityId } = extractEntityInfo(pathname);

    if (entityType && entityId) {
      const donneesEntite = await getDonneesEntite(entityType, entityId);

      if (!donneesEntite) {
        return NextResponse.json(
          {
            success: false,
            error: "Ressource non trouvée",
          },
          { status: 404 }
        );
      }

      coordinationCible = donneesEntite.coordinationId;
      proprietaireDonnees =
        donneesEntite.proprietaireId || donneesEntite.assigneAId;
    }
  }

  const hasPermission = peutEffectuerAction(
    utilisateurContexte,
    authConfig.ressource,
    authConfig.action,
    coordinationCible,
    authConfig.validationProprietaire ? userContext.userId : proprietaireDonnees
  );

  if (!hasPermission) {
    return NextResponse.json(
      {
        success: false,
        error: "Permissions insuffisantes pour accéder à cette ressource",
      },
      { status: 403 }
    );
  }

  const response = NextResponse.next();
  response.headers.set("X-Permission-Checked", "true");
  response.headers.set("X-Allowed-Ressource", authConfig.ressource);
  response.headers.set("X-Allowed-Action", authConfig.action);

  return null;
}

// ======================= FONCTIONS D'UTILITÉ =======================
export function checkPermissions(
  userContext: UserContext,
  ressource: TypeRessource,
  action: TypeAction,
  coordinationCible?: string,
  proprietaireDonnees?: string
): { authorized: boolean; error?: string } {
  const utilisateurContexte: UtilisateurContexte = {
    userId: userContext.userId,
    role: userContext.role as RoleUtilisateur,
    coordinationId: userContext.coordinationId,
    email: userContext.email,
  };

  const hasPermission = peutEffectuerAction(
    utilisateurContexte,
    ressource,
    action,
    coordinationCible,
    proprietaireDonnees
  );

  if (!hasPermission) {
    return {
      authorized: false,
      error: `Action non autorisée: ${action} sur ${ressource}`,
    };
  }

  return { authorized: true };
}

export async function verifierAccesDossier(
  userContext: UserContext,
  dossierId: string
): Promise<{
  authorized: boolean;
  error?: string;
  dossier?: {
    id: string;
    coordinationId: string;
    assigneAId?: string;
    traiteParId?: string;
    statut: string;
  };
}> {
  try {
    const { prisma } = await import("../lib/db");

    const dossier = await prisma.dossier.findUnique({
      where: { id: dossierId },
      select: {
        id: true,
        coordinationId: true,
        assigneAId: true,
        traiteParId: true,
        statut: true,
      },
    });

    if (!dossier) {
      return { authorized: false, error: "Dossier non trouvé" };
    }

    const utilisateurContexte: UtilisateurContexte = {
      userId: userContext.userId,
      role: userContext.role as RoleUtilisateur,
      coordinationId: userContext.coordinationId || undefined,
      email: userContext.email,
    };

    const dossierFormate = {
      id: dossier.id,
      coordinationId: dossier.coordinationId,
      assigneAId: dossier.assigneAId || undefined,
      traiteParId: dossier.traiteParId || undefined,
      statut: dossier.statut,
    };

    const hasPermission = peutEffectuerAction(
      utilisateurContexte,
      "dossiers",
      "read",
      dossier.coordinationId,
      dossier.assigneAId || dossier.traiteParId || undefined
    );

    return {
      authorized: hasPermission,
      error: hasPermission ? undefined : "Accès refusé à ce dossier",
      dossier: hasPermission ? dossierFormate : undefined,
    };
  } catch (_error) {
    return { authorized: false, error: "Erreur lors de la vérification" };
  }
}
