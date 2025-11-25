
import { NextRequest, NextResponse } from "next/server";
import { AuthServerService } from "@/lib/auth-server";
import { prisma } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const session = await AuthServerService.getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const debut = searchParams.get("debut");
    const fin = searchParams.get("fin");
    const coordinationId = searchParams.get("coordinationId");

  
    const whereClause: {
      estAnnule: boolean;
      dateDebut?: { gte: Date; lte: Date };
      coordinationId?: string;
      OR: Array<{ createurId: string } | { participantsIds: { has: string } }>;
    } = {
      estAnnule: false,
      OR: [
        { createurId: session.id },
        { participantsIds: { has: session.id } },
      ],
    };

    if (debut && fin) {
      whereClause.dateDebut = {
        gte: new Date(debut),
        lte: new Date(fin),
      };
    }

    if (coordinationId) {
      whereClause.coordinationId = coordinationId;
    }

    // CORRECTION : Vérifier que le modèle Evenement existe
    const evenements = await prisma.evenement.findMany({
      where: whereClause,
      include: {
        createur: {
          select: { id: true, nom: true, prenom: true, role: true },
        },
        coordination: {
          select: { id: true, nom: true },
        },
      },
      orderBy: { dateDebut: "asc" },
    });

    return NextResponse.json(evenements);
  } catch (error) {
    console.error("Erreur récupération événements:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await AuthServerService.getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const body = await request.json();

    const evenement = await prisma.evenement.create({
      data: {
        ...body,
        createurId: session.id,
        participantsIds: body.participantsIds || [session.id],
      },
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
    console.error("Erreur création événement:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
