import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";
import {
  Prisma,
  TypeActionTraitement,
  StatutDossier,
  RoleUtilisateur,
} from "@prisma/client";

interface AuthenticatedUser {
  id: string;
  nom: string;
  prenom?: string;
  role: RoleUtilisateur;
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const token = request.headers.get("authorization")?.replace("Bearer ", "");
    if (!token) {
      return NextResponse.json(
        { success: false, error: "Token manquant" },
        { status: 401 }
      );
    }

    const user = (await AuthService.verifyToken(token)) as AuthenticatedUser;
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Token invalide" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { nouveauStatut, commentaire } = body;

    if (!nouveauStatut) {
      return NextResponse.json(
        { success: false, error: "Nouveau statut manquant" },
        { status: 400 }
      );
    }

    // Vérifier que le dossier existe
    const dossier = await prisma.dossier.findUnique({
      where: { id },
    });

    if (!dossier) {
      return NextResponse.json(
        { success: false, error: "Dossier non trouvé" },
        { status: 404 }
      );
    }

    if (
      !Object.values(StatutDossier).includes(nouveauStatut as StatutDossier)
    ) {
      return NextResponse.json(
        { success: false, error: "Statut invalide" },
        { status: 400 }
      );
    }

    // Vérifier les permissions selon le changement de statut
    const autorise = verifierPermissionsStatut(
      user,
      dossier.statut as StatutDossier,
      nouveauStatut as StatutDossier
    );
    if (!autorise) {
      return NextResponse.json(
        {
          success: false,
          error: "Permissions insuffisantes pour ce changement de statut",
        },
        { status: 403 }
      );
    }

    const updateData: Prisma.DossierUpdateInput = {
      statut: nouveauStatut as StatutDossier,
    };

    switch (nouveauStatut) {
      case "ATTRIBUE":
        if (!dossier.dateAttribution) {
          updateData.dateAttribution = new Date();
        }
        break;
      case "EN_TRAITEMENT":
        if (!dossier.datePriseEnCharge) {
          updateData.datePriseEnCharge = new Date();
        }
        updateData.traitePar = { connect: { id: user.id } };
        break;
      case "EN_VALIDATION":
        if (!dossier.dateSoumission) {
          updateData.dateSoumission = new Date();
        }
        break;
      case "VALIDE":
        if (!dossier.dateValidation) {
          updateData.dateValidation = new Date();
        }
        break;
      case "CLOTURE":
        if (!dossier.dateCloture) {
          updateData.dateCloture = new Date();
        }
        break;
      case "REJETE":
        updateData.statut = "REJETE" as StatutDossier;
        break;
      case "ARCHIVE":
        updateData.statut = "ARCHIVE" as StatutDossier;
        updateData.estArchive = true;
        updateData.dateArchivage = new Date();
        updateData.archivePar = { connect: { id: user.id } };
        break;
    }

    // Mettre à jour le dossier
    const dossierModifie = await prisma.dossier.update({
      where: { id }, // ← UTILISER id directement
      data: updateData,
      include: {
        coordination: { select: { nom: true, couleur: true } },
        assigneA: { select: { id: true, nom: true, prenom: true } },
        traitePar: { select: { id: true, nom: true, prenom: true } },
      },
    });

    let typeAction: TypeActionTraitement = "MODIFICATION";

    // Déterminer le type d'action selon le changement de statut
    switch (nouveauStatut) {
      case "ATTRIBUE":
        typeAction = "ATTRIBUTION";
        break;
      case "EN_TRAITEMENT":
        typeAction = "PRISE_EN_CHARGE";
        break;
      case "EN_VALIDATION":
        typeAction = "SOUMISSION_VALIDATION";
        break;
      case "VALIDE":
        typeAction = "VALIDATION";
        break;
      case "CLOTURE":
        typeAction = "CLOTURE";
        break;
      case "REJETE":
        typeAction = "REJET";
        break;
      case "ARCHIVE":
        typeAction = "ARCHIVAGE";
        break;
    }

    await prisma.actionTraitement.create({
      data: {
        typeAction,
        description: `Changement de statut: ${
          dossier.statut
        } → ${nouveauStatut}${commentaire ? ` - ${commentaire}` : ""}`,
        dossierId: id, // ← UTILISER id directement
        utilisateurId: user.id,
        details: {
          ancienStatut: dossier.statut,
          nouveauStatut,
          commentaire,
          effectuePar: `${user.prenom || ""} ${user.nom}`.trim(),
          typeChangement: "STATUT",
          timestamp: new Date().toISOString(),
        },
      },
    });

    await prisma.journalAudit.create({
      data: {
        action: `CHANGEMENT_STATUT_DOSSIER_${nouveauStatut}`,
        entite: "Dossier",
        entiteId: id,
        utilisateurId: user.id,
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent"),
        reussi: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: dossierModifie,
      message: "Statut mis à jour avec succès",
    });
  } catch (error: unknown) {
    console.error("Erreur API changement statut dossier:", error);

    // Journal d'erreur
    try {
      const { id } = await params;
      await prisma.journalAudit.create({
        data: {
          action: "ERREUR_CHANGEMENT_STATUT_DOSSIER",
          entite: "Système",
          entiteId: id,
          utilisateurId: "unknown",
          adresseIP: request.headers.get("x-forwarded-for") || "unknown",
          agentUtilisateur: request.headers.get("user-agent"),
          reussi: false,
          messageErreur:
            error instanceof Error ? error.message : "Erreur inconnue",
        },
      });
    } catch (auditError) {
      console.error("Erreur journalisation:", auditError);
    }

    return NextResponse.json(
      { success: false, error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}

function verifierPermissionsStatut(
  user: AuthenticatedUser,
  ancienStatut: StatutDossier,
  nouveauStatut: StatutDossier
): boolean {
  // Définition des transitions autorisées par rôle
  const transitionsAutorisees: Record<
    RoleUtilisateur,
    (StatutDossier | "*")[]
  > = {
    AGENT_RECEPTION: ["ATTENTE_ATTRIBUTION"],
    CHARGE_ETUDES: ["EN_TRAITEMENT", "EN_VALIDATION"],
    CONSEILLER: ["EN_TRAITEMENT", "EN_VALIDATION"],
    DIRECTEUR_CABINET: [
      "ATTENTE_ATTRIBUTION",
      "ATTRIBUE",
      "EN_VALIDATION",
      "VALIDE",
      "CLOTURE",
      "REJETE",
    ],
    MINISTRE_FINANCES: ["EN_VALIDATION", "VALIDE", "CLOTURE", "REJETE"],
    SUPER_ADMIN: ["*"],
  };

  const rolesAutorises = transitionsAutorisees[user.role] || [];

  if (nouveauStatut === "ARCHIVE") {
    return ["DIRECTEUR_CABINET", "SUPER_ADMIN"].includes(user.role);
  }

  return rolesAutorises.includes(nouveauStatut) || rolesAutorises.includes("*");
}
