//src/app/api/alert/priority/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const user = await AuthService.getCurrentUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    // Récupérer les dossiers prioritaires et en retard
    const dossiers = await prisma.dossier.findMany({
      where: {
        OR: [
          { priorite: { in: ["URGENT", "ELEVEE"] } },
          { estEnRetard: true },
          {
            AND: [{ statut: "ATTENTE_ATTRIBUTION" }, { dateAttribution: null }],
          },
        ],
      },
      include: {
        coordination: {
          select: { nom: true },
        },
        assigneA: {
          select: { id: true, nom: true, prenom: true, role: true },
        },
      },
      orderBy: [
        { priorite: "desc" },
        { estEnRetard: "desc" },
        { dateCreation: "desc" },
      ],
      take: 50,
    });

    // Formater les alertes prioritaires
    const priorityAlerts = dossiers.map((dossier) => {
      const maintenant = new Date();
      const dateDepot = new Date(dossier.dateDepot);

      // Calculer le retard en heures
      let heuresRetard = 0;
      let delaiDepasse = false;

      if (dossier.estEnRetard) {
        const dateReference =
          dossier.datePriseEnCharge ||
          dossier.dateAttribution ||
          dossier.dateEnregistrement;
        if (dateReference) {
          const delaiMs =
            maintenant.getTime() - new Date(dateReference).getTime();
          heuresRetard = Math.floor(delaiMs / (1000 * 60 * 60));
          delaiDepasse = true;
        }
      }

      // Déterminer les canaux de contact basés sur le type d'expéditeur
      const canauxContact = ["EMAIL"]; // Toujours email
      if (dossier.contactExpediteur?.includes("@")) {
        canauxContact.push("EMAIL");
      }
      if (dossier.contactExpediteur?.match(/[0-9]/)) {
        canauxContact.push("TELEPHONE");
      }

      // ✅ LOGIQUE AMÉLIORÉE pour dateEcheance
      let dateEcheance: string;

      if (dossier.dateCloture) {
        // Si le dossier est clôturé, utiliser la date de clôture
        dateEcheance = dossier.dateCloture.toISOString();
      } else if (dossier.delaiTraitementMax) {
        // Si un délai max est défini, calculer à partir de la date de prise en charge ou attribution
        const dateReference =
          dossier.datePriseEnCharge ||
          dossier.dateAttribution ||
          dossier.dateEnregistrement;
        const dateRef = new Date(dateReference);
        dateRef.setDate(dateRef.getDate() + dossier.delaiTraitementMax);
        dateEcheance = dateRef.toISOString();
      } else {
        // Fallback: +7 jours à partir de la date de dépôt
        const dateDefaut = new Date(dateDepot);
        dateDefaut.setDate(dateDefaut.getDate() + 7);
        dateEcheance = dateDefaut.toISOString();
      }

      return {
        id: dossier.id,
        dossierId: dossier.id,
        dossierNumero: dossier.numero,
        objet: dossier.objet,
        typeExpediteur: dossier.typeExpediteur,
        nomExpediteur: dossier.nomExpediteur,
        coordination: dossier.coordination.nom,
        priorite: dossier.priorite,
        statut: dossier.statut,
        delaiDepasse,
        heuresRetard,
        assigneA: dossier.assigneA
          ? {
              id: dossier.assigneA.id,
              nom: dossier.assigneA.nom,
              prenom: dossier.assigneA.prenom || "",
              role: dossier.assigneA.role,
            }
          : undefined,
        dateDepot: dateDepot.toISOString(),
        dateEcheance, // ✅ UTILISATION DE LA LOGIQUE AMÉLIORÉE
        canauxContact,
      };
    });

    return NextResponse.json(priorityAlerts);
  } catch (error) {
    console.error("Erreur API alerts priority:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
