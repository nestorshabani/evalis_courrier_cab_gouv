// src/app/api/dossiers/[id]/valider/route.ts
import { authorizeApiRequest } from "@/middleware/authorization";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { StatutDossier } from "@prisma/client";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Vérification par le middleware d'autorisation
    const authResponse = await authorizeApiRequest(request);
    if (authResponse) return authResponse;

    // Récupérer l'utilisateur depuis les headers
    const userId = request.headers.get("X-User-ID");
    const userRole = request.headers.get("X-User-Role");
    const userNom = request.headers.get("X-User-Nom");
    const userPrenom = request.headers.get("X-User-Prenom");

    if (!userId || !userRole) {
      return NextResponse.json(
        { success: false, error: "Contexte utilisateur manquant" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const body = await request.json();

    const { decision, commentaire, modificationsDemandees } = body;

    if (!decision) {
      return NextResponse.json(
        { success: false, error: "La décision est requise" },
        { status: 400 }
      );
    }

    // Récupérer le dossier
    const dossier = await prisma.dossier.findUnique({
      where: { id },
    });

    if (!dossier) {
      return NextResponse.json(
        { success: false, error: "Dossier non trouvé" },
        { status: 404 }
      );
    }

    // Vérifier le statut actuel
    if (dossier.statut !== StatutDossier.EN_VALIDATION) {
      return NextResponse.json(
        {
          success: false,
          error: "Le dossier n'est pas en attente de validation",
        },
        { status: 400 }
      );
    }

    // Déterminer le nouveau statut selon la décision
    let nouveauStatut: StatutDossier;
    let messageAction: string;
    let descriptionAction: string;

    switch (decision) {
      case "VALIDÉ":
        nouveauStatut = StatutDossier.VALIDE;
        messageAction = "Validation du dossier";
        descriptionAction = `Dossier validé par ${userPrenom || ""} ${
          userNom || ""
        }`.trim();
        break;

      case "REJETÉ":
        nouveauStatut = StatutDossier.REJETE;
        messageAction = "Rejet du dossier";
        descriptionAction = `Dossier rejeté par ${userPrenom || ""} ${
          userNom || ""
        }`.trim();
        break;

      case "MODIFICATIONS_DEMANDÉES":
        nouveauStatut = StatutDossier.EN_TRAITEMENT; // Retour en traitement
        messageAction = "Modifications demandées";
        descriptionAction = `Modifications demandées par ${userPrenom || ""} ${
          userNom || ""
        }`.trim();
        break;

      default:
        return NextResponse.json(
          { success: false, error: "Décision de validation invalide" },
          { status: 400 }
        );
    }

    //  Mettre à jour le dossier avec le bon statut
    const dossierMisAJour = await prisma.dossier.update({
      where: { id },
      data: {
        statut: nouveauStatut,
        dateValidation: decision === "VALIDÉ" ? new Date() : null,
        decisionFinale: commentaire || messageAction,
        commentairesValidation: commentaire || null,
        // Si modifications demandées, réinitialiser certaines dates
        ...(decision === "MODIFICATIONS_DEMANDÉES" && {
          dateSoumission: null, // Retirer la soumission pour retraitement
        }),
      },
      include: {
        coordination: { select: { nom: true, couleur: true } },
        assigneA: {
          select: { id: true, nom: true, prenom: true, email: true },
        },
        traitePar: {
          select: { id: true, nom: true, prenom: true, email: true },
        },
      },
    });

    // Journalisation
    await prisma.journalAudit.create({
      data: {
        action: `VALIDATION_DOSSIER_${decision}`,
        entite: "Dossier",
        entiteId: id,
        utilisateurId: userId,
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent"),
        reussi: true,
      },
    });

    // Créer une action de traitement adaptée
    await prisma.actionTraitement.create({
      data: {
        typeAction:
          decision === "MODIFICATIONS_DEMANDÉES" ? "REJET" : "VALIDATION",
        description: descriptionAction,
        dossierId: id,
        utilisateurId: userId,
        dateFin: new Date(),
        details: {
          validateur: `${userPrenom || ""} ${userNom || ""}`.trim(),
          roleValidateur: userRole,
          commentaires: commentaire,
          decisionFinale: decision,
          modificationsDemandees: modificationsDemandees,
          dateValidation: new Date().toISOString(),
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: dossierMisAJour,
      message: `${messageAction} avec succès`,
    });
  } catch (error: unknown) {
    console.error("Erreur validation dossier:", error);

    await prisma.journalAudit.create({
      data: {
        action: "ERREUR_VALIDATION",
        entite: "Dossier",
        entiteId: (await params).id,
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
