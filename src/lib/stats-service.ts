// src/lib/stats-service.ts
import { prisma } from "@/lib/db";
import { StatutDossier, StatutCourrier } from "@prisma/client";

export interface DashboardStats {
  totalDossiers: number;
  dossiersEnAttente: number;
  dossiersCompletesAujourdhui: number;
  dossiersEnRetard: number;
}

export interface CourrierStats {
  courriersAujourdhui: number;
  courriersSemaine: number;
  courriersMois: number;
  courriersEnAttente: number;
  tauxSaisieRapide: number;
  repartitionExpediteurs: Record<string, number>;
}

export type UserStats = DashboardStats | CourrierStats;

export class StatsService {
  static async getDashboardStats(): Promise<DashboardStats> {
    try {
      const aujourdhui = new Date();
      aujourdhui.setHours(0, 0, 0, 0);
      const demain = new Date(aujourdhui);
      demain.setDate(demain.getDate() + 1);

      const statutsEnAttente: StatutDossier[] = [
        StatutDossier.ATTENTE_ATTRIBUTION,
      ];

      const statutsCompletes: StatutDossier[] = [
        StatutDossier.VALIDE,
        StatutDossier.CLOTURE,
        StatutDossier.ARCHIVE,
      ];

      const statutsEnCours: StatutDossier[] = [
        StatutDossier.ATTRIBUE,
        StatutDossier.EN_TRAITEMENT,
        StatutDossier.EN_VALIDATION,
      ];

      const statutsExclus: StatutDossier[] = [StatutDossier.REJETE];

      const [
        totalDossiers,
        dossiersEnAttente,
        dossiersCompletesAujourdhui,
        dossiersEnRetard,
      ] = await Promise.all([
        prisma.dossier.count({
          where: {
            statut: {
              notIn: statutsExclus,
            },
          },
        }),

        prisma.dossier.count({
          where: {
            statut: {
              in: statutsEnAttente,
            },
          },
        }),

        prisma.dossier.count({
          where: {
            statut: {
              in: statutsCompletes,
            },
            dateCloture: {
              gte: aujourdhui,
              lt: demain,
            },
          },
        }),

        prisma.dossier.count({
          where: {
            estEnRetard: true,
            statut: {
              in: statutsEnCours,
            },
          },
        }),
      ]);

      return {
        totalDossiers,
        dossiersEnAttente,
        dossiersCompletesAujourdhui,
        dossiersEnRetard,
      };
    } catch (error) {
      console.error("Erreur récupération stats dashboard:", error);
      return {
        totalDossiers: 0,
        dossiersEnAttente: 0,
        dossiersCompletesAujourdhui: 0,
        dossiersEnRetard: 0,
      };
    }
  }

  static async getStatsAvecFiltrage(
    userId: string,
    userRole: string,
    coordinationId?: string
  ): Promise<DashboardStats> {
    try {
      const whereCoordination = coordinationId ? { coordinationId } : {};

      const aujourdhui = new Date();
      aujourdhui.setHours(0, 0, 0, 0);
      const demain = new Date(aujourdhui);
      demain.setDate(demain.getDate() + 1);

      const statutsEnAttente: StatutDossier[] = [
        StatutDossier.ATTENTE_ATTRIBUTION,
        StatutDossier.ATTENTE_ATTRIBUTION,
      ];

      const statutsCompletes: StatutDossier[] = [
        StatutDossier.VALIDE,
        StatutDossier.CLOTURE,
        StatutDossier.ARCHIVE,
      ];

      const statutsEnCours: StatutDossier[] = [
        StatutDossier.ATTRIBUE,
        StatutDossier.EN_TRAITEMENT,
        StatutDossier.EN_VALIDATION,
      ];

      const statutsExclus: StatutDossier[] = [StatutDossier.REJETE];

      const [
        totalDossiers,
        dossiersEnAttente,
        dossiersCompletesAujourdhui,
        dossiersEnRetard,
      ] = await Promise.all([
        prisma.dossier.count({
          where: {
            ...whereCoordination,
            statut: { notIn: statutsExclus },
          },
        }),
        prisma.dossier.count({
          where: {
            ...whereCoordination,
            statut: { in: statutsEnAttente },
          },
        }),
        prisma.dossier.count({
          where: {
            ...whereCoordination,
            statut: { in: statutsCompletes },
            dateCloture: { gte: aujourdhui, lt: demain },
          },
        }),
        prisma.dossier.count({
          where: {
            ...whereCoordination,
            estEnRetard: true,
            statut: { in: statutsEnCours },
          },
        }),
      ]);

      return {
        totalDossiers,
        dossiersEnAttente,
        dossiersCompletesAujourdhui,
        dossiersEnRetard,
      };
    } catch (error) {
      console.error("Erreur stats avec filtrage:", error);
      return {
        totalDossiers: 0,
        dossiersEnAttente: 0,
        dossiersCompletesAujourdhui: 0,
        dossiersEnRetard: 0,
      };
    }
  }

