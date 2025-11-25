// src/app/api/dossiers/mes-dossiers/route.ts
import { NextRequest, NextResponse } from "next/server";
import { authorizeApiRequest } from "@/middleware/authorization";
import { prisma } from "@/lib/db";
import { StatutDossier } from "@prisma/client";

export async function GET(request: NextRequest) {
  try {
   
    const authResponse = await authorizeApiRequest(request);
    if (authResponse) return authResponse;

 
    const userId = request.headers.get("X-User-ID");
    const userRole = request.headers.get("X-User-Role");
    const userCoordinationId = request.headers.get("X-User-Coordination");

    if (!userId || !userRole) {
      return NextResponse.json(
        { success: false, error: "Contexte utilisateur manquant" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const statut = searchParams.get("statut");
    const limit = parseInt(searchParams.get("limit") || "50");
    const page = parseInt(searchParams.get("page") || "1");
    const skip = (page - 1) * limit;

    const where: {
      OR: Array<{ assigneAId: string } | { traiteParId: string }>;
      coordinationId?: string;
      statut?: StatutDossier;
      estEnRetard?: boolean;
    } = {
      OR: [{ assigneAId: userId }, { traiteParId: userId }],
    };
    // RESTRICTION "PROPRE DONNÉES" - Seulement les dossiers assignés à l'utilisateur
    where.OR = [{ assigneAId: userId }, { traiteParId: userId }];

    // RESTRICTION "COORDINATION" si applicable
    if (userCoordinationId) {
      where.coordinationId = userCoordinationId;
    }

    // FILTRE PAR STATUT
    if (statut && statut !== "tous" && statut !== "EN_RETARD") {
      if (Object.values(StatutDossier).includes(statut as StatutDossier)) {
        where.statut = statut as StatutDossier;
      }
    }

    // FILTRE "EN RETARD"
    if (statut === "EN_RETARD") {
      where.estEnRetard = true;
    }

 
    const [dossiers, total] = await Promise.all([
      prisma.dossier.findMany({
        where,
        include: {
          coordination: {
            select: {
              id: true,
              nom: true,
              couleur: true,
            },
          },
          assigneA: {
            select: {
              id: true,
              nom: true,
              prenom: true,
              email: true,
            },
          },
          documents: {
            select: {
              id: true,
              type: true,
              titre: true,
              dateCreation: true,
            },
            orderBy: { dateCreation: "desc" },
            take: 3,
          },
          _count: {
            select: {
              documents: true,
              actionsTraitement: true,
            },
          },
        },
        orderBy: { dateAttribution: "desc" },
        skip,
        take: limit,
      }),
      prisma.dossier.count({ where }),
    ]);


    const stats = await prisma.dossier.aggregate({
      where: {
        OR: [{ assigneAId: userId }, { traiteParId: userId }],
        ...(userCoordinationId ? { coordinationId: userCoordinationId } : {}),
      },
      _count: {
        _all: true,
      },
      _sum: {
        nombreRelances: true,
      },
    });

    const statsParStatut = await prisma.dossier.groupBy({
      by: ["statut"],
      where: {
        OR: [{ assigneAId: userId }, { traiteParId: userId }],
        ...(userCoordinationId ? { coordinationId: userCoordinationId } : {}),
      },
      _count: {
        _all: true,
      },
    });

    const dossiersEnRetard = await prisma.dossier.count({
      where: {
        OR: [{ assigneAId: userId }, { traiteParId: userId }],
        ...(userCoordinationId ? { coordinationId: userCoordinationId } : {}),
        estEnRetard: true,
      },
    });

    const statsFormatees = {
      total: stats._count._all || 0,
      enRetard: dossiersEnRetard,
      totalRelances: stats._sum.nombreRelances || 0,
      parStatut: statsParStatut.reduce((acc, item) => {
        acc[item.statut] = item._count._all;
        return acc;
      }, {} as Record<string, number>),
    };

    return NextResponse.json({
      success: true,
      data: {
        dossiers,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
        stats: statsFormatees,
      },
    });
  } catch (error) {
    console.error("Erreur récupération des dossiers personnels:", error);

    // Journal d'erreur
    try {
      await prisma.journalAudit.create({
        data: {
          action: "ERREUR_MES_DOSSIERS",
          entite: "Dossier",
          utilisateurId: "unknown",
          adresseIP: request.headers.get("x-forwarded-for") || "unknown",
          agentUtilisateur: request.headers.get("user-agent"),
          reussi: false,
          messageErreur:
            error instanceof Error ? error.message : "Erreur inconnue",
        },
      });
    } catch (auditError) {
      console.error("Erreur journalisation:", auditError);
    }

    return NextResponse.json(
      { success: false, error: "Erreur lors de la récupération des dossiers" },
      { status: 500 }
    );
  }
}
