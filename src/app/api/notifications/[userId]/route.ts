// src/app/api/notifications/[userId]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const resolvedParams = await params;
    const user = await AuthService.getCurrentUserFromRequest(request);

    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    console.log(`🔔 Notifications - User ${user.id} accède aux notifications`);
    console.log(`🔔 Paramètre URL userId: ${resolvedParams.userId}`);
    console.log(`🔔 User authentifié ID: ${user.id}`);

    const notifications = await prisma.notification.findMany({
      where: { utilisateurId: user.id },
      include: {
        dossier: {
          select: {
            id: true,
            numero: true,
            objet: true,
            statut: true,
          },
        },
        courrier: {
          select: {
            id: true,
            numero: true,
            objet: true,
            statut: true,
          },
        },
        evenement: {
          select: {
            id: true,
            titre: true,
            dateDebut: true,
            typeEvenement: true,
          },
        },
      },
      orderBy: { dateCreation: "desc" },
      take: 50,
    });

    const countNonLues = await prisma.notification.count({
      where: {
        utilisateurId: user.id,
        estLue: false,
      },
    });

    console.log(
      `✅ ${notifications.length} notifications récupérées pour ${user.id}`
    );
    console.log(`✅ ${countNonLues} notifications non lues`);

    return NextResponse.json({
      success: true,
      data: {
        notifications,
        countNonLues,
        total: notifications.length,
      },
    });
  } catch (error) {
    console.error("❌ Erreur API notifications:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Erreur serveur",
      },
      { status: 500 }
    );
  }
}

// Ajouter les autres méthodes HTTP si nécessaires
export async function POST() {
  return NextResponse.json({ error: "Méthode non autorisée" }, { status: 405 });
}

export async function PUT() {
  return NextResponse.json({ error: "Méthode non autorisée" }, { status: 405 });
}

export async function DELETE() {
  return NextResponse.json({ error: "Méthode non autorisée" }, { status: 405 });
}

export async function PATCH() {
  return NextResponse.json({ error: "Méthode non autorisée" }, { status: 405 });
}
