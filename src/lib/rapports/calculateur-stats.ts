// src/lib/rapports/calculateur-stats.ts
import { prisma } from "@/lib/db";
import { StatutDossier } from "@prisma/client";

interface Periode {
  dateDebut: Date;
  dateFin: Date;
}

interface StatsGlobales {
  totalDossiersEntrants: number;
  totalDossiersTraites: number;
  totalDossiersEnRetard: number;
  tauxTraitement: number;
  delaiMoyenTraitement: number;
  tauxRespectDelais: number;
}

interface StatsCoordination {
  coordinationId: string;
  coordinationNom: string;
  totalDossiers: number;
  dossiersTraites: number;
  dossiersEnRetard: number;
  delaiMoyen: number;
  performance: number;
}

interface StatsUtilisateur {
  utilisateurId: string;
  utilisateurNom: string;
  coordinationNom: string;
  role: string;
  dossiersTraites: number;
  delaiMoyen: number;
  tauxRecommandationAcceptee: number;
}

export class CalculateurStats {
  /**
   * Calcule les statistiques globales pour une période donnée
   */
  static async calculerStatsGlobales(periode: Periode): Promise<StatsGlobales> {
    const { dateDebut, dateFin } = periode;

    // Dossiers créés dans la période
    const totalDossiersEntrants = await prisma.dossier.count({
      where: {
        dateCreation: {
          gte: dateDebut,
          lte: dateFin,
        },
      },
    });

    // Dossiers traités (clôturés ou validés)
    const totalDossiersTraites = await prisma.dossier.count({
      where: {
        OR: [
          { statut: StatutDossier.CLOTURE },
          { statut: StatutDossier.VALIDE },
        ],
        dateCloture: {
          gte: dateDebut,
          lte: dateFin,
        },
      },
    });

    // Dossiers en retard
    const totalDossiersEnRetard = await prisma.dossier.count({
      where: {
        estEnRetard: true,
        dateCreation: {
          gte: dateDebut,
          lte: dateFin,
        },
      },
    });

    // Calcul du délai moyen de traitement
    const dossiersAvecDelai = await prisma.dossier.findMany({
      where: {
        datePriseEnCharge: { not: null },
        dateCloture: { not: null },
        dateCreation: {
          gte: dateDebut,
          lte: dateFin,
        },
      },
      select: {
        datePriseEnCharge: true,
        dateCloture: true,
      },
    });

    const delaiMoyenTraitement =
      dossiersAvecDelai.length > 0
        ? dossiersAvecDelai.reduce((acc, dossier) => {
            const delai =
              dossier.dateCloture!.getTime() -
              dossier.datePriseEnCharge!.getTime();
            return acc + delai / (1000 * 60 * 60); // Conversion en heures
          }, 0) / dossiersAvecDelai.length
        : 0;

    // Taux de traitement
    const tauxTraitement =
      totalDossiersEntrants > 0
        ? (totalDossiersTraites / totalDossiersEntrants) * 100
        : 0;

    // Taux de respect des délais (dossiers non en retard)
    const tauxRespectDelais =
      totalDossiersEntrants > 0
        ? ((totalDossiersEntrants - totalDossiersEnRetard) /
            totalDossiersEntrants) *
          100
        : 0;

    return {
      totalDossiersEntrants,
      totalDossiersTraites,
      totalDossiersEnRetard,
      tauxTraitement,
      delaiMoyenTraitement,
      tauxRespectDelais,
    };
  }

  /**
   * Calcule les statistiques par coordination
   */
  static async calculerStatsCoordination(
    periode: Periode
  ): Promise<StatsCoordination[]> {
    const { dateDebut, dateFin } = periode;

    // Récupérer toutes les coordinations
    const coordinations = await prisma.coordination.findMany({
      include: {
        dossiers: {
          where: {
            dateCreation: {
              gte: dateDebut,
              lte: dateFin,
            },
          },
        },
      },
    });

    const statsCoordination: StatsCoordination[] = [];

    for (const coordination of coordinations) {
      const dossiersCoordination = coordination.dossiers;
      const totalDossiers = dossiersCoordination.length;

      const dossiersTraites = dossiersCoordination.filter(
        (d) =>
          d.statut === StatutDossier.CLOTURE ||
          d.statut === StatutDossier.VALIDE
      ).length;

      const dossiersEnRetard = dossiersCoordination.filter(
        (d) => d.estEnRetard
      ).length;

      // Calcul du délai moyen pour cette coordination
      const dossiersAvecDelai = dossiersCoordination.filter(
        (d) => d.datePriseEnCharge && d.dateCloture
      );

      const delaiMoyen =
        dossiersAvecDelai.length > 0
          ? dossiersAvecDelai.reduce((acc, dossier) => {
              const delai =
                dossier.dateCloture!.getTime() -
                dossier.datePriseEnCharge!.getTime();
              return acc + delai / (1000 * 60 * 60);
            }, 0) / dossiersAvecDelai.length
          : 0;

      // Calcul de la performance (0-100)
      const performance = this.calculerPerformance(
        totalDossiers,
        dossiersTraites,
        dossiersEnRetard,
        delaiMoyen
      );

      statsCoordination.push({
        coordinationId: coordination.id,
        coordinationNom: coordination.nom,
        totalDossiers,
        dossiersTraites,
        dossiersEnRetard,
        delaiMoyen,
        performance,
      });
    }

    return statsCoordination;
  }

