// src/app/api/rapports/coordination/route.ts
import { NextRequest, NextResponse } from "next/server";
import { AuthServerService } from "@/lib/auth-server";
import { prisma } from "@/lib/db";
import { CalculateurStats } from "@/lib/rapports/calculateur-stats";

export async function GET(request: NextRequest) {
  try {
    const user = await AuthServerService.getCurrentUser();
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
    const coordinationId = searchParams.get("coordinationId");
    const dateDebut = searchParams.get("dateDebut");
    const dateFin = searchParams.get("dateFin");

    // Validation des dates
    const debut = dateDebut
      ? new Date(dateDebut)
      : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const fin = dateFin ? new Date(dateFin) : new Date();

    if (isNaN(debut.getTime()) || isNaN(fin.getTime())) {
      return NextResponse.json(
        {
          success: false,
          error: "Format de dates invalide",
        },
        { status: 400 }
      );
    }

    // Si une coordination spécifique est demandée
    if (coordinationId) {
      const coordination = await prisma.coordination.findUnique({
        where: { id: coordinationId },
        include: {
          dossiers: {
            where: {
              dateCreation: {
                gte: debut,
                lte: fin,
              },
            },
            include: {
              assigneA: {
                select: {
                  id: true,
                  nom: true,
                  prenom: true,
                  role: true,
                },
              },
              documents: {
                where: {
                  type: "NOTE_TECHNIQUE",
                },
              },
            },
            orderBy: {
              dateCreation: "desc",
            },
          },
          utilisateurs: {
            where: {
              estActif: true,
            },
            select: {
              id: true,
              nom: true,
              prenom: true,
              role: true,
              derniereConnexion: true,
            },
          },
        },
      });

      if (!coordination) {
        return NextResponse.json(
          {
            success: false,
            error: "Coordination non trouvée",
          },
          { status: 404 }
        );
      }

      // Calcul des statistiques spécifiques à cette coordination
      const statsCoordination =
        await CalculateurStats.calculerStatsCoordination({
          dateDebut: debut,
          dateFin: fin,
        });

      const statsCetteCoordination = statsCoordination.find(
        (stat) => stat.coordinationId === coordinationId
      );

      // Statistiques détaillées par type de recommandation
      const statsRecommandations = await prisma.dossier.groupBy({
        by: ["recommandation"],
        where: {
          coordinationId,
          dateCreation: {
            gte: debut,
            lte: fin,
          },
          recommandation: {
            not: null,
          },
        },
        _count: {
          _all: true,
        },
      });

      // Performance des utilisateurs de cette coordination
      const statsUtilisateurs = await prisma.utilisateur.findMany({
        where: {
          coordinationId,
          estActif: true,
        },
        include: {
          dossiersTraites: {
            where: {
              dateCloture: {
                gte: debut,
                lte: fin,
              },
            },
          },
          _count: {
            select: {
              dossiersAssignes: {
                where: {
                  dateCreation: {
                    gte: debut,
                    lte: fin,
                  },
                },
              },
            },
          },
        },
      });

      const performanceUtilisateurs = statsUtilisateurs.map((utilisateur) => ({
        id: utilisateur.id,
        nom: `${utilisateur.prenom} ${utilisateur.nom}`.trim(),
        role: utilisateur.role,
        dossiersTraites: utilisateur.dossiersTraites.length,
        dossiersAssignes: utilisateur._count.dossiersAssignes,
        derniereConnexion: utilisateur.derniereConnexion,
        performance:
          utilisateur.dossiersTraites.length > 0
            ? Math.min(
                100,
                (utilisateur.dossiersTraites.length /
                  utilisateur._count.dossiersAssignes) *
                  100
              )
            : 0,
      }));

      return NextResponse.json({
        success: true,
        data: {
          coordination: {
            id: coordination.id,
            nom: coordination.nom,
            description: coordination.description,
            responsable: coordination.responsableId,
          },
          periode: {
            dateDebut: debut,
            dateFin: fin,
          },
          statistiques: statsCetteCoordination || {
            coordinationId: coordination.id,
            coordinationNom: coordination.nom,
            totalDossiers: coordination.dossiers.length,
            dossiersTraites: 0,
            dossiersEnRetard: 0,
            delaiMoyen: 0,
            performance: 0,
          },
          recommandations: statsRecommandations,
          utilisateurs: performanceUtilisateurs,
          dossiersRecents: coordination.dossiers.slice(0, 10),
        },
      });
    }

    const statsToutesCoordinations =
      await CalculateurStats.calculerStatsCoordination({
        dateDebut: debut,
        dateFin: fin,
      });

    return NextResponse.json({
      success: true,
      data: {
        periode: {
          dateDebut: debut,
          dateFin: fin,
        },
        coordinations: statsToutesCoordinations,
      },
    });
  } catch (error) {
    console.error("Erreur rapports coordination:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Erreur lors de la génération du rapport coordination",
      },
      { status: 500 }
    );
  }
}
