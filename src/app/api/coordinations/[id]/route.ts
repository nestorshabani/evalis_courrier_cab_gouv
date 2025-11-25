import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";

// SUPPRIMER l'interface RouteParams

// GET - Récupérer une coordination spécifique
export async function GET(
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

    const coordination = await prisma.coordination.findUnique({
      where: { id }, // ← UTILISER id directement
      include: {
        utilisateurs: {
          select: {
            id: true,
            nom: true,
            prenom: true,
            email: true,
            role: true,
            estActif: true,
          },
        },
        dossiers: {
          take: 10,
          orderBy: { dateCreation: "desc" },
          select: {
            id: true,
            numero: true,
            objet: true,
            statut: true,
            dateDepot: true,
            priorite: true,
          },
        },
        _count: {
          select: {
            utilisateurs: true,
            dossiers: true,
          },
        },
      },
    });

    if (!coordination) {
      return NextResponse.json(
        { success: false, error: "Coordination non trouvée" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: coordination });
  } catch (error: unknown) {
    console.error("Erreur API GET coordination:", error);
    return NextResponse.json(
      { success: false, error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}

// PUT - Modifier une coordination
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

    const currentUser = await AuthService.verifyToken(token);

    if (!currentUser || currentUser.role !== "SUPER_ADMIN") {
      await prisma.journalAudit.create({
        data: {
          action: "TENTATIVE_MODIFICATION_COORDINATION_NON_AUTORISEE",
          entite: "Coordination",
          entiteId: id, // ← UTILISER id directement
          utilisateurId: currentUser?.id || "unknown",
          adresseIP: request.headers.get("x-forwarded-for") || "unknown",
          agentUtilisateur: request.headers.get("user-agent"),
          reussi: false,
          messageErreur:
            "Tentative de modification coordination sans permissions Super Admin",
        },
      });

      return NextResponse.json(
        { success: false, error: "Accès non autorisé" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const {
      nom,
      description,
      responsable,
      email,
      telephone,
      couleur,
      ordreAffichage,
    } = body;

    // Vérifier si la coordination existe
    const coordinationExistante = await prisma.coordination.findUnique({
      where: { id }, // ← UTILISER id directement
    });

    if (!coordinationExistante) {
      return NextResponse.json(
        { success: false, error: "Coordination non trouvée" },
        { status: 404 }
      );
    }

    // Vérifier si le nom est déjà utilisé par une autre coordination
    if (nom && nom !== coordinationExistante.nom) {
      const nomExiste = await prisma.coordination.findFirst({
        where: {
          nom: nom.trim(),
          id: { not: id }, // ← UTILISER id directement
        },
      });

      if (nomExiste) {
        return NextResponse.json(
          { success: false, error: "Une coordination avec ce nom existe déjà" },
          { status: 409 }
        );
      }
    }

    // Mise à jour de la coordination
    const coordinationModifiee = await prisma.coordination.update({
      where: { id }, // ← UTILISER id directement
      data: {
        nom: nom?.trim(),
        description: description?.trim(),
        responsable: responsable?.trim(),
        email: email?.trim(),
        telephone: telephone?.trim(),
        couleur,
        ordreAffichage,
      },
      select: {
        id: true,
        nom: true,
        description: true,
        responsable: true,
        email: true,
        telephone: true,
        couleur: true,
        ordreAffichage: true,
        dateMiseAJour: true,
      },
    });

    // Journalisation
    await prisma.journalAudit.create({
      data: {
        action: "MODIFICATION_COORDINATION",
        entite: "Coordination",
        entiteId: id, // ← UTILISER id directement
        utilisateurId: currentUser.id,
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent"),
        reussi: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: coordinationModifiee,
      message: "Coordination modifiée avec succès",
    });
  } catch (error: unknown) {
    console.error("Erreur API PUT coordination:", error);

    const { id } = await params; // ← AJOUTER pour l'erreur
    
    await prisma.journalAudit.create({
      data: {
        action: "ERREUR_MODIFICATION_COORDINATION",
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

// DELETE - Supprimer une coordination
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

    const currentUser = await AuthService.verifyToken(token);

    if (!currentUser || currentUser.role !== "SUPER_ADMIN") {
      await prisma.journalAudit.create({
        data: {
          action: "TENTATIVE_SUPPRESSION_COORDINATION_NON_AUTORISEE",
          entite: "Coordination",
          entiteId: id, // ← UTILISER id directement
          utilisateurId: currentUser?.id || "unknown",
          adresseIP: request.headers.get("x-forwarded-for") || "unknown",
          agentUtilisateur: request.headers.get("user-agent"),
          reussi: false,
          messageErreur:
            "Tentative de suppression coordination sans permissions Super Admin",
        },
      });

      return NextResponse.json(
        { success: false, error: "Accès non autorisé" },
        { status: 403 }
      );
    }

    // Vérifier si la coordination existe
    const coordination = await prisma.coordination.findUnique({
      where: { id }, // ← UTILISER id directement
      include: {
        _count: {
          select: {
            utilisateurs: true,
            dossiers: true,
          },
        },
      },
    });

    if (!coordination) {
      return NextResponse.json(
        { success: false, error: "Coordination non trouvée" },
        { status: 404 }
      );
    }

    // Vérifier s'il y a des utilisateurs ou dossiers associés
    if (coordination._count.utilisateurs > 0) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Impossible de supprimer une coordination avec des utilisateurs assignés",
        },
        { status: 409 }
      );
    }

    if (coordination._count.dossiers > 0) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Impossible de supprimer une coordination avec des dossiers associés",
        },
        { status: 409 }
      );
    }

    // Suppression de la coordination
    await prisma.coordination.delete({
      where: { id }, // ← UTILISER id directement
    });

    // Journalisation
    await prisma.journalAudit.create({
      data: {
        action: "SUPPRESSION_COORDINATION",
        entite: "Coordination",
        entiteId: id, // ← UTILISER id directement
        utilisateurId: currentUser.id,
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent"),
        reussi: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Coordination supprimée avec succès",
    });
  } catch (error: unknown) {
    console.error("Erreur API DELETE coordination:", error);

    const { id } = await params; // ← AJOUTER pour l'erreur
    
    await prisma.journalAudit.create({
      data: {
        action: "ERREUR_SUPPRESSION_COORDINATION",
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