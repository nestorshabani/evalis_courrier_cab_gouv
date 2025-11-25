// src/app/api/rapports/create/route.ts
import { NextRequest, NextResponse } from "next/server";
import { AuthServerService } from "@/lib/auth-server";
import { prisma } from "@/lib/db";
import { PeriodeRapport, Prisma } from "@prisma/client";

interface CreateRapportData {
  dateDebut: string;
  dateFin: string;
  periode: PeriodeRapport;
  titre?: string;
}

// Interface pour les statistiques
interface StatsCoordination {
  id: string;
  nom: string;
  _count: {
    dossiers: number;
  };
}

interface StatsUtilisateur {
  id: string;
  nom: string;
  prenom: string | null;
  role: string;
  _count: {
    dossiersTraites: number;
    dossiersAssignes: number;
  };
}

interface StatsTypeDossier {
  recommandation: string | null;
  _count: {
    _all: number;
  };
}

interface StatsPeriode {
  totalDossiersEntrants: number;
  totalDossiersTraites: number;
  tauxTraitement: number;
  delaiMoyenTraitement: number;
  tauxRespectDelais: number;
  totalDossiersEnRetard: number;
  statsCoordination: StatsCoordination[];
  statsUtilisateurs: StatsUtilisateur[];
  statsTypesDossier: StatsTypeDossier[];
}

export async function POST(request: NextRequest) {
  try {
    const user = await AuthServerService.getCurrentUser();
    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: "Non autorisé",
        },
        { status: 401 }
      );
    }

    // Vérifier les permissions - seulement Directeur Cabinet et Super Admin
    if (user.role !== "DIRECTEUR_CABINET" && user.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        {
          success: false,
          error: "Accès non autorisé",
        },
        { status: 403 }
      );
    }

    const body: CreateRapportData = await request.json();

    // Validation des données
    if (!body.dateDebut || !body.dateFin || !body.periode) {
      return NextResponse.json(
        {
          success: false,
          error: "Données de création incomplètes",
        },
        { status: 400 }
      );
    }

    const dateDebut = new Date(body.dateDebut);
    const dateFin = new Date(body.dateFin);

    if (isNaN(dateDebut.getTime()) || isNaN(dateFin.getTime())) {
      return NextResponse.json(
        {
          success: false,
          error: "Format de dates invalide",
        },
        { status: 400 }
      );
    }

    // Calculer les statistiques pour la période
    const stats = await calculerStatsPeriode(dateDebut, dateFin);

    // Générer un titre si non fourni
    const titre =
      body.titre ||
      `Rapport ${body.periode.toLowerCase()} - ${dateDebut.toLocaleDateString(
        "fr-FR"
      )} au ${dateFin.toLocaleDateString("fr-FR")}`;

    // Typage strict pour les données JSON
    const rapportData = {
      periode: body.periode,
      dateDebut,
      dateFin,
      titre,
      totalDossiersEntrants: stats.totalDossiersEntrants,
      totalDossiersTraites: stats.totalDossiersTraites,
      tauxTraitement: stats.tauxTraitement,
      delaiMoyenTraitement: stats.delaiMoyenTraitement,
      tauxRespectDelais: stats.tauxRespectDelais,
      totalDossiersEnRetard: stats.totalDossiersEnRetard,
      statsCoordination: stats.statsCoordination as unknown as Prisma.JsonArray,
      statsUtilisateurs: stats.statsUtilisateurs as unknown as Prisma.JsonArray,
      statsTypesDossier: stats.statsTypesDossier as unknown as Prisma.JsonArray,
      estAutomatique: false,
      generePar: user.id,
    };

    // Créer le rapport dans la base de données
    const rapport = await prisma.rapportPerformance.create({
      data: rapportData,
    });

    // Journalisation de la création
    await prisma.journalAudit.create({
      data: {
        action: "CREATION_RAPPORT_PERFORMANCE",
        entite: "RapportPerformance",
        entiteId: rapport.id,
        utilisateurId: user.id,
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent"),
        reussi: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        rapport: {
          id: rapport.id,
          periode: rapport.periode,
          dateDebut: rapport.dateDebut.toISOString(),
          dateFin: rapport.dateFin.toISOString(),
          titre: rapport.titre,
          totalDossiersEntrants: rapport.totalDossiersEntrants,
          totalDossiersTraites: rapport.totalDossiersTraites,
          tauxTraitement: rapport.tauxTraitement,
          delaiMoyenTraitement: rapport.delaiMoyenTraitement,
          tauxRespectDelais: rapport.tauxRespectDelais,
          totalDossiersEnRetard: rapport.totalDossiersEnRetard,
          dateGeneration: rapport.dateGeneration.toISOString(),
        },
      },
    });
  } catch (error) {
    console.error("Erreur création rapport:", error);

    await prisma.journalAudit.create({
      data: {
        action: "ERREUR_CREATION_RAPPORT_PERFORMANCE",
        entite: "RapportPerformance",
        utilisateurId: "system",
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent"),
        reussi: false,
        messageErreur:
          error instanceof Error ? error.message : "Erreur inconnue",
      },
    });

    return NextResponse.json(
      {
        success: false,
        error: "Erreur lors de la création du rapport",
      },
      { status: 500 }
    );
  }
}

