//src/lib/calendrier-services.ts
import { prisma } from "@/lib/db";
import { PrioriteDossier } from "@prisma/client";

interface EcheanceCalendrier {
  id: string;
  titre: string;
  dossier: string;
  date: Date;
  type: "ECHEANCE_DOSSIER" | "REUNION" | "RAPPEL" | "ECHEANCE_VALIDATION";
  priorite: "HAUTE" | "MOYENNE" | "BASSE";
  assigneA: string;
  dossierId?: string;
  coordinationId?: string;
}

export class CalendrierService {
  static async getEcheancesUtilisateur(
    utilisateurId: string,
    dateDebut: Date,
    dateFin: Date
  ): Promise<EcheanceCalendrier[]> {
    const echeances: EcheanceCalendrier[] = [];

    // 1. Récupérer les dossiers assignés avec échéances
    const dossiers = await prisma.dossier.findMany({
      where: {
        OR: [{ assigneAId: utilisateurId }, { traiteParId: utilisateurId }],
        statut: {
          in: ["ATTRIBUE", "EN_TRAITEMENT", "EN_VALIDATION"],
        },
        AND: [
          {
            OR: [
              {
                datePriseEnCharge: {
                  not: null,
                  gte: dateDebut,
                  lte: dateFin,
                },
              },
              {
                dateAttribution: {
                  not: null,
                  gte: dateDebut,
                  lte: dateFin,
                },
              },
            ],
          },
        ],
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
      },
    });

    // Ajouter les échéances de dossiers basées sur les délais
    for (const dossier of dossiers) {
      // Calculer la date d'échéance basée sur datePriseEnCharge + delaiTraitementMax
      let dateEcheanceCalculee: Date | null = null;

      if (dossier.datePriseEnCharge && dossier.delaiTraitementMax) {
        dateEcheanceCalculee = new Date(dossier.datePriseEnCharge);
        dateEcheanceCalculee.setDate(
          dateEcheanceCalculee.getDate() + dossier.delaiTraitementMax
        );
      }

      if (
        dateEcheanceCalculee &&
        dateEcheanceCalculee >= dateDebut &&
        dateEcheanceCalculee <= dateFin
      ) {
        echeances.push({
          id: `dossier_${dossier.id}`,
          titre: `Échéance: ${dossier.objet}`,
          dossier: dossier.numero,
          date: dateEcheanceCalculee,
          type: "ECHEANCE_DOSSIER",
          priorite: this.getPrioriteCalendrier(dossier.priorite),
          assigneA: dossier.assigneA
            ? `${dossier.assigneA.prenom || ""} ${dossier.assigneA.nom}`.trim()
            : "Non assigné",
          dossierId: dossier.id,
          coordinationId: dossier.coordinationId,
        });

        // Ajouter des rappels automatiques (3 jours avant échéance)
        const dateRappel = new Date(dateEcheanceCalculee);
        dateRappel.setDate(dateRappel.getDate() - 3);

        if (dateRappel >= dateDebut && dateRappel <= dateFin) {
          echeances.push({
            id: `rappel_${dossier.id}`,
            titre: `Rappel: ${dossier.objet}`,
            dossier: dossier.numero,
            date: dateRappel,
            type: "RAPPEL",
            priorite: "MOYENNE",
            assigneA: dossier.assigneA
              ? `${dossier.assigneA.prenom || ""} ${
                  dossier.assigneA.nom
                }`.trim()
              : "Non assigné",
            dossierId: dossier.id,
            coordinationId: dossier.coordinationId,
          });
        }
      }
    }

    // 2. Récupérer les actions de traitement (réunions/consultations)
    const actionsTraitement = await prisma.actionTraitement.findMany({
      where: {
        utilisateurId: utilisateurId,
        typeAction: "CONSULTATION",
        dateDebut: {
          not: null,
          gte: dateDebut,
          lte: dateFin,
        },
      },
      include: {
        dossier: {
          include: {
            coordination: {
              select: {
                id: true,
                nom: true,
              },
            },
          },
        },
      },
    });

    for (const action of actionsTraitement) {
      if (action.dateDebut) {
        echeances.push({
          id: `action_${action.id}`,
          titre: `Consultation: ${action.dossier?.objet || "Sans objet"}`,
          dossier: action.dossier?.numero || "-",
          date: action.dateDebut,
          type: "REUNION",
          priorite: "MOYENNE",
          assigneA: "Équipe de travail",
          dossierId: action.dossierId || undefined,
          coordinationId: action.dossier?.coordinationId,
        });
      }
    }

    return echeances.sort((a, b) => a.date.getTime() - b.date.getTime());
  }

  static async getEcheancesParMois(
    utilisateurId: string,
    mois: number,
    annee: number
  ) {
    const dateDebut = new Date(annee, mois, 1);
    const dateFin = new Date(annee, mois + 1, 0);

    return this.getEcheancesUtilisateur(utilisateurId, dateDebut, dateFin);
  }

  static async getStatsCalendrier(utilisateurId: string) {
    const aujourdHui = new Date();
    const debutMois = new Date(
      aujourdHui.getFullYear(),
      aujourdHui.getMonth(),
      1
    );
    const finMois = new Date(
      aujourdHui.getFullYear(),
      aujourdHui.getMonth() + 1,
      0
    );

    const echeances = await this.getEcheancesUtilisateur(
      utilisateurId,
      debutMois,
      finMois
    );
    const echeancesAujourdHui = echeances.filter(
      (e) => e.date.toDateString() === aujourdHui.toDateString()
    );
    const echeancesEnRetard = echeances.filter((e) => e.date < aujourdHui);

    return {
      totalMois: echeances.length,
      aujourdHui: echeancesAujourdHui.length,
      enRetard: echeancesEnRetard.length,
      cetteSemaine: echeances.filter((e) => {
        const debutSemaine = new Date(aujourdHui);
        debutSemaine.setDate(aujourdHui.getDate() - aujourdHui.getDay() + 1);
        const finSemaine = new Date(debutSemaine);
        finSemaine.setDate(debutSemaine.getDate() + 6);
        return e.date >= debutSemaine && e.date <= finSemaine;
      }).length,
    };
  }

  private static getPrioriteCalendrier(
    prioriteDossier: PrioriteDossier
  ): "HAUTE" | "MOYENNE" | "BASSE" {
    switch (prioriteDossier) {
      case "URGENT":
      case "ELEVEE":
        return "HAUTE";
      case "NORMAL":
        return "MOYENNE";
      case "BASSE":
        return "BASSE";
      default:
        return "MOYENNE";
    }
  }
}
