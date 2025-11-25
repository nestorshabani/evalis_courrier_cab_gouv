//src/app/api/actions-traitement/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const user = await AuthService.getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const body = await request.json();
    const {
      typeAction,
      description,
      courrierId,
      dossierId,
      dateDebut,
      dateFin,
      dureeTraitement,
      details,
      difficultesRencontrees,
      efficaciteScore,
    } = body;

    if (!typeAction) {
      return NextResponse.json(
        { error: "Le type d'action est requis" },
        { status: 400 }
      );
    }

    if (!courrierId && !dossierId) {
      return NextResponse.json(
        { error: "courrierId ou dossierId est requis" },
        { status: 400 }
      );
    }

    const action = await prisma.actionTraitement.create({
      data: {
        typeAction,
        description,
        courrierId: courrierId || null,
        dossierId: dossierId || null,
        utilisateurId: user.id,
        dateDebut: dateDebut ? new Date(dateDebut) : null,
        dateFin: dateFin ? new Date(dateFin) : null,
        dureeTraitement,
        details,
        difficultesRencontrees,
        efficaciteScore,
      },
      include: {
        utilisateur: {
          select: { nom: true, prenom: true, role: true },
        },
        courrier: {
          select: { numero: true, objet: true },
        },
        dossier: {
          select: { numero: true, objet: true },
        },
      },
    });

    // Journalisation de l'action
    await prisma.journalAudit.create({
      data: {
        action: "CREATION_ACTION_TRAITEMENT",
        entite: "ActionTraitement",
        entiteId: action.id,
        utilisateurId: user.id,
        reussi: true,
      },
    });

    return NextResponse.json(action, { status: 201 });
  } catch (error) {
    console.error("Erreur création action traitement:", error);
    return NextResponse.json(
      { error: "Erreur lors de la création de l'action" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const user = await AuthService.getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const courrierId = searchParams.get("courrierId");
    const dossierId = searchParams.get("dossierId");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");

    const skip = (page - 1) * limit;

    const where = {
      ...(courrierId && { courrierId }),
      ...(dossierId && { dossierId }),
    };
    if (courrierId) where.courrierId = courrierId;
    if (dossierId) where.dossierId = dossierId;

    const [actions, total] = await Promise.all([
      prisma.actionTraitement.findMany({
        where,
        include: {
          utilisateur: {
            select: { nom: true, prenom: true, role: true },
          },
          courrier: {
            select: { numero: true, objet: true },
          },
          dossier: {
            select: { numero: true, objet: true },
          },
        },
        orderBy: { dateCreation: "desc" },
        skip,
        take: limit,
      }),
      prisma.actionTraitement.count({ where }),
    ]);

    return NextResponse.json({
      actions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Erreur récupération actions traitement:", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération des actions" },
      { status: 500 }
    );
  }
}