// Fonction pour calculer les statistiques d'une période
async function calculerStatsPeriode(
  dateDebut: Date,
  dateFin: Date
): Promise<StatsPeriode> {
  // Récupérer les dossiers de la période
  const dossiers = await prisma.dossier.findMany({
    where: {
      dateCreation: {
        gte: dateDebut,
        lte: dateFin,
      },
    },
    include: {
      coordination: true,
      assigneA: true,
      actionsTraitement: {
        where: {
          typeAction: "PRISE_EN_CHARGE",
        },
      },
    },
  });

  const totalDossiersEntrants = dossiers.length;
  const totalDossiersTraites = dossiers.filter(
    (dossier) => dossier.statut === "CLOTURE" || dossier.statut === "VALIDE"
  ).length;
  const totalDossiersEnRetard = dossiers.filter(
    (dossier) => dossier.estEnRetard
  ).length;

  // Calcul des délais moyens de traitement
  const delaisTraitement = dossiers
    .filter((dossier) => dossier.datePriseEnCharge && dossier.dateSoumission)
    .map((dossier) => {
      const priseEnCharge = new Date(dossier.datePriseEnCharge!);
      const soumission = new Date(dossier.dateSoumission!);
      return (
        (priseEnCharge.getTime() - soumission.getTime()) / (1000 * 60 * 60 * 24)
      ); // en jours
    })
    .filter((delai) => delai > 0);

  const delaiMoyenTraitement =
    delaisTraitement.length > 0
      ? Number(
          (
            delaisTraitement.reduce((acc, delai) => acc + delai, 0) /
            delaisTraitement.length
          ).toFixed(1)
        )
      : 0;

  // Calcul des taux
  const tauxTraitement =
    totalDossiersEntrants > 0
      ? Number(
          ((totalDossiersTraites / totalDossiersEntrants) * 100).toFixed(1)
        )
      : 0;

  const tauxRespectDelais =
    totalDossiersEntrants > 0
      ? Number(
          (
            ((totalDossiersEntrants - totalDossiersEnRetard) /
              totalDossiersEntrants) *
            100
          ).toFixed(1)
        )
      : 100;

  // Statistiques par coordination
  const statsCoordination = await prisma.coordination.findMany({
    select: {
      id: true,
      nom: true,
      _count: {
        select: {
          dossiers: {
            where: {
              dateCreation: {
                gte: dateDebut,
                lte: dateFin,
              },
            },
          },
        },
      },
    },
  });

  // Statistiques par utilisateur
  const statsUtilisateurs = await prisma.utilisateur.findMany({
    where: {
      estActif: true,
    },
    select: {
      id: true,
      nom: true,
      prenom: true,
      role: true,
      _count: {
        select: {
          dossiersTraites: {
            where: {
              dateCloture: {
                gte: dateDebut,
                lte: dateFin,
              },
            },
          },
          dossiersAssignes: {
            where: {
              dateCreation: {
                gte: dateDebut,
                lte: dateFin,
              },
            },
          },
        },
      },
    },
  });

  // Statistiques par type de dossier (basé sur la recommandation)
  const statsTypesDossierRaw = await prisma.dossier.groupBy({
    by: ["recommandation"],
    where: {
      dateCreation: {
        gte: dateDebut,
        lte: dateFin,
      },
      recommandation: {
        not: null,
      },
    },
    _count: {
      _all: true,
    },
  });

  const statsTypesDossier: StatsTypeDossier[] = statsTypesDossierRaw.map(
    (item) => ({
      recommandation: item.recommandation,
      _count: {
        _all: item._count._all,
      },
    })
  );

  return {
    totalDossiersEntrants,
    totalDossiersTraites,
    tauxTraitement,
    delaiMoyenTraitement,
    tauxRespectDelais,
    totalDossiersEnRetard,
    statsCoordination,
    statsUtilisateurs,
    statsTypesDossier,
  };
}
