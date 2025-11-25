//src/lib/notifications-service.ts
import { TypeNotification, NiveauUrgence } from "@prisma/client";

export interface NotificationClient {
  id: string;
  titre: string;
  message: string;
  time: string;
  read: boolean;
  type: "dossier" | "alerte" | "systeme";
  priority: "low" | "medium" | "high";
  dossierId?: string;
  courrierId?: string;
  dateCreation: Date;
}

interface CreateNotificationData {
  utilisateurId: string;
  type: TypeNotification;
  titre: string;
  message: string;
  urgence?: NiveauUrgence;
  dossierId?: string;
  courrierId?: string;
  donnees?: Record<string, unknown>;
}

interface ApiNotification {
  id: string;
  titre: string;
  message: string;
  type: TypeNotification;
  urgence: NiveauUrgence;
  estLue: boolean;
  dossierId?: string | null;
  courrierId?: string | null;
  dateCreation: string;
  dossier?: {
    id: string;
    numero: string;
  } | null;
  courrier?: {
    id: string;
    numero: string;
  } | null;
}

interface ApiResponse {
  success: boolean;
  data?: {
    notifications?: ApiNotification[];
    countNonLues?: number;
    total?: number;
  };
  error?: string;
}

export class NotificationsService {
  private static getAuthHeaders(): HeadersInit {
    try {
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("auth-token")
          : null;
      return {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      };
    } catch (error) {
      console.error("Erreur récupération token:", error);
      return {
        "Content-Type": "application/json",
      };
    }
  }

  static async getNotificationsUtilisateur(
    utilisateurId: string
  ): Promise<NotificationClient[]> {
    try {
      console.log("🔔 Récupération notifications pour:", utilisateurId);

      const response = await fetch(`/api/notifications/${utilisateurId}`, {
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        console.error(`❌ Erreur HTTP: ${response.status}`);
        return [];
      }

      const data: ApiResponse = await response.json();

      const notifications: ApiNotification[] = data.success
        ? data.data?.notifications || []
        : [];

      console.log(`✅ ${notifications.length} notifications récupérées`);
      return notifications.map((notif) => this.formatNotification(notif));
    } catch (error) {
      console.error("❌ Erreur récupération notifications:", error);
      return [];
    }
  }

  static async marquerCommeLue(notificationId: string): Promise<void> {
    try {
      const response = await fetch(`/api/notifications`, {
        method: "PATCH",
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ notificationId }),
      });

      if (!response.ok) {
        throw new Error(`Erreur HTTP: ${response.status}`);
      }

      console.log(`✅ Notification ${notificationId} marquée comme lue`);
    } catch (error) {
      console.error("❌ Erreur marquage notification comme lue:", error);
      throw error;
    }
  }

  static async marquerToutesCommeLues(utilisateurId: string): Promise<void> {
    try {
      const response = await fetch(`/api/notifications`, {
        method: "PUT",
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Erreur HTTP: ${response.status}`);
      }

      console.log(
        `✅ Toutes notifications marquées comme lues pour ${utilisateurId}`
      );
    } catch (error) {
      console.error(
        "❌ Erreur marquage toutes notifications comme lues:",
        error
      );
      throw error;
    }
  }

  static async getNombreNonLues(utilisateurId: string): Promise<number> {
    try {
      const response = await fetch(`/api/notifications/${utilisateurId}`, {
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        console.error(`❌ Erreur HTTP: ${response.status}`);
        return 0;
      }

      const data: ApiResponse = await response.json();

      // Extraire countNonLues du format réel
      const count = data.success ? data.data?.countNonLues || 0 : 0;

      console.log(`🔔 ${count} notifications non lues pour ${utilisateurId}`);
      return count;
    } catch (error) {
      console.error("❌ Erreur comptage notifications non lues:", error);
      return 0;
    }
  }

  static async creerNotification(data: CreateNotificationData): Promise<void> {
    try {
      const response = await fetch("/api/notifications", {
        method: "POST",
        headers: this.getAuthHeaders(),
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error(`Erreur HTTP: ${response.status}`);
      }

      console.log(`✅ Notification créée pour ${data.utilisateurId}`);
    } catch (error) {
      console.error("❌ Erreur création notification:", error);
      throw error;
    }
  }

  private static formatNotification(
    notification: ApiNotification
  ): NotificationClient {
    const maintenant = new Date();
    const dateCreation = new Date(notification.dateCreation);
    const diffMs = maintenant.getTime() - dateCreation.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    let time: string;
    if (diffMins < 1) {
      time = "À l'instant";
    } else if (diffMins < 60) {
      time = `Il y a ${diffMins} min`;
    } else if (diffHours < 24) {
      time = `Il y a ${diffHours} h`;
    } else if (diffDays === 1) {
      time = "Hier";
    } else if (diffDays < 7) {
      time = `Il y a ${diffDays} j`;
    } else if (diffDays < 30) {
      time = `Il y a ${Math.floor(diffDays / 7)} sem`;
    } else {
      time = dateCreation.toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "short",
      });
    }

    const type = this.getNotificationType(notification.type);
    const priority = this.getNotificationPriority(notification.urgence);

    return {
      id: notification.id,
      titre: notification.titre,
      message: notification.message,
      time,
      read: notification.estLue,
      type,
      priority,
      dossierId: notification.dossierId || undefined,
      courrierId: notification.courrierId || undefined,
      dateCreation: dateCreation,
    };
  }

  private static getNotificationType(
    type: TypeNotification
  ): NotificationClient["type"] {
    switch (type) {
      case "NOUVEAU_DOSSIER":
      case "ATTRIBUTION":
      case "VALIDATION_REQUISE":
      case "DOSSIER_CLOTURE":
      case "NOUVEAU_COMMENTAIRE":
      case "CHANGEMENT_STATUT":
        return "dossier";
      case "RETARD_ATTRIBUTION":
      case "RETARD_TRAITEMENT":
      case "URGENCE":
      case "RELANCE_AUTOMATIQUE":
      case "ALERTE_PERFORMANCE":
        return "alerte";
      case "ACCUSE_RECEPTION":
      case "RAPPEL_ECHEANCE":
      default:
        return "systeme";
    }
  }

  private static getNotificationPriority(
    urgence: NiveauUrgence
  ): NotificationClient["priority"] {
    switch (urgence) {
      case "CRITIQUE":
      case "ELEVE":
        return "high";
      case "MOYEN":
        return "medium";
      case "BAS":
        return "low";
      default:
        return "medium";
    }
  }
}
