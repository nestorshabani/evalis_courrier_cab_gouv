import { NextRequest, NextResponse } from "next/server";
import { AuthServerService } from "@/lib/auth-server";
import { prisma } from "@/lib/db";

// SUPPRIMER l'interface RouteParams

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> } // ← CORRECTION ICI
) {
  try {
    const { id } = await params; // ← AJOUTER await
    
    const session = await AuthServerService.getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const evenement = await prisma.evenement.findUnique({
      where: { id }, // ← UTILISER id directement
      include: {
        createur: {
          select: { id: true, nom: true, prenom: true, role: true },
        },
        coordination: {
          select: { id: true, nom: true },
        },
      },
    });

    if (!evenement) {
      return NextResponse.json(
        { error: "Événement non trouvé" },
        { status: 404 }
      );
    }

    // Vérifier que l'utilisateur a accès à l'événement
    const aAcces =
      evenement.createurId === session.id ||
      evenement.participantsIds.includes(session.id);

    if (!aAcces) {
      return NextResponse.json(
        { error: "Accès non autorisé" },
        { status: 403 }
      );
    }

    return NextResponse.json(evenement);
  } catch (error) {
    console.error("Erreur récupération événement:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> } // ← CORRECTION ICI
) {
  try {
    const { id } = await params; // ← AJOUTER await
    
    const session = await AuthServerService.getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const body = await request.json();

    // Vérifier que l'utilisateur est le créateur
    const evenementExistant = await prisma.evenement.findUnique({
      where: { id }, // ← UTILISER id directement
    });

    if (!evenementExistant) {
      return NextResponse.json(
        { error: "Événement non trouvé" },
        { status: 404 }
      );
    }

    if (evenementExistant.createurId !== session.id) {
      return NextResponse.json(
        { error: "Seul le créateur peut modifier l'événement" },
        { status: 403 }
      );
    }

    const evenement = await prisma.evenement.update({
      where: { id }, // ← UTILISER id directement
      data: body,
      include: {
        createur: {
          select: { id: true, nom: true, prenom: true, role: true },
        },
        coordination: {
          select: { id: true, nom: true },
        },
      },
    });

    return NextResponse.json(evenement);
  } catch (error) {
    console.error("Erreur modification événement:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> } // ← CORRECTION ICI
) {
  try {
    const { id } = await params; // ← AJOUTER await
    
    const session = await AuthServerService.getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    // Vérifier que l'utilisateur est le créateur
    const evenement = await prisma.evenement.findUnique({
      where: { id }, // ← UTILISER id directement
    });

    if (!evenement) {
      return NextResponse.json(
        { error: "Événement non trouvé" },
        { status: 404 }
      );
    }

    if (evenement.createurId !== session.id) {
      return NextResponse.json(
        { error: "Seul le créateur peut supprimer l'événement" },
        { status: 403 }
      );
    }

    await prisma.evenement.delete({
      where: { id }, // ← UTILISER id directement
    });

    return NextResponse.json({ message: "Événement supprimé" });
  } catch (error) {
    console.error("Erreur suppression événement:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}