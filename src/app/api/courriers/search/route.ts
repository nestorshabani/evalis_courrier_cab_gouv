// src/app/api/courriers/search/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";
import { TypeCourrier } from "@prisma/client";

// Interface typée pour les conditions de recherche avancée
interface CourrierSearchWhere {
  OR: Array<{
    numero?: { contains: string; mode: "insensitive" };
    objet?: { contains: string; mode: "insensitive" };
    nomExpediteur?: { contains: string; mode: "insensitive" };
    description?: { contains: string; mode: "insensitive" };
    motsCles?: { has: string };
  }>;
  type?: TypeCourrier;
}

export async function GET(request: NextRequest) {
  try {
    const user = await AuthService.getCurrentUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: "Non autorisé",
        },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q");
    const type = searchParams.get("type");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");

    if (!query) {
      return NextResponse.json(
        {
          success: false,
          error: "Paramètre de recherche manquant",
        },
        { status: 400 }
      );
    }

    const skip = (page - 1) * limit;

    // Construction des conditions de recherche typées
    const where: CourrierSearchWhere = {
      OR: [
        { numero: { contains: query, mode: "insensitive" } },
        { objet: { contains: query, mode: "insensitive" } },
        { nomExpediteur: { contains: query, mode: "insensitive" } },
        { description: { contains: query, mode: "insensitive" } },
        { motsCles: { has: query } },
      ],
    };

    // Filtre optionnel par type de courrier
    if (type && Object.values(TypeCourrier).includes(type as TypeCourrier)) {
      where.type = type as TypeCourrier;
    }

    // Requête parallèle pour performances
    const [courriers, total] = await Promise.all([
      prisma.courrier.findMany({
        where,
        include: {
          coordinationProposee: {
            select: {
              id: true,
              nom: true,
              couleur: true,
            },
          },
          enregistrePar: {
            select: {
              id: true,
              nom: true,
              prenom: true,
            },
          },
          documents: {
            select: {
              id: true,
              nomFichier: true,
              typeDocument: true,
              taille: true,
            },
          },
          // INCLURE la nouvelle relation pour cohérence
          dossierCree: {
            select: {
              id: true,
              numero: true,
              statut: true,
            },
          },
          _count: {
            select: {
              documents: true,
            },
          },
        },
        orderBy: { dateReception: "desc" },
        skip,
        take: limit,
      }),
      prisma.courrier.count({ where }),
    ]);

    // STRUCTURE STANDARDISÉE identique à /api/courriers/reception
    return NextResponse.json({
      success: true,
      data: {
        courriers,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error("Erreur recherche courriers:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Erreur interne du serveur",
      },
      { status: 500 }
    );
  }
}