  /**
   * Calcule les statistiques par utilisateur
   */
  static async calculerStatsUtilisateurs(
    periode: Periode
  ): Promise<StatsUtilisateur[]> {
    const { dateDebut, dateFin } = periode;

    const utilisateurs = await prisma.utilisateur.findMany({
      where: {
        estActif: true,
        role: {
          in: ["CONSEILLER", "CHARGE_ETUDES"],
        },
      },
      include: {
        coordination: true,
        dossiersTraites: {
          where: {
            dateCloture: {
              gte: dateDebut,
              lte: dateFin,
            },
          },
          include: {
            documents: {
              where: {
                type: "NOTE_TECHNIQUE",
              },
            },
          },
        },
      },
    });

    const statsUtilisateurs: StatsUtilisateur[] = [];

    for (const utilisateur of utilisateurs) {
      const dossiersTraites = utilisateur.dossiersTraites;

      if (dossiersTraites.length === 0) continue;

      // Calcul du délai moyen
      const delaiMoyen =
        dossiersTraites.reduce((acc, dossier) => {
          if (dossier.datePriseEnCharge && dossier.dateCloture) {
            const delai =
              dossier.dateCloture.getTime() -
              dossier.datePriseEnCharge.getTime();
            return acc + delai / (1000 * 60 * 60);
          }
          return acc;
        }, 0) / dossiersTraites.length;

      // Calcul du taux de recommandation acceptée
      const dossiersAvecRecommandation = dossiersTraites.filter(
        (d) => d.recommandation && d.statut === StatutDossier.VALIDE
      );

      const tauxRecommandationAcceptee =
        dossiersAvecRecommandation.length > 0
          ? (dossiersAvecRecommandation.length / dossiersTraites.length) * 100
          : 0;

      statsUtilisateurs.push({
        utilisateurId: utilisateur.id,
        utilisateurNom: `${utilisateur.prenom} ${utilisateur.nom}`,
        coordinationNom: utilisateur.coordination?.nom || "Non affecté",
        role: utilisateur.role,
        dossiersTraites: dossiersTraites.length,
        delaiMoyen,
        tauxRecommandationAcceptee,
      });
    }

    return statsUtilisateurs;
  }

  /**
   * Calcule un score de performance (0-100)
   */
  private static calculerPerformance(
    totalDossiers: number,
    dossiersTraites: number,
    dossiersEnRetard: number,
    delaiMoyen: number
  ): number {
    if (totalDossiers === 0) return 0;

    // Poids des différents facteurs
    const poidsTauxTraitement = 0.4;
    const poidsRespectDelais = 0.4;
    const poidsDelaiMoyen = 0.2;

    const tauxTraitement = (dossiersTraites / totalDossiers) * 100;
    const tauxRespectDelais =
      ((totalDossiers - dossiersEnRetard) / totalDossiers) * 100;

    // Score délai moyen (meilleur score pour délai < 24h)
    const scoreDelai = Math.max(0, 100 - delaiMoyen * 2);

    const performance =
      tauxTraitement * poidsTauxTraitement +
      tauxRespectDelais * poidsRespectDelais +
      scoreDelai * poidsDelaiMoyen;

    return Math.min(100, Math.max(0, performance));
  }

  /**
   * Génère les données pour un rapport complet
   */
  static async genererRapportComplet(periode: Periode, titre: string) {
    const [statsGlobales, statsCoordination, statsUtilisateurs] =
      await Promise.all([
        this.calculerStatsGlobales(periode),
        this.calculerStatsCoordination(periode),
        this.calculerStatsUtilisateurs(periode),
      ]);

    return {
      titre,
      periode: {
        dateDebut: periode.dateDebut,
        dateFin: periode.dateFin,
      },
      statsGlobales,
      statsCoordination,
      statsUtilisateurs,
      dateGeneration: new Date(),
    };
  }
}
