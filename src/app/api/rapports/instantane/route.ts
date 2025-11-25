// src/app/api/rapports/instantane/route.ts
import { NextRequest, NextResponse } from "next/server";
import { AuthService } from "@/lib/auth";
import { prisma } from "@/lib/db";

/**
 * GET /api/rapports/instantane
 * Récupère les données en temps réel pour le tableau de bord
 */
export async function GET(request: NextRequest) {
  try {
    // Récupérer le token depuis le header Authorization
    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json(
        { success: false, error: "Authentification requise" },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    const user = await AuthService.verifyToken(token);
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Token invalide" },
        { status: 401 }
      );
    }
    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: "Non autorisé",
        },
        { status: 401 }
      );
    }

    // Calculs en parallèle pour performance
    const [
      totalDossiersActifs,
      dossiersEnRetard,
      dossiersEnAttente,
      courriersEntrantsNonTraites,
      courriersSortantsNonTraites,
      dossiersParStatut,
      courriersParStatut,
      activiteRecent,
      alertesCritiques,
    ] = await Promise.all([
      // Dossiers actifs
      prisma.dossier.count({
        where: {
          statut: {
            in: [
              "ATTENTE_ATTRIBUTION",
              "ATTRIBUE",
              "EN_TRAITEMENT",
              "EN_VALIDATION",
            ],
          },
        },
      }),

      // Dossiers en retard
      prisma.dossier.count({
        where: {
          estEnRetard: true,
          statut: {
            in: [
              "ATTENTE_ATTRIBUTION",
              "ATTRIBUE",
              "EN_TRAITEMENT",
              "EN_VALIDATION",
            ],
          },
        },
      }),

      // Dossiers en attente d'attribution
      prisma.dossier.count({
        where: {
          statut: "ATTENTE_ATTRIBUTION",
        },
      }),

      // Courriers entrants non traités
      prisma.courrier.count({
        where: {
          type: "ENTRANT",
          statut: {
            in: ["EN_ATTENTE", "ENREGISTRE"],
          },
        },
      }),

      // Courriers sortants non traités
      prisma.courrier.count({
        where: {
          type: "SORTANT",
          statut: {
            in: ["EN_ATTENTE", "ENREGISTRE"],
          },
        },
      }),

      // Répartition des dossiers par statut
      prisma.dossier.groupBy({
        by: ["statut"],
        _count: {
          _all: true,
        },
      }),

      // Répartition des courriers par statut
      prisma.courrier.groupBy({
        by: ["statut"],
        _count: {
          _all: true,
        },
      }),

      // Activité récente (dernières 24h)
      prisma.actionTraitement.findMany({
        where: {
          dateCreation: {
            gte: new Date(Date.now() - 24 * 60 * 60 * 1000),
          },
        },
        include: {
          utilisateur: {
            select: {
              nom: true,
              prenom: true,
            },
          },
          dossier: {
            select: {
              numero: true,
              objet: true,
            },
          },
        },
        orderBy: {
          dateCreation: "desc",
        },
        take: 10,
      }),

      // Alertes critiques
      prisma.dossier.findMany({
        where: {
          estEnRetard: true,
          priorite: "URGENT",
          statut: {
            in: ["ATTENTE_ATTRIBUTION", "ATTRIBUE", "EN_TRAITEMENT"],
          },
        },
        include: {
          coordination: {
            select: {
              nom: true,
            },
          },
          assigneA: {
            select: {
              nom: true,
              prenom: true,
            },
          },
        },
        orderBy: {
          dateCreation: "desc",
        },
        take: 5,
      }),
    ]);

    // Statistiques pour les graphiques
    const statsDossiers = dossiersParStatut.reduce((acc, item) => {
      acc[item.statut] = item._count._all;
      return acc;
    }, {} as Record<string, number>);

    const statsCourriers = courriersParStatut.reduce((acc, item) => {
      acc[item.statut] = item._count._all;
      return acc;
    }, {} as Record<string, number>);

    // Formatage de l'activité récente
    const activiteFormatee = activiteRecent.map((action) => ({
      id: action.id,
      type: action.typeAction,
      description: action.description,
      utilisateur: `${action.utilisateur.prenom} ${action.utilisateur.nom}`,
      dossier: action.dossier ? `Dossier ${action.dossier.numero}` : null,
      date: action.dateCreation,
      heure: action.dateCreation.toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    }));

    // Alertes formatées
    const alertesFormatees = alertesCritiques.map((dossier) => ({
      id: dossier.id,
      numero: dossier.numero,
      objet: dossier.objet,
      coordination: dossier.coordination.nom,
      assigneA: dossier.assigneA
        ? `${dossier.assigneA.prenom} ${dossier.assigneA.nom}`
        : "Non assigné",
      joursRetard: Math.floor(
        (Date.now() - dossier.dateCreation.getTime()) / (1000 * 60 * 60 * 24)
      ),
      priorite: dossier.priorite,
    }));

    return NextResponse.json({
      success: true,
      data: {
        timestamp: new Date().toISOString(),
        indicateurs: {
          totalDossiersActifs,
          dossiersEnRetard,
          dossiersEnAttente,
          courriersEntrantsNonTraites,
          courriersSortantsNonTraites,
          tauxRetard:
            totalDossiersActifs > 0
              ? (dossiersEnRetard / totalDossiersActifs) * 100
              : 0,
        },
        repartition: {
          dossiers: statsDossiers,
          courriers: statsCourriers,
        },
        activiteRecent: activiteFormatee,
        alertes: alertesFormatees,
        metriquesPerformance: {
          tempsReponseMoyen: await calculerTempsReponseMoyen(),
          tauxResolution: await calculerTauxResolution(),
          chargeUtilisateurs: await calculerChargeUtilisateurs(),
        },
      },
    });
  } catch (error) {
    console.error("Erreur rapport instantané:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Erreur lors de la génération du rapport instantané",
      },
      { status: 500 }
    );
  }
}

