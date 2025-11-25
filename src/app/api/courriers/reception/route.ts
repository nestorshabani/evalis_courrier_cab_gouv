// src/app/api/courriers/reception/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";
import { TypeCourrier, StatutCourrier } from "@prisma/client";

// Interface typée pour les conditions de recherche des courriers entrants
interface CourrierReceptionWhere {
  type: TypeCourrier;
  statut?: StatutCourrier;
  coordinationId?: string;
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
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const statut = searchParams.get("statut");
    const coordinationId = searchParams.get("coordinationId");

    const skip = (page - 1) * limit;

    // Construction des conditions de recherche typées
    const where: CourrierReceptionWhere = {
      type: TypeCourrier.ENTRANT,
    };

    // Application des filtres optionnels avec validation des enums
    if (
      statut &&
      Object.values(StatutCourrier).includes(statut as StatutCourrier)
    ) {
      where.statut = statut as StatutCourrier;
    }

    if (coordinationId) {
      where.coordinationId = coordinationId;
    }

    // Requête parallèle pour optimiser les performances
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

    // STRUCTURE STANDARDISÉE identique à /api/courriers/search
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
    console.error("Erreur API courriers réception:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Erreur interne du serveur",
      },
      { status: 500 }
    );
  }
}
