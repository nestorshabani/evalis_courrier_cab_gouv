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

    // Vérifier les permissions (Super Admin seulement)
    const allowedRoles = ["SUPER_ADMIN"];
    if (!allowedRoles.includes(user.role)) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Permissions insuffisantes. Seul le Super Admin peut clôturer les dossiers",
        },
        { status: 403 }
      );
    }

    const { id } = await params;
    const body = await request.json();
    const { commentaires } = body;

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
    if (dossier.statut !== "VALIDE") {
      return NextResponse.json(
        {
          success: false,
          error: "Seuls les dossiers validés peuvent être clôturés",
        },
        { status: 400 }
      );
    }

    // Mettre à jour le dossier
    const dossierMisAJour = await prisma.dossier.update({
      where: { id },
      data: {
        statut: "CLOTURE",
        dateCloture: new Date(),
        commentairesValidation: commentaires
          ? `${dossier.commentairesValidation || ""} - Clôture: ${commentaires}`
          : dossier.commentairesValidation,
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
        action: "CLOTURE_DOSSIER",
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
        typeAction: "CLOTURE",
        description: "Clôture définitive du dossier",
        dossierId: id,
        utilisateurId: user.id,
        dateFin: new Date(),
        details: {
          cloturePar: user.nom,
          commentaires,
          dateCloture: new Date().toISOString(),
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: dossierMisAJour,
      message: "Dossier clôturé avec succès",
    });
  } catch (error: unknown) {
    console.error("Erreur clôture dossier:", error);

    await prisma.journalAudit.create({
      data: {
        action: "ERREUR_CLOTURE",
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
