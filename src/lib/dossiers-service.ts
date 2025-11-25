//src/lib/dossiers-services.ts
import { prisma } from "@/lib/db";
import { StatutDossier } from "@prisma/client";

interface DossierAvecRelations {
  id: string;
  numero: string;
  objet: string;
  statut: StatutDossier;
  priorite: string;
  dateDepot: Date;
  dateAttribution: Date | null;
  datePriseEnCharge: Date | null;
  dateEcheance?: Date | null;
  delaiTraitementMax: number | null;
  estEnRetard: boolean;
  coordination: {
    id: string;
    nom: string;
  };
  assigneA?: {
    id: string;
    nom: string;
    prenom: string | null;
  };
  actionsTraitement: Array<{
    id: string;
    dateCreation: Date;
  }>;
}

interface DossierAvecProgression extends DossierAvecRelations {
  progression: number;
  estEnRetard: boolean;
  dateEcheance: Date | null;
}

export class DossiersService {
  static async getMesDossiers(
    utilisateurId: string
  ): Promise<DossierAvecProgression[]> {
    const dossiers = await prisma.dossier.findMany({
      where: {
        OR: [{ assigneAId: utilisateurId }, { traiteParId: utilisateurId }],
        statut: {
          in: [
            "ATTRIBUE",
            "EN_TRAITEMENT",
            "EN_VALIDATION",
            "VALIDE",
            "CLOTURE",
          ],
        },
      },
      include: {
        coordination: {
          select: {
            id: true,
            nom: true,
          },
        },
        assigneA: {
          select: {
            id: true,
            nom: true,
            prenom: true,
          },
        },
        actionsTraitement: {
          where: {
            utilisateurId: utilisateurId,
          },
          orderBy: {
            dateCreation: "desc",
          },
          take: 1,
        },
      },
      orderBy: [{ priorite: "desc" }, { dateDepot: "desc" }],
    });

    return dossiers.map((dossier) =>
      this.calculerProgression(dossier as DossierAvecRelations)
    );
  }

  static async getDossiersStats(utilisateurId: string) {
    const dossiers = await this.getMesDossiers(utilisateurId);

    const dossiersEnRetard = dossiers.filter(
      (dossier) =>
        dossier.estEnRetard &&
        dossier.statut !== "CLOTURE" &&
        dossier.statut !== "VALIDE"
    );

    return {
      total: dossiers.length,
      enTraitement: dossiers.filter((d) => d.statut === "EN_TRAITEMENT").length,
      enAttente: dossiers.filter((d) => d.statut === "ATTRIBUE").length,
      enRetard: dossiersEnRetard.length,
      termines: dossiers.filter(
        (d) => d.statut === "CLOTURE" || d.statut === "VALIDE"
      ).length,
    };
  }

  private static calculerProgression(
    dossier: DossierAvecRelations
  ): DossierAvecProgression {
    let progression = 0;

    switch (dossier.statut) {
      case "ATTRIBUE":
        progression = 25;
        break;
      case "EN_TRAITEMENT":
        progression = 50;
        break;
      case "EN_VALIDATION":
        progression = 75;
        break;
      case "VALIDE":
      case "CLOTURE":
        progression = 100;
        break;
      default:
        progression = 0;
    }

    // Calculer si en retard
    const maintenant = new Date();
    const dateEcheanceCalculee = this.calculerDateEcheance(dossier);
    const estEnRetard = Boolean(
      dateEcheanceCalculee &&
        dateEcheanceCalculee < maintenant &&
        dossier.statut !== "CLOTURE" &&
        dossier.statut !== "VALIDE"
    );

    return {
      ...dossier,
      progression,
      estEnRetard,
      dateEcheance: dateEcheanceCalculee,
    };
  }

  private static calculerDateEcheance(
    dossier: DossierAvecRelations
  ): Date | null {
    if (dossier.datePriseEnCharge && dossier.delaiTraitementMax) {
      const dateEcheance = new Date(dossier.datePriseEnCharge);
      dateEcheance.setDate(dateEcheance.getDate() + dossier.delaiTraitementMax);
      return dateEcheance;
    }
    return null;
  }
}
