//src/lib/parametres-service.ts
import { prisma } from "@/lib/db";

interface ParametresSysteme {
  id: string;

  // Général
  nomCabinet: string;
  langue: string;
  fuseauHoraire: string;

  // Sécurité
  complexiteMdp: boolean;
  expirationMdp: number;
  verifDeuxFacteurs: boolean;
  tentativesMaxConnexion: number;
  dureeVerrouillageCompte: number;

  // Notifications
  notifNouveauxDossiers: boolean;
  notifRetards: boolean;
  notifRapports: boolean;
  notifValidations: boolean;

  // Système
  tailleMaxFichier: number;
  autoSauvegarde: boolean;
  frequenceSauvegarde: number;
  retentionLogs: number;

  // Délais par défaut
  delaiAttributionDefaut: number;
  delaiTraitementDefaut: number;
  delaiValidationDefaut: number;

  // Workflow
  creationAutoDossiers: boolean;
  notificationsEmail: boolean;
  relancesAutomatiques: boolean;

  dateCreation: Date;
  dateMiseAJour: Date;
}

interface StatistiquesSysteme {
  // Statistiques générales
  totalUtilisateurs: number;
  totalDossiers: number;
  dossiersActifs: number;
  totalCourriers: number;
  journalEntriesMois: number;
  dossiersEnRetard: number;

  // Nouvelles statistiques pour l'agent de réception
  courriersAujourdhui: number;
  courriersCeMois: number;
  dossiersCrees: number;
}

export class ParametresService {
  static async getParametresSysteme(): Promise<ParametresSysteme> {
    let parametres = await prisma.parametresSysteme.findFirst();

    if (!parametres) {
      // Créer les paramètres par défaut s'ils n'existent pas
      parametres = await prisma.parametresSysteme.create({
        data: {},
      });
    }

    return parametres;
  }

  static async sauvegarderParametres(
    parametres: Partial<ParametresSysteme>,
    utilisateurId?: string
  ) {
    // Validation des données
    this.validerParametres(parametres);

    try {
      // Sauvegarder dans la base de données
      const result = await prisma.parametresSysteme.upsert({
        where: { id: parametres.id || "default" },
        update: {
          ...parametres,
          id: undefined, // Ne pas mettre à jour l'ID
        },
        create: {
          ...parametres,
          id: "default", // ID unique pour les paramètres système
        },
      });

      // Journaliser la modification
      await prisma.journalAudit.create({
        data: {
          action: "MODIFICATION_PARAMETRES",
          entite: "ParametresSysteme",
          entiteId: result.id,
          utilisateurId: utilisateurId || "system",
          reussi: true,
        },
      });

      return { success: true, parametres: result };
    } catch (error) {
      // Journaliser l'erreur
      await prisma.journalAudit.create({
        data: {
          action: "MODIFICATION_PARAMETRES",
          entite: "ParametresSysteme",
          utilisateurId: utilisateurId || "system",
          reussi: false,
          messageErreur:
            error instanceof Error ? error.message : "Erreur inconnue",
        },
      });
      throw error;
    }
  }

  private static validerParametres(parametres: Partial<ParametresSysteme>) {
    if (parametres.tailleMaxFichier && parametres.tailleMaxFichier > 100) {
      throw new Error(
        "La taille maximale des fichiers ne peut pas dépasser 100 MB"
      );
    }

    if (parametres.expirationMdp && parametres.expirationMdp < 30) {
      throw new Error(
        "L'expiration du mot de passe doit être d'au moins 30 jours"
      );
    }

    if (
      parametres.tentativesMaxConnexion &&
      parametres.tentativesMaxConnexion < 3
    ) {
      throw new Error(
        "Le nombre maximum de tentatives de connexion doit être d'au moins 3"
      );
    }
  }

  static async getDelaisParDefaut() {
    const parametres = await this.getParametresSysteme();

    return {
      attribution: parametres.delaiAttributionDefaut,
      traitement: parametres.delaiTraitementDefaut,
      validation: parametres.delaiValidationDefaut,
    };
  }

  static async getConfigurationsDelai() {
    return await prisma.configurationDelai.findMany({
      include: {
        coordination: {
          select: {
            id: true,
            nom: true,
          },
        },
      },
    });
  }

  static async getStatistiquesSysteme(): Promise<StatistiquesSysteme> {
    const maintenant = new Date();
    const debutMois = new Date(
      maintenant.getFullYear(),
      maintenant.getMonth(),
      1
    );
    const aujourdhui = new Date();
    aujourdhui.setHours(0, 0, 0, 0);
    const demain = new Date(aujourdhui);
    demain.setDate(demain.getDate() + 1);

    const [
      totalUtilisateurs,
      totalDossiers,
      dossiersActifs,
      totalCourriers,
      journalEntries,
      dossiersEnRetard,
      courriersAujourdhui,
      courriersCeMois,
      dossiersCrees,
    ] = await Promise.all([
      prisma.utilisateur.count({ where: { estActif: true } }),
      prisma.dossier.count(),
      prisma.dossier.count({
        where: {
          statut: {
            in: ["ATTRIBUE", "EN_TRAITEMENT", "EN_VALIDATION"],
          },
        },
      }),
      prisma.courrier.count(),
      prisma.journalAudit.count({
        where: {
          dateCreation: {
            gte: debutMois,
          },
        },
      }),
      prisma.dossier.count({
        where: {
          estEnRetard: true,
        },
      }),
      // Courriers enregistrés aujourd'hui
      prisma.courrier.count({
        where: {
          dateCreation: {
            gte: aujourdhui,
            lt: demain,
          },
        },
      }),
      // Courriers enregistrés ce mois
      prisma.courrier.count({
        where: {
          dateCreation: {
            gte: debutMois,
          },
        },
      }),
      // Dossiers créés (tous les dossiers)
      prisma.dossier.count(),
    ]);

    return {
      totalUtilisateurs,
      totalDossiers,
      dossiersActifs,
      totalCourriers,
      journalEntriesMois: journalEntries,
      dossiersEnRetard,
      courriersAujourdhui,
      courriersCeMois,
      dossiersCrees,
    };
  }

  // Méthode pour réinitialiser aux paramètres par défaut
  static async reinitialiserParametres(utilisateurId?: string) {
    await prisma.parametresSysteme.deleteMany();
    return await this.sauvegarderParametres({}, utilisateurId);
  }
}