/**
 * Calcule le temps de réponse moyen
 */
async function calculerTempsReponseMoyen(): Promise<number> {
  const dossiersAvecDelai = await prisma.dossier.findMany({
    where: {
      datePriseEnCharge: { not: null },
      dateCloture: { not: null },
      dateCreation: {
        gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 derniers jours
      },
    },
    select: {
      datePriseEnCharge: true,
      dateCloture: true,
    },
    take: 100, // Limite pour performance
  });

  if (dossiersAvecDelai.length === 0) return 0;

  const delaiMoyen =
    dossiersAvecDelai.reduce((acc, dossier) => {
      const delai =
        dossier.dateCloture!.getTime() - dossier.datePriseEnCharge!.getTime();
      return acc + delai / (1000 * 60 * 60); // Heures
    }, 0) / dossiersAvecDelai.length;

  return Math.round(delaiMoyen * 100) / 100;
}

/**
 * Calcule le taux de résolution
 */
async function calculerTauxResolution(): Promise<number> {
  const [dossiersTotal, dossiersResolus] = await Promise.all([
    prisma.dossier.count({
      where: {
        dateCreation: {
          gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 derniers jours
        },
      },
    }),
    prisma.dossier.count({
      where: {
        statut: {
          in: ["CLOTURE", "VALIDE"],
        },
        dateCreation: {
          gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        },
      },
    }),
  ]);

  return dossiersTotal > 0 ? (dossiersResolus / dossiersTotal) * 100 : 0;
}

/**
 * Calcule la charge des utilisateurs
 */
async function calculerChargeUtilisateurs(): Promise<
  Array<{
    utilisateur: string;
    dossiersActifs: number;
    performance: number;
  }>
> {
  const utilisateurs = await prisma.utilisateur.findMany({
    where: {
      estActif: true,
      role: {
        in: ["CONSEILLER", "CHARGE_ETUDES"],
      },
    },
    include: {
      _count: {
        select: {
          dossiersAssignes: {
            where: {
              statut: {
                in: ["ATTRIBUE", "EN_TRAITEMENT"],
              },
            },
          },
        },
      },
    },
  });

  return utilisateurs.map((user) => ({
    utilisateur: `${user.prenom} ${user.nom}`.trim(),
    dossiersActifs: user._count.dossiersAssignes,
    performance: Math.min(100, user._count.dossiersAssignes * 10), // Métrique simplifiée
  }));
}
