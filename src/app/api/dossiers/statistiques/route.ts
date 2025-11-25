// src/app/api/dossiers/statistiques/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";
import { Prisma } from "@prisma/client";

export async function GET(request: NextRequest) {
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

    const { searchParams } = new URL(request.url);
    const coordinationId = searchParams.get("coordinationId");
    const dateDebut = searchParams.get("dateDebut");
    const dateFin = searchParams.get("dateFin");

    // Filtres de base
    const where: Prisma.DossierWhereInput = {};

    if (coordinationId) {
      where.coordinationId = coordinationId;
    }

    if (dateDebut || dateFin) {
      where.dateCreation = {};
      if (dateDebut) {
        where.dateCreation.gte = new Date(dateDebut);
      }
      if (dateFin) {
        where.dateCreation.lte = new Date(dateFin);
      }
    }

    // Statistiques globales
    const [
      totalDossiers,
      dossiersEnAttente,
      dossiersEnTraitement,
      dossiersEnValidation,
      dossiersClotures,
      dossiersEnRetard,
      statsParStatut,
      statsParCoordination,
      statsParPriorite,
    ] = await Promise.all([
      // Totaux
      prisma.dossier.count({ where }),
      prisma.dossier.count({
        where: { ...where, statut: "ATTENTE_ATTRIBUTION" },
      }),
      prisma.dossier.count({ where: { ...where, statut: "EN_TRAITEMENT" } }),
      prisma.dossier.count({ where: { ...where, statut: "EN_VALIDATION" } }),
      prisma.dossier.count({ where: { ...where, statut: "CLOTURE" } }),
      prisma.dossier.count({ where: { ...where, estEnRetard: true } }),

      // Stats par statut
      prisma.dossier.groupBy({
        by: ["statut"],
        where,
        _count: { _all: true },
      }),

      // Stats par coordination
      prisma.dossier.groupBy({
        by: ["coordinationId"],
        where,
        _count: { _all: true },
        _avg: { delaiTraitementMax: true },
      }),

      // Stats par priorité
      prisma.dossier.groupBy({
        by: ["priorite"],
        where,
        _count: { _all: true },
      }),
    ]);

    // Récupérer les noms des coordinations
    const coordinations = await prisma.coordination.findMany({
      where: coordinationId ? { id: coordinationId } : undefined,
      select: { id: true, nom: true, couleur: true },
    });

    const statsCoordinationAvecNoms = await Promise.all(
      statsParCoordination.map(async (stat) => {
        const coordination = coordinations.find(
          (c) => c.id === stat.coordinationId
        );
        return {
          coordinationId: stat.coordinationId,
          coordinationNom: coordination?.nom || "Inconnue",
          coordinationCouleur: coordination?.couleur,
          totalDossiers: stat._count._all,
          delaiMoyenAttendu: stat._avg.delaiTraitementMax,
        };
      })
    );

    // Calcul des performances
    const tauxTraitement =
      totalDossiers > 0
        ? Math.round((dossiersClotures / totalDossiers) * 100)
        : 0;

    const tauxRetard =
      totalDossiers > 0
        ? Math.round((dossiersEnRetard / totalDossiers) * 100)
        : 0;

    return NextResponse.json({
      success: true,
      data: {
        globaux: {
          totalDossiers,
          dossiersEnAttente,
          dossiersEnTraitement,
          dossiersEnValidation,
          dossiersClotures,
          dossiersEnRetard,
          tauxTraitement,
          tauxRetard,
        },
        parStatut: statsParStatut,
        parCoordination: statsCoordinationAvecNoms,
        parPriorite: statsParPriorite,
        periode: {
          dateDebut: dateDebut || null,
          dateFin: dateFin || null,
        },
      },
    });
  } catch (error: unknown) {
    console.error("Erreur API statistiques dossiers:", error);
    return NextResponse.json(
      { success: false, error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}
