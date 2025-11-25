//src/app/api/statistiques/evolution/route.ts
import { NextRequest, NextResponse } from "next/server";
import { AuthServerService } from "@/lib/auth-server";
import { prisma } from "@/lib/db";

// TYPES CONFORMES AU SCHEMA PRISMA
interface EvolutionDataPoint {
  date: string;
  dossiersReçus: number;
  dossiersTraités: number;
  dossiersEnRetard: number;
  tauxTraitement: number;
}

interface EvolutionStatsResponse {
  periode: {
    debut: string;
    fin: string;
  };
  data: EvolutionDataPoint[];
  totalDossiers: {
    reçus: number;
    traités: number;
    enRetard: number;
    tauxMoyenTraitement: number;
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
    const coordinationId = searchParams.get("coordinationId");

    // CALCUL DES DATES SELON LA PÉRIODE
    const maintenant = new Date();
    let dateDebut: Date;
    let joursDansPeriode: number;

    switch (periode) {
      case "7j":
        joursDansPeriode = 7;
        dateDebut = new Date(
          maintenant.getTime() - joursDansPeriode * 24 * 60 * 60 * 1000
        );
        break;
      case "30j":
        joursDansPeriode = 30;
        dateDebut = new Date(
          maintenant.getTime() - joursDansPeriode * 24 * 60 * 60 * 1000
        );
        break;
      default:
        joursDansPeriode = 7;
        dateDebut = new Date(
          maintenant.getTime() - joursDansPeriode * 24 * 60 * 60 * 1000
        );
    }

    // FILTRES BASE DE DONNÉES
    const whereClause: {
      dateCreation: { gte: Date; lte: Date };
      coordinationId?: string;
    } = {
      dateCreation: {
        gte: dateDebut,
        lte: maintenant,
      },
    };

    if (coordinationId) {
      whereClause.coordinationId = coordinationId;
    }

    // RÉCUPÉRATION DES DONNÉES DES DOSSIEES
    const dossiers = await prisma.dossier.findMany({
      where: whereClause,
      select: {
        id: true,
        dateCreation: true,
        statut: true,
        estEnRetard: true,
        dateCloture: true,
      },
      orderBy: {
        dateCreation: "asc",
      },
    });

    // GROUPEMENT DES DONNÉES PAR JOUR
    const donneesParJour: Map<
      string,
      {
        reçus: number;
        traités: number;
        enRetard: number;
      }
    > = new Map();

    // INITIALISATION DE TOUS LES JOURS DE LA PÉRIODE
    for (let i = 0; i < joursDansPeriode; i++) {
      const date = new Date(dateDebut);
      date.setDate(date.getDate() + i);
      const cleDate = date.toISOString().split("T")[0];

      donneesParJour.set(cleDate, {
        reçus: 0,
        traités: 0,
        enRetard: 0,
      });
    }

    // COMPTAGE DES DONNÉES RÉELLES
    dossiers.forEach((dossier) => {
      const dateCreation = new Date(dossier.dateCreation);
      const cleDate = dateCreation.toISOString().split("T")[0];

      const donneesJour = donneesParJour.get(cleDate) || {
        reçus: 0,
        traités: 0,
        enRetard: 0,
      };

      // DOSSIERS REÇUS
      donneesJour.reçus += 1;

      // DOSSIERS TRAITÉS (CLOTURÉS OU VALIDÉS)
      if (dossier.statut === "CLOTURE" || dossier.statut === "VALIDE") {
        donneesJour.traités += 1;
      }

      // DOSSIERS EN RETARD
      if (dossier.estEnRetard) {
        donneesJour.enRetard += 1;
      }

      donneesParJour.set(cleDate, donneesJour);
    });

    // CONVERSION EN TABLEAU POUR LE GRAPHIQUE
    const donneesGraphique: EvolutionDataPoint[] = Array.from(
      donneesParJour.entries()
    )
      .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
      .map(([dateISO, donnees]) => {
        const date = new Date(dateISO);
        const formatDate = date
          .toLocaleDateString("fr-FR", {
            day: "2-digit",
            month: "short",
          })
          .replace(/ /g, " ");

        const tauxTraitement =
          donnees.reçus > 0
            ? Math.round((donnees.traités / donnees.reçus) * 100)
            : 0;

        return {
          date: formatDate,
          dossiersReçus: donnees.reçus,
          dossiersTraités: donnees.traités,
          dossiersEnRetard: donnees.enRetard,
          tauxTraitement,
        };
      });

    // CALCUL DES TOTAUX
    const totalReçus = dossiers.length;
    const totalTraités = dossiers.filter(
      (dossier) => dossier.statut === "CLOTURE" || dossier.statut === "VALIDE"
    ).length;
    const totalEnRetard = dossiers.filter(
      (dossier) => dossier.estEnRetard
    ).length;
    const tauxMoyenTraitement =
      totalReçus > 0 ? Math.round((totalTraités / totalReçus) * 100) : 0;

    const response: EvolutionStatsResponse = {
      periode: {
        debut: dateDebut.toISOString(),
        fin: maintenant.toISOString(),
      },
      data: donneesGraphique,
      totalDossiers: {
        reçus: totalReçus,
        traités: totalTraités,
        enRetard: totalEnRetard,
        tauxMoyenTraitement,
      },
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Erreur récupération données évolution:", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération des données d'évolution" },
      { status: 500 }
    );
  }
}