  static async getStatsCourriers(userId: string): Promise<CourrierStats> {
    try {
      const aujourdhui = new Date();
      const debutSemaine = new Date(aujourdhui);
      debutSemaine.setDate(aujourdhui.getDate() - 7);
      const debutMois = new Date(
        aujourdhui.getFullYear(),
        aujourdhui.getMonth(),
        1
      );

      const [
        courriersAujourdhui,
        courriersSemaine,
        courriersMois,
        courriersEnAttente,
        repartitionExpediteurs,
      ] = await Promise.all([
        // Courriers aujourd'hui
        prisma.courrier.count({
          where: {
            enregistreParId: userId,
            dateCreation: {
              gte: new Date(aujourdhui.setHours(0, 0, 0, 0)),
            },
          },
        }),

        // Courriers cette semaine
        prisma.courrier.count({
          where: {
            enregistreParId: userId,
            dateCreation: {
              gte: debutSemaine,
            },
          },
        }),

        // Courriers ce mois
        prisma.courrier.count({
          where: {
            enregistreParId: userId,
            dateCreation: {
              gte: debutMois,
            },
          },
        }),

        // Courriers en attente d'attribution
        prisma.courrier.count({
          where: {
            statut: StatutCourrier.EN_ATTENTE,
          },
        }),

        // Répartition par type d'expéditeur
        prisma.courrier.groupBy({
          by: ["typeExpediteur"],
          where: {
            enregistreParId: userId,
            dateCreation: {
              gte: debutSemaine,
            },
          },
          _count: {
            _all: true,
          },
        }),
      ]);

      // ✅ CORRECTION BASÉE SUR VOTRE SCHÉMA PRISMA
      // Récupérer tous les courriers de la semaine avec leurs dates
      const courriersSemaineData = await prisma.courrier.findMany({
        where: {
          enregistreParId: userId,
          dateCreation: {
            gte: debutSemaine,
          },
        },
        select: {
          dateCreation: true,
          dateReception: true,
        },
      });

      // Filtrer manuellement ceux qui ont une date de réception
      const courriersAvecReception = courriersSemaineData.filter(
        (courrier) => courrier.dateReception !== null
      );

      // Calculer le taux de saisie rapide (moins d'1 heure entre réception et création)
      const courriersRapides = courriersAvecReception.filter((courrier) => {
        if (!courrier.dateReception) return false;

        const delaiMs =
          courrier.dateCreation.getTime() - courrier.dateReception.getTime();
        const delaiHeures = Math.abs(delaiMs) / (1000 * 60 * 60);

        return delaiHeures <= 1; // Saisie dans l'heure
      }).length;

      const tauxSaisieRapide =
        courriersSemaine > 0
          ? Math.round((courriersRapides / courriersSemaine) * 100)
          : 0;

      return {
        courriersAujourdhui,
        courriersSemaine,
        courriersMois,
        courriersEnAttente,
        tauxSaisieRapide,
        repartitionExpediteurs: repartitionExpediteurs.reduce((acc, item) => {
          acc[item.typeExpediteur] = item._count._all;
          return acc;
        }, {} as Record<string, number>),
      };
    } catch (error) {
      console.error("Erreur récupération stats courriers:", error);
      return {
        courriersAujourdhui: 0,
        courriersSemaine: 0,
        courriersMois: 0,
        courriersEnAttente: 0,
        tauxSaisieRapide: 0,
        repartitionExpediteurs: {},
      };
    }
  }

  static async getStatsUtilisateur(
    userId: string,
    userRole: string,
    coordinationId?: string
  ): Promise<UserStats> {
    if (userRole === "AGENT_RECEPTION") {
      return this.getStatsCourriers(userId);
    } else {
      return this.getStatsAvecFiltrage(userId, userRole, coordinationId);
    }
  }
}
