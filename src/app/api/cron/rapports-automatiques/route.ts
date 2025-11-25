// src/app/api/cron/rapports-automatiques/route.ts
import { NextRequest, NextResponse } from "next/server";
import { CalculateurStats } from "@/lib/rapports/calculateur-stats";
import { prisma } from "@/lib/db";
import { PeriodeRapport } from "@prisma/client";

export async function GET(request: NextRequest) {
  try {
    // Vérification du secret (pour sécuriser l'endpoint cron)
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json(
        { success: false, error: "Non autorisé" },
        { status: 401 }
      );
    }

    const maintenant = new Date();

    // Rapport hebdomadaire (tous les lundis)
    if (maintenant.getDay() === 1) {
      await genererRapportPeriodique("HEBDOMADAIRE", maintenant);
    }

    // Rapport mensuel (premier jour du mois)
    if (maintenant.getDate() === 1) {
      await genererRapportPeriodique("MENSUEL", maintenant);
    }

    return NextResponse.json({
      success: true,
      message: "Rapports automatiques générés avec succès",
    });
  } catch (error) {
    console.error("Erreur génération rapports automatiques:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Erreur lors de la génération des rapports automatiques",
      },
      { status: 500 }
    );
  }
}

async function genererRapportPeriodique(periode: PeriodeRapport, date: Date) {
  let dateDebut: Date;
  let dateFin: Date = new Date(date);

  switch (periode) {
    case "HEBDOMADAIRE":
      dateDebut = new Date(date);
      dateDebut.setDate(date.getDate() - 7);
      break;
    case "MENSUEL":
      dateDebut = new Date(date.getFullYear(), date.getMonth() - 1, 1);
      dateFin = new Date(date.getFullYear(), date.getMonth(), 0);
      break;
    case "TRIMESTRIEL":
      dateDebut = new Date(date.getFullYear(), date.getMonth() - 3, 1);
      dateFin = new Date(date.getFullYear(), date.getMonth(), 0);
      break;
    default:
      return;
  }

  const titre = `Rapport ${periode.toLowerCase()} - ${dateDebut.toLocaleDateString()} au ${dateFin.toLocaleDateString()}`;

  const rapport = await CalculateurStats.genererRapportComplet(
    { dateDebut, dateFin },
    titre
  );

  // ✅ CORRECTION : Conversion explicite en JSON
  await prisma.rapportPerformance.create({
    data: {
      titre: rapport.titre,
      periode,
      dateDebut,
      dateFin,
      totalDossiersEntrants: rapport.statsGlobales.totalDossiersEntrants,
      totalDossiersTraites: rapport.statsGlobales.totalDossiersTraites,
      totalDossiersEnRetard: rapport.statsGlobales.totalDossiersEnRetard,
      tauxTraitement:
        Math.round(rapport.statsGlobales.tauxTraitement * 100) / 100,
      delaiMoyenTraitement:
        Math.round(rapport.statsGlobales.delaiMoyenTraitement * 100) / 100,
      tauxRespectDelais:
        Math.round(rapport.statsGlobales.tauxRespectDelais * 100) / 100,
      // ✅ CORRECTION : Conversion en JSON
      statsCoordination: JSON.parse(JSON.stringify(rapport.statsCoordination)),
      statsUtilisateurs: JSON.parse(JSON.stringify(rapport.statsUtilisateurs)),
      statsTypesDossier: await getStatsTypesDossier(dateDebut, dateFin),
      estAutomatique: true,
    },
  });
}

/**
 * Calcule les statistiques par type de dossier
 */
async function getStatsTypesDossier(dateDebut: Date, dateFin: Date) {
  const stats = await prisma.dossier.groupBy({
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

  const result = stats.reduce((acc, stat) => {
    if (stat.recommandation) {
      acc[stat.recommandation] = stat._count._all;
    }
    return acc;
  }, {} as Record<string, number>);

  // ✅ CORRECTION : Conversion en JSON
  return JSON.parse(JSON.stringify(result));
}
