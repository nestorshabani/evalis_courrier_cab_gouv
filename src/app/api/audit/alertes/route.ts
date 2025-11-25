// src/app/api/audit/alertes/route.ts
import { NextResponse } from "next/server";
import { AuthServerService } from "@/lib/auth-server"; // ✅ Correction
import { prisma } from "@/lib/db";

interface AlerteSecurite {
  id: string;
  type: string;
  titre: string;
  description: string;
  date: Date;
  utilisateur: string;
  entite: string;
}

interface AlerteDetails {
  reussi: boolean;
  action: string;
  entite: string;
  entiteId?: string;
  adresseIP?: string;
  messageErreur?: string;
}

export async function GET() {
  try {
    const user = await AuthServerService.getCurrentUser(); // ✅ Correction
    if (!user || !["SUPER_ADMIN", "DIRECTEUR_CABINET"].includes(user.role)) {
      return NextResponse.json(
        { success: false, error: "Accès non autorisé" },
        { status: 403 }
      );
    }

    const alertes = await prisma.journalAudit.findMany({
      where: {
        OR: [
          {
            reussi: false,
            dateCreation: {
              gte: new Date(Date.now() - 24 * 60 * 60 * 1000),
            },
          },
          {
            action: {
              in: ["SUPPRESSION", "MODIFICATION_DROITS", "TENTATIVE_CONNEXION"],
            },
            dateCreation: {
              gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
            },
          },
        ],
      },
      include: {
        utilisateur: {
          select: {
            nom: true,
            prenom: true,
          },
        },
      },
      orderBy: {
        dateCreation: "desc",
      },
      take: 10,
    });

    const alertesFormatees: AlerteSecurite[] = alertes.map((alerte) => ({
      id: alerte.id,
      type: alerte.reussi ? "ALERTE" : "CRITIQUE",
      titre: genererTitreAlerte(alerte.action, alerte.reussi),
      description: genererDescriptionAlerte({
        reussi: alerte.reussi,
        action: alerte.action,
        entite: alerte.entite,
        entiteId: alerte.entiteId || undefined,
        adresseIP: alerte.adresseIP || undefined,
        messageErreur: alerte.messageErreur || undefined,
      }),
      date: alerte.dateCreation,
      utilisateur: `${alerte.utilisateur.prenom || ""} ${
        alerte.utilisateur.nom
      }`.trim(),
      entite: alerte.entite,
    }));

    return NextResponse.json({
      success: true,
      data: {
        alertes: alertesFormatees,
      },
    });
  } catch (error) {
    console.error("Erreur récupération alertes:", error);
    return NextResponse.json(
      { success: false, error: "Erreur lors de la récupération des alertes" },
      { status: 500 }
    );
  }
}

function genererTitreAlerte(action: string, reussi: boolean): string {
  if (!reussi) {
    if (action.includes("CONNEXION")) {
      return "Tentative de connexion échouée";
    }
    return "Action échouée nécessitant attention";
  }

  switch (action) {
    case "SUPPRESSION":
      return "Suppression de ressource";
    case "MODIFICATION_DROITS":
      return "Modification des droits utilisateur";
    case "TENTATIVE_CONNEXION":
      return "Tentative de connexion suspecte";
    default:
      return "Action nécessitant vérification";
  }
}

function genererDescriptionAlerte(alerte: AlerteDetails): string {
  if (!alerte.reussi) {
    return `Échec de l'action ${alerte.action} sur ${alerte.entite}${
      alerte.entiteId ? ` (ID: ${alerte.entiteId})` : ""
    }. ${alerte.messageErreur || "Raison non spécifiée"}`;
  }

  switch (alerte.action) {
    case "SUPPRESSION":
      return `Suppression effectuée sur ${alerte.entite}${
        alerte.entiteId ? ` (ID: ${alerte.entiteId})` : ""
      }`;
    case "MODIFICATION_DROITS":
      return `Modification des droits d'accès utilisateur sur ${alerte.entite}`;
    case "TENTATIVE_CONNEXION":
      return `Tentative de connexion depuis l'adresse IP ${
        alerte.adresseIP || "inconnue"
      }`;
    default:
      return `Action ${alerte.action} effectuée sur ${alerte.entite}`;
  }
}
