import { authorizeApiRequest } from "@/middleware/authorization";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // AJOUT: Vérification par le middleware d'autorisation
    const authResponse = await authorizeApiRequest(request);
    if (authResponse) return authResponse;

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

    // Vérifier les permissions (Conseiller/Chargé d'études seulement)
    const allowedRoles = ["CONSEILLER", "CHARGE_ETUDES"];
    if (!allowedRoles.includes(user.role)) {
      return NextResponse.json(
        { success: false, error: "Permissions insuffisantes" },
        { status: 403 }
      );
    }

    const { id } = await params;
    const body = await request.json();
    const { recommandation, commentaires } = body;

    // Récupérer le dossier
    const dossier = await prisma.dossier.findUnique({
      where: { id },
      include: { traitePar: true },
    });

    if (!dossier) {
      return NextResponse.json(
        { success: false, error: "Dossier non trouvé" },
        { status: 404 }
      );
    }

    // Vérifier que l'utilisateur est bien celui qui traite le dossier
    if (dossier.traiteParId !== user.id) {
      return NextResponse.json(
        {
          success: false,
          error: "Vous n'êtes pas le responsable de ce dossier",
        },
        { status: 403 }
      );
    }

    // Vérifier le statut actuel
    if (dossier.statut !== "EN_TRAITEMENT") {
      return NextResponse.json(
        { success: false, error: "Le dossier n'est pas en traitement" },
        { status: 400 }
      );
    }

    // Validation de la recommandation
    if (!recommandation) {
      return NextResponse.json(
        { success: false, error: "La recommandation est obligatoire" },
        { status: 400 }
      );
    }

    // Mettre à jour le dossier
    const dossierMisAJour = await prisma.dossier.update({
      where: { id },
      data: {
        statut: "EN_VALIDATION",
        recommandation,
        dateSoumission: new Date(),
        commentairesValidation: commentaires || null,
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
        action: "SOUMISSION_VALIDATION",
        entite: "Dossier",
        entiteId: id,
        utilisateurId: user.id,
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent"),
        reussi: true,
      },
    });

    // Créer une action de traitement
    await prisma.actionTraitement.create({
      data: {
        typeAction: "SOUMISSION_VALIDATION",
        description: `Soumission pour validation - Recommandation: ${recommandation}`,
        dossierId: id,
        utilisateurId: user.id,
        dateFin: new Date(),
        details: {
          recommandation,
          commentaires,
          dateSoumission: new Date().toISOString(),
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: dossierMisAJour,
      message: "Dossier soumis pour validation avec succès",
    });
  } catch (error: unknown) {
    console.error("Erreur soumission dossier:", error);

    await prisma.journalAudit.create({
      data: {
        action: "ERREUR_SOUMISSION",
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
