//src/app/api/dossiers/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";
import {
  Prisma,
  PrioriteDossier,
  TypeExpediteur,
  TypeRecommandation,
  StatutDossier,
} from "@prisma/client";

export async function GET(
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

    const user = await AuthService.verifyToken(token);
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Token invalide" },
        { status: 401 }
      );
    }

    const dossier = await prisma.dossier.findUnique({
      where: { id },
      include: {
        coordination: {
          select: {
            id: true,
            nom: true,
            description: true,
            couleur: true,
          },
        },
        assigneA: {
          select: {
            id: true,
            nom: true,
            prenom: true,
            email: true,
            role: true,
          },
        },
        traitePar: {
          select: {
            id: true,
            nom: true,
            prenom: true,
            email: true,
          },
        },
        documents: {
          orderBy: { dateCreation: "desc" },
          select: {
            id: true,
            type: true,
            titre: true,
            dateCreation: true,
            auteur: {
              select: {
                nom: true,
                prenom: true,
              },
            },
          },
        },
        actionsTraitement: {
          orderBy: { dateCreation: "desc" },
          include: {
            utilisateur: {
              select: {
                nom: true,
                prenom: true,
                role: true,
              },
            },
          },
        },
        _count: {
          select: {
            documents: true,
            actionsTraitement: true,
          },
        },
      },
    });

    if (!dossier) {
      return NextResponse.json(
        { success: false, error: "Dossier non trouvé" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: dossier });
  } catch (error: unknown) {
    console.error("Erreur API GET dossier:", error);
    return NextResponse.json(
      { success: false, error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}

// PATCH - Modification partielle d'un dossier
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> } // ← CORRECTION ICI
) {
  try {
    const { id } = await params; // ← AJOUTER await

    const token = request.headers.get("authorization")?.replace("Bearer ", "");
    if (!token) {
      return NextResponse.json(
        { success: false, error: "Token manquant" },
        { status: 401 }
      );
    }

    const user = await AuthService.verifyToken(token);
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Token invalide" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const {
      objet,
      description,
      typeExpediteur,
      nomExpediteur,
      contactExpediteur,
      adresseExpediteur,
      priorite,
      coordinationId,
      assigneAId,
      statut,
      motsCles,
    } = body;

    // Vérifier si le dossier existe
    const dossierExistant = await prisma.dossier.findUnique({
      where: { id }, // ← UTILISER id directement
    });

    if (!dossierExistant) {
      return NextResponse.json(
        { success: false, error: "Dossier non trouvé" },
        { status: 404 }
      );
    }

    // ... reste du code PATCH inchangé ...
    const allowedRoles = [
      "AGENT_RECEPTION",
      "DIRECTEUR_CABINET",
      "SUPER_ADMIN",
    ];
    if (!allowedRoles.includes(user.role)) {
      return NextResponse.json(
        { success: false, error: "Permissions insuffisantes" },
        { status: 403 }
      );
    }

    const updateData: Prisma.DossierUpdateInput = {};

    if (objet !== undefined) updateData.objet = objet.trim();
    if (description !== undefined) updateData.description = description?.trim();
    if (typeExpediteur !== undefined)
      updateData.typeExpediteur = typeExpediteur as TypeExpediteur;
    if (nomExpediteur !== undefined)
      updateData.nomExpediteur = nomExpediteur.trim();
    if (contactExpediteur !== undefined)
      updateData.contactExpediteur = contactExpediteur?.trim();
    if (adresseExpediteur !== undefined)
      updateData.adresseExpediteur = adresseExpediteur?.trim();
    if (priorite !== undefined)
      updateData.priorite = priorite as PrioriteDossier;
    if (coordinationId !== undefined)
      updateData.coordination = { connect: { id: coordinationId } };
    if (assigneAId !== undefined) {
      if (assigneAId) {
        updateData.assigneA = { connect: { id: assigneAId } };
        if (!dossierExistant.dateAttribution) {
          updateData.dateAttribution = new Date();
        }
      } else {
        updateData.assigneA = { disconnect: true };
      }
    }
    if (statut !== undefined) updateData.statut = statut as StatutDossier;
    if (motsCles !== undefined) updateData.motsCles = motsCles;

    const dossierModifie = await prisma.dossier.update({
      where: { id }, // ← UTILISER id directement
      data: updateData,
      include: {
        coordination: {
          select: { id: true, nom: true, couleur: true },
        },
        assigneA: {
          select: { id: true, nom: true, prenom: true, email: true },
        },
      },
    });

    await prisma.actionTraitement.create({
      data: {
        typeAction: "MODIFICATION",
        description: "Modification des informations du dossier via formulaire",
        dossierId: id, // ← UTILISER id directement
        utilisateurId: user.id,
        details: {
          champsModifies: Object.keys(updateData),
          ancienStatut: dossierExistant.statut,
          nouvelStatut: dossierModifie.statut,
        },
      },
    });

    await prisma.journalAudit.create({
      data: {
        action: "MODIFICATION_DOSSIER_PATCH",
        entite: "Dossier",
        entiteId: id, // ← UTILISER id directement
        utilisateurId: user.id,
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent"),
        reussi: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: dossierModifie,
      message: "Dossier modifié avec succès",
    });
  } catch (error: unknown) {
    console.error("Erreur API PATCH dossier:", error);

    const { id } = await params; // ← AJOUTER pour l'erreur

    await prisma.journalAudit.create({
      data: {
        action: "ERREUR_MODIFICATION_DOSSIER_PATCH",
        entite: "Système",
        entiteId: id, // ← UTILISER id directement
        utilisateurId: "unknown",
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent"),
        reussi: false,
        messageErreur:
          error instanceof Error ? error.message : "Erreur inconnue",
      },
    });

    return NextResponse.json(
      { success: false, error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}

// PUT - Modifier un dossier (modification complète)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> } // ← CORRECTION ICI
) {
  try {
    const { id } = await params; // ← AJOUTER await

    const token = request.headers.get("authorization")?.replace("Bearer ", "");
    if (!token) {
      return NextResponse.json(
        { success: false, error: "Token manquant" },
        { status: 401 }
      );
    }

    const user = await AuthService.verifyToken(token);
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Token invalide" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const {
      objet,
      description,
      typeExpediteur,
      nomExpediteur,
      contactExpediteur,
      priorite,
      coordinationId,
      adresseExpediteur,
      motsCles,
      recommandation,
      decisionFinale,
      commentairesValidation,
    } = body;

    // Vérifier si le dossier existe
    const dossierExistante = await prisma.dossier.findUnique({
      where: { id },
    });

    if (!dossierExistante) {
      return NextResponse.json(
        { success: false, error: "Dossier non trouvé" },
        { status: 404 }
      );
    }

    let autorise = false;

    switch (dossierExistante.statut) {
      case "ATTENTE_ATTRIBUTION":
        autorise = ["DIRECTEUR_CABINET", "SUPER_ADMIN"].includes(user.role);
        break;
      case "ATTRIBUE":
      case "EN_TRAITEMENT":
        autorise =
          dossierExistante.assigneAId === user.id ||
          ["DIRECTEUR_CABINET", "SUPER_ADMIN"].includes(user.role);
        break;
      case "EN_VALIDATION":
        autorise = [
          "DIRECTEUR_CABINET",
          "SUPER_ADMIN",
          "MINISTRE_FINANCES",
        ].includes(user.role);
        break;
      default:
        autorise = ["SUPER_ADMIN"].includes(user.role);
    }

    if (!autorise) {
      await prisma.journalAudit.create({
        data: {
          action: "TENTATIVE_MODIFICATION_DOSSIER_NON_AUTORISEE",
          entite: "Dossier",
          entiteId: id,
          utilisateurId: user.id,
          adresseIP: request.headers.get("x-forwarded-for") || "unknown",
          agentUtilisateur: request.headers.get("user-agent"),
          reussi: false,
          messageErreur: "Permissions insuffisantes pour modifier ce dossier",
        },
      });

      return NextResponse.json(
        { success: false, error: "Permissions insuffisantes" },
        { status: 403 }
      );
    }

    const updateData: Prisma.DossierUpdateInput = {};

    if (objet !== undefined) updateData.objet = objet.trim();
    if (description !== undefined) updateData.description = description?.trim();
    if (typeExpediteur !== undefined)
      updateData.typeExpediteur = typeExpediteur as TypeExpediteur;
    if (nomExpediteur !== undefined)
      updateData.nomExpediteur = nomExpediteur.trim();
    if (contactExpediteur !== undefined)
      updateData.contactExpediteur = contactExpediteur?.trim();
    if (priorite !== undefined)
      updateData.priorite = priorite as PrioriteDossier;
    if (coordinationId !== undefined)
      updateData.coordination = { connect: { id: coordinationId } };
    if (adresseExpediteur !== undefined)
      updateData.adresseExpediteur = adresseExpediteur?.trim();
    if (motsCles !== undefined) updateData.motsCles = motsCles;
    if (recommandation !== undefined)
      updateData.recommandation = recommandation as TypeRecommandation;
    if (decisionFinale !== undefined)
      updateData.decisionFinale = decisionFinale;
    if (commentairesValidation !== undefined)
      updateData.commentairesValidation = commentairesValidation;

    const dossierModifie = await prisma.dossier.update({
      where: { id }, // ← UTILISER id directement
      data: updateData,
      include: {
        coordination: {
          select: { nom: true, couleur: true },
        },
        assigneA: {
          select: { id: true, nom: true, prenom: true },
        },
      },
    });

    await prisma.actionTraitement.create({
      data: {
        typeAction: "MODIFICATION",
        description: "Modification des informations du dossier",
        dossierId: id, // ← UTILISER id directement
        utilisateurId: user.id,
        details: {
          champsModifies: Object.keys(updateData),
          ancienStatut: dossierExistante.statut,
          nouvelStatut: dossierModifie.statut,
        },
      },
    });

    await prisma.journalAudit.create({
      data: {
        action: "MODIFICATION_DOSSIER",
        entite: "Dossier",
        entiteId: id, // ← UTILISER id directement
        utilisateurId: user.id,
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent"),
        reussi: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: dossierModifie,
      message: "Dossier modifié avec succès",
    });
  } catch (error: unknown) {
    console.error("Erreur API PUT dossier:", error);

    const { id } = await params; // ← AJOUTER pour l'erreur

    await prisma.journalAudit.create({
      data: {
        action: "ERREUR_MODIFICATION_DOSSIER",
        entite: "Système",
        entiteId: id, // ← UTILISER id directement
        utilisateurId: "unknown",
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent"),
        reussi: false,
        messageErreur:
          error instanceof Error ? error.message : "Erreur inconnue",
      },
    });

    return NextResponse.json(
      { success: false, error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}

// DELETE - Supprimer un dossier (restreint)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> } // ← CORRECTION ICI
) {
  try {
    const { id } = await params; // ← AJOUTER await

    const token = request.headers.get("authorization")?.replace("Bearer ", "");
    if (!token) {
      return NextResponse.json(
        { success: false, error: "Token manquant" },
        { status: 401 }
      );
    }

    const user = await AuthService.verifyToken(token);

    if (!user || user.role !== "SUPER_ADMIN") {
      await prisma.journalAudit.create({
        data: {
          action: "TENTATIVE_SUPPRESSION_DOSSIER_NON_AUTORISEE",
          entite: "Dossier",
          entiteId: id, // ← UTILISER id directement
          utilisateurId: user?.id || "unknown",
          adresseIP: request.headers.get("x-forwarded-for") || "unknown",
          agentUtilisateur: request.headers.get("user-agent"),
          reussi: false,
          messageErreur:
            "Tentative de suppression sans permissions Super Admin",
        },
      });

      return NextResponse.json(
        { success: false, error: "Accès non autorisé" },
        { status: 403 }
      );
    }

    const dossier = await prisma.dossier.findUnique({
      where: { id }, // ← UTILISER id directement
      include: {
        _count: {
          select: {
            documents: true,
            actionsTraitement: true,
          },
        },
      },
    });

    if (!dossier) {
      return NextResponse.json(
        { success: false, error: "Dossier non trouvé" },
        { status: 404 }
      );
    }

    if (dossier._count.documents > 0) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Impossible de supprimer un dossier avec des documents associés",
        },
        { status: 409 }
      );
    }

    await prisma.actionTraitement.deleteMany({
      where: { dossierId: id },
    });

    await prisma.dossier.delete({
      where: { id },
    });

    await prisma.journalAudit.create({
      data: {
        action: "SUPPRESSION_DOSSIER",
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
      message: "Dossier supprimé avec succès",
    });
  } catch (error: unknown) {
    console.error("Erreur API DELETE dossier:", error);

    const { id } = await params;

    await prisma.journalAudit.create({
      data: {
        action: "ERREUR_SUPPRESSION_DOSSIER",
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

    return NextResponse.json(
      { success: false, error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}
