// src/lib/delai-calculator.ts
import { prisma } from "@/lib/db";

export class DelaiCalculator {
  // Calculer les retards automatiquement
  static async calculerRetardsAutomatique() {
    const maintenant = new Date();

    // Dossiers en attente d'attribution depuis +24h
    const dossiersAttribution = await prisma.dossier.findMany({
      where: {
        statut: "ATTENTE_ATTRIBUTION",
        dateEnregistrement: {
          lt: new Date(maintenant.getTime() - 24 * 60 * 60 * 1000),
        },
        estEnRetard: false,
      },
    });

    for (const dossier of dossiersAttribution) {
      await prisma.dossier.update({
        where: { id: dossier.id },
        data: {
          estEnRetard: true,
          motifsRetard: "Délai d'attribution dépassé (24h)",
        },
      });
    }

    // Dossiers en traitement depuis +72h
    const dossiersTraitement = await prisma.dossier.findMany({
      where: {
        statut: "EN_TRAITEMENT",
        datePriseEnCharge: {
          lt: new Date(maintenant.getTime() - 3 * 24 * 60 * 60 * 1000),
        },
        estEnRetard: false,
      },
    });

    for (const dossier of dossiersTraitement) {
      await prisma.dossier.update({
        where: { id: dossier.id },
        data: {
          estEnRetard: true,
          motifsRetard: "Délai de traitement dépassé (72h)",
        },
      });
    }

    return {
      attribution: dossiersAttribution.length,
      traitement: dossiersTraitement.length,
    };
  }

  // Calculer les temps moyens
  static async calculerTempsMoyens() {
    const maintenant = new Date();
    const trenteJours = new Date(
      maintenant.getTime() - 30 * 24 * 60 * 60 * 1000
    );

    const dossiersTraites = await prisma.dossier.findMany({
      where: {
        statut: { in: ["VALIDE", "CLOTURE"] },
        dateEnregistrement: { gte: trenteJours },
        dateValidation: { not: null },
      },
    });

    let totalTemps = 0;
    let count = 0;

    for (const dossier of dossiersTraites) {
      if (dossier.dateValidation && dossier.dateEnregistrement) {
        const tempsTraitement =
          dossier.dateValidation.getTime() -
          dossier.dateEnregistrement.getTime();
        totalTemps += tempsTraitement;
        count++;
      }
    }

    const tempsMoyenMs = count > 0 ? totalTemps / count : 0;
    const tempsMoyenJours = tempsMoyenMs / (1000 * 60 * 60 * 24);

    return {
      tempsMoyenJours: Math.round(tempsMoyenJours * 100) / 100,
      totalDossiers: count,
    };
  }

  // Statistiques de performance
  static async getStatistiquesPerformance() {
    const maintenant = new Date();
    const trenteJours = new Date(
      maintenant.getTime() - 30 * 24 * 60 * 60 * 1000
    );

    const [totalDossiers, dossiersEnRetard, dossiersTraites, tempsMoyen] =
      await Promise.all([
        prisma.dossier.count({
          where: { dateEnregistrement: { gte: trenteJours } },
        }),
        prisma.dossier.count({
          where: {
            estEnRetard: true,
            dateEnregistrement: { gte: trenteJours },
          },
        }),
        prisma.dossier.count({
          where: {
            statut: { in: ["VALIDE", "CLOTURE"] },
            dateEnregistrement: { gte: trenteJours },
          },
        }),
        this.calculerTempsMoyens(),
      ]);

    const tauxRetard =
      totalDossiers > 0 ? (dossiersEnRetard / totalDossiers) * 100 : 0;
    const tauxTraitement =
      totalDossiers > 0 ? (dossiersTraites / totalDossiers) * 100 : 0;

    return {
      totalDossiers,
      dossiersEnRetard,
      dossiersTraites,
      tauxRetard: Math.round(tauxRetard * 100) / 100,
      tauxTraitement: Math.round(tauxTraitement * 100) / 100,
      tempsMoyenJours: tempsMoyen.tempsMoyenJours,
    };
  }
}
