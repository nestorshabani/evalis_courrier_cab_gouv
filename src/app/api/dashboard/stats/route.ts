// src/app/api/dashboard/stats/route.ts
import { NextRequest, NextResponse } from "next/server";
import { AuthServerService } from "@/lib/auth-server";
import { prisma } from "@/lib/db";
import { StatutDossier, StatutCourrier } from "@prisma/client";

interface DashboardStatsDirecteur {
  totalDossiers: number;
  dossiersEnAttente: number;
  dossiersEnRetard: number;
  tauxValidation: number;
  courriersNonAttribues: number;
  performanceMoyenne: number;
}

export async function GET(_request: NextRequest) {
  try {
    // 🔐 Vérification de session
    const session = await AuthServerService.getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    // 🗓 Période d'analyse : 30 derniers jours
    const aujourdhui = new Date();
    const dateDebut = new Date(aujourdhui.getTime() - 30 * 24 * 60 * 60 * 1000);

    // 📊 Récupération des données pour directeur cabinet
    const [
      totalDossiers,
      dossiersEnAttente,
      dossiersEnRetard,
      dossiersValidesEtClotures,
      courriersNonAttribues,
      actionsTraitementAvecScore,
    ] = await Promise.all([
      // Total dossiers
      prisma.dossier.count({
        where: {
          dateCreation: { gte: dateDebut, lte: aujourdhui },
        },
      }),

      // Dossiers en attente d'attribution
      prisma.dossier.count({
        where: {
          dateCreation: { gte: dateDebut, lte: aujourdhui },
          statut: StatutDossier.ATTENTE_ATTRIBUTION,
        },
      }),

      // Dossiers en retard
      prisma.dossier.count({
        where: {
          dateCreation: { gte: dateDebut, lte: aujourdhui },
          estEnRetard: true,
        },
      }),

      // Dossiers validés et clôturés (pour taux validation)
      prisma.dossier.count({
        where: {
          dateCreation: { gte: dateDebut, lte: aujourdhui },
          statut: { in: [StatutDossier.VALIDE, StatutDossier.CLOTURE] },
        },
      }),

      // Courriers sans dossier associé
      prisma.courrier.count({
        where: {
          dateCreation: { gte: dateDebut, lte: aujourdhui },
          dossierCree: null,
          statut: {
            in: [StatutCourrier.EN_ATTENTE, StatutCourrier.ENREGISTRE],
          },
        },
      }),

      // Actions de traitement avec score d'efficacité
      prisma.actionTraitement.findMany({
        where: {
          dateCreation: { gte: dateDebut, lte: aujourdhui },
          efficaciteScore: { not: null },
        },
        select: { efficaciteScore: true },
      }),
    ]);

    // 📈 Calcul des métriques dérivées
    const tauxValidation =
      totalDossiers > 0
        ? Math.round((dossiersValidesEtClotures / totalDossiers) * 100)
        : 0;

    const performanceMoyenne =
      actionsTraitementAvecScore.length > 0
        ? Math.round(
            actionsTraitementAvecScore.reduce(
              (acc, action) => acc + (action.efficaciteScore || 0),
              0
            ) / actionsTraitementAvecScore.length
          )
        : 0;

    const stats: DashboardStatsDirecteur = {
      totalDossiers,
      dossiersEnAttente,
      dossiersEnRetard,
      tauxValidation,
      courriersNonAttribues,
      performanceMoyenne,
    };

    return NextResponse.json(stats);
  } catch (error) {
    console.error("❌ Erreur récupération stats directeur:", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération des statistiques" },
      { status: 500 }
    );
  }
}
