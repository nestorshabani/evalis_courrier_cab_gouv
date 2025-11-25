import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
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

    // Vérifier les permissions (Directeur, Ministre, Super Admin)
    const allowedRoles = [
      "DIRECTEUR_CABINET",
      "MINISTRE_FINANCES",
      "SUPER_ADMIN",
    ];
    if (!allowedRoles.includes(user.role)) {
      return NextResponse.json(
        { success: false, error: "Permissions insuffisantes" },
        { status: 403 }
      );
    }

    const { id } = await params;
    const body = await request.json();
    const { motifs, commentaires } = body;

    if (!motifs) {
      return NextResponse.json(
        { success: false, error: "Les motifs du rejet sont obligatoires" },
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
    if (dossier.statut !== "EN_VALIDATION") {
      return NextResponse.json(
        {
          success: false,
          error: "Le dossier n'est pas en attente de validation",
        },
        { status: 400 }
      );
    }

    // Vérifier les permissions spécifiques par coordination si nécessaire
    if (
      user.role === "MINISTRE_FINANCES" &&
      user.coordinationId !== dossier.coordinationId
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Vous ne pouvez rejeter que les dossiers de votre coordination",
        },
        { status: 403 }
      );
    }

    // Mettre à jour le dossier
    const dossierMisAJour = await prisma.dossier.update({
      where: { id },
      data: {
        statut: "REJETE",
        dateValidation: new Date(),
        decisionFinale: "Dossier rejeté",
        commentairesValidation: `Motifs: ${motifs}${
          commentaires ? ` - ${commentaires}` : ""
        }`,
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
        action: "REJET_DOSSIER",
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
        typeAction: "REJET",
        description: `Rejet du dossier - Motifs: ${motifs}`,
        dossierId: id,
        utilisateurId: user.id,
        dateFin: new Date(),
        details: {
          validateur: user.nom,
          roleValidateur: user.role,
          motifs,
          commentaires,
          dateRejet: new Date().toISOString(),
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: dossierMisAJour,
      message: "Dossier rejeté avec succès",
    });
  } catch (error: unknown) {
    console.error("Erreur rejet dossier:", error);

    await prisma.journalAudit.create({
      data: {
        action: "ERREUR_REJET",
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
