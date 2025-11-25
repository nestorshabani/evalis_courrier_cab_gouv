// src/lib/notifications.ts
import { prisma } from "@/lib/db";
import { Prisma, TypeNotification, NiveauUrgence } from "@prisma/client";

export class NotificationService {
  // Créer une notification
  static async createNotification({
    utilisateurId,
    type,
    titre,
    message,
    dossierId,
    urgence = "MOYEN",
    donnees = {},
  }: {
    utilisateurId: string;
    type: TypeNotification;
    titre: string;
    message: string;
    dossierId?: string;
    urgence?: NiveauUrgence;
    donnees?: Prisma.InputJsonValue;
  }) {
    try {
      return await prisma.notification.create({
        data: {
          type,
          titre,
          message,
          utilisateurId,
          dossierId,
          urgence,
          donnees,
        },
      });
    } catch (error) {
      console.error("Erreur création notification:", error);
    }
  }

  // Notifications pour retard d'attribution
  static async checkRetardsAttribution() {
    const dossiersEnRetard = await prisma.dossier.findMany({
      where: {
        statut: "ATTENTE_ATTRIBUTION",
        dateEnregistrement: {
          lt: new Date(Date.now() - 24 * 60 * 60 * 1000), // +24h
        },
      },
      include: {
        coordination: true,
      },
    });

    for (const dossier of dossiersEnRetard) {
      // Notifier le Directeur de Cabinet
      const directeurs = await prisma.utilisateur.findMany({
        where: { role: "DIRECTEUR_CABINET" },
      });

      for (const directeur of directeurs) {
        await this.createNotification({
          utilisateurId: directeur.id,
          type: "RETARD_ATTRIBUTION",
          titre: "Dossier en retard d'attribution",
          message: `Le dossier ${dossier.numero} attend une attribution depuis plus de 24h`,
          dossierId: dossier.id,
          urgence: "ELEVE",
          donnees: {
            dossierNumero: dossier.numero,
            delai: "24h",
            coordination: dossier.coordination.nom,
          },
        });
      }
    }
  }

  // Notifications pour retard de traitement
  static async checkRetardsTraitement() {
    const dossiersEnRetard = await prisma.dossier.findMany({
      where: {
        statut: "EN_TRAITEMENT",
        datePriseEnCharge: {
          lt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // +72h
        },
      },
      include: {
        assigneA: true,
        coordination: true,
      },
    });

    for (const dossier of dossiersEnRetard) {
      if (dossier.assigneA) {
        await this.createNotification({
          utilisateurId: dossier.assigneA.id,
          type: "RETARD_TRAITEMENT",
          titre: "Dossier en retard de traitement",
          message: `Le dossier ${dossier.numero} est en traitement depuis plus de 3 jours`,
          dossierId: dossier.id,
          urgence: "ELEVE",
          donnees: {
            dossierNumero: dossier.numero,
            delai: "3 jours",
            datePriseEnCharge: dossier.datePriseEnCharge,
          },
        });
      }
    }
  }

  // Notification de changement de statut
  static async notifyChangementStatut(
    dossierId: string,
    ancienStatut: string,
    nouvelStatut: string,
    effectuePar: string
  ) {
    const dossier = await prisma.dossier.findUnique({
      where: { id: dossierId },
      include: {
        assigneA: true,
        coordination: true,
      },
    });

    if (!dossier) return;

    const utilisateursANotifier = await prisma.utilisateur.findMany({
      where: {
        OR: [
          { role: "DIRECTEUR_CABINET" },
          { role: "SUPER_ADMIN" },
          { id: dossier.assigneAId || "" },
        ],
      },
    });

    for (const utilisateur of utilisateursANotifier) {
      if (utilisateur.id !== effectuePar) {
        await this.createNotification({
          utilisateurId: utilisateur.id,
          type: "CHANGEMENT_STATUT",
          titre: "Changement de statut de dossier",
          message: `Le dossier ${dossier.numero} est passé de ${ancienStatut} à ${nouvelStatut}`,
          dossierId: dossier.id,
          urgence: "MOYEN",
          donnees: {
            dossierNumero: dossier.numero,
            ancienStatut,
            nouvelStatut,
            effectuePar,
          },
        });
      }
    }
  }
}
