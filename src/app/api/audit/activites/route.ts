import { NextRequest, NextResponse } from "next/server";
import { AuthServerService } from "@/lib/auth-server";
import { prisma } from "@/lib/db";

interface AuditEntry {
  id: string;
  action: string;
  entite: string;
  entiteId?: string | null;
  details: {
    utilisateur?: string;
    dossierNumero?: string;
    documentType?: string;
    ancienneValeur?: string;
    nouvelleValeur?: string;
    ipAddress?: string;
    userAgent?: string;
  };
  utilisateur: {
    id: string;
    nom: string;
    prenom: string | null;
    role: string;
  };
  dateCreation: string;
  adresseIP?: string | null;
}

interface AuditResponse {
  periode: {
    debut: string;
    fin: string;
  };
  activites: AuditEntry[];
  statistiques: {
    totalActivites: number;
    totalConnexions: number;
    totalModifications: number;
    utilisateursActifs: number;
  };
}

export async function GET(request: NextRequest) {
  try {
    const session = await AuthServerService.getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const periode = searchParams.get("periode") || "7j";
    const action = searchParams.get("action");
    const entite = searchParams.get("entite");
    const searchTerm = searchParams.get("search");

    // CALCUL DES DATES SELON LA PÉRIODE
    const maintenant = new Date();
    let dateDebut: Date;

    switch (periode) {
      case "24h":
        dateDebut = new Date(maintenant.getTime() - 24 * 60 * 60 * 1000);
        break;
      case "30j":
        dateDebut = new Date(maintenant.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case "90j":
        dateDebut = new Date(maintenant.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      default: // 7j
        dateDebut = new Date(maintenant.getTime() - 7 * 24 * 60 * 60 * 1000);
    }

    // CONSTRUCTION DU FILTRE PRISMA
    const whereClause: {
      dateCreation: { gte: Date; lte: Date };
      action?: string;
      entite?: string;
    } = {
      dateCreation: {
        gte: dateDebut,
        lte: maintenant,
      },
    };

    if (action && action !== "TOUT") {
      whereClause.action = action;
    }

    if (entite && entite !== "TOUT") {
      whereClause.entite = entite;
    }

    // RÉCUPÉRATION DES ACTIVITÉS D'AUDIT
    const activitesAudit = await prisma.journalAudit.findMany({
      where: whereClause,
      include: {
        utilisateur: {
          select: {
            id: true,
            nom: true,
            prenom: true,
            role: true,
          },
        },
      },
      orderBy: {
        dateCreation: "desc",
      },
      take: 100, // Limite pour les performances
    });

    // FILTRAGE PAR RECHERCHE (si terme fourni)
    let activitesFiltrees = activitesAudit;

    if (searchTerm) {
      const termeMinuscule = searchTerm.toLowerCase();
      activitesFiltrees = activitesAudit.filter((activite) => {
        return (
          activite.utilisateur.nom.toLowerCase().includes(termeMinuscule) ||
          (activite.utilisateur.prenom &&
            activite.utilisateur.prenom
              .toLowerCase()
              .includes(termeMinuscule)) ||
          activite.action.toLowerCase().includes(termeMinuscule) ||
          activite.entite.toLowerCase().includes(termeMinuscule) ||
          (activite.messageErreur &&
            activite.messageErreur.toLowerCase().includes(termeMinuscule))
        );
      });
    }

    // TRANSFORMATION DES DONNÉES POUR LE FRONTEND
    const activitesTransformees: AuditEntry[] = activitesFiltrees.map(
      (activite) => {
        // Extraction des détails depuis messageErreur (utilisé comme champ de stockage)
        let details: Record<string, unknown> = {};
        try {
          if (activite.messageErreur) {
            details = JSON.parse(activite.messageErreur) as Record<
              string,
              unknown
            >;
          }
        } catch {
          // Si le parsing échoue, on garde un objet vide
        }

        return {
          id: activite.id,
          action: activite.action,
          entite: activite.entite,
          entiteId: activite.entiteId || undefined,
          details: details,
          utilisateur: {
            id: activite.utilisateur.id,
            nom: activite.utilisateur.nom,
            prenom: activite.utilisateur.prenom,
            role: activite.utilisateur.role,
          },
          dateCreation: activite.dateCreation.toISOString(),
          adresseIP: activite.adresseIP || undefined,
        };
      }
    );

    // CALCUL DES STATISTIQUES
    const totalConnexions = activitesAudit.filter(
      (activite) =>
        activite.action.includes("CONNEXION") ||
        activite.action.includes("LOGIN")
    ).length;

    const totalModifications = activitesAudit.filter(
      (activite) =>
        activite.action.includes("MODIFICATION") ||
        activite.action.includes("UPDATE") ||
        activite.action.includes("EDIT")
    ).length;

    const utilisateursUniques = new Set(
      activitesAudit.map((activite) => activite.utilisateur.id)
    );

    const response: AuditResponse = {
      periode: {
        debut: dateDebut.toISOString(),
        fin: maintenant.toISOString(),
      },
      activites: activitesTransformees,
      statistiques: {
        totalActivites: activitesAudit.length,
        totalConnexions,
        totalModifications,
        utilisateursActifs: utilisateursUniques.size,
      },
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Erreur récupération activités audit:", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération des activités d'audit" },
      { status: 500 }
    );
  }
}
