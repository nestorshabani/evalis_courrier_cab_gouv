// src/app/api/rapports/performance/route.ts
import { NextRequest, NextResponse } from "next/server";
import { AuthServerService } from "@/lib/auth-server";
import { prisma } from "@/lib/db";
import { PeriodeRapport } from "@prisma/client";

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

    // Vérifier les permissions - seulement Directeur Cabinet et Super Admin
    if (user.role !== "DIRECTEUR_CABINET" && user.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        {
          success: false,
          error: "Accès non autorisé",
        },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const periode = searchParams.get("periode");
    const limit = parseInt(searchParams.get("limit") || "50");
    const page = parseInt(searchParams.get("page") || "1");

    // CORRECTION : Construire les filtres avec typage strict
    const where: {
      periode?: PeriodeRapport;
    } = {};

    // CORRECTION : Gérer le cas "TOUTES" correctement
    if (
      periode &&
      periode !== "TOUTES" &&
      Object.values(PeriodeRapport).includes(periode as PeriodeRapport)
    ) {
      where.periode = periode as PeriodeRapport;
    }

    // Récupérer les rapports avec pagination
    const rapports = await prisma.rapportPerformance.findMany({
      where,
      orderBy: {
        dateGeneration: "desc",
      },
      skip: (page - 1) * limit,
      take: limit,
    });

    // Compter le total pour la pagination
    const total = await prisma.rapportPerformance.count({ where });

    // Formater la réponse
    const rapportsFormates = rapports.map((rapport) => ({
      id: rapport.id,
      periode: rapport.periode,
      dateDebut: rapport.dateDebut.toISOString(),
      dateFin: rapport.dateFin.toISOString(),
      titre: rapport.titre,
      totalDossiersEntrants: rapport.totalDossiersEntrants,
      totalDossiersTraites: rapport.totalDossiersTraites,
      tauxTraitement: rapport.tauxTraitement,
      delaiMoyenTraitement: rapport.delaiMoyenTraitement,
      tauxRespectDelais: rapport.tauxRespectDelais,
      totalDossiersEnRetard: rapport.totalDossiersEnRetard,
      dateGeneration: rapport.dateGeneration.toISOString(),
    }));

    return NextResponse.json({
      success: true,
      data: {
        rapports: rapportsFormates,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error("Erreur récupération rapports performance:", error);

    // Journalisation de l'erreur
    await prisma.journalAudit.create({
      data: {
        action: "ERREUR_RECUPERATION_RAPPORTS_PERFORMANCE",
        entite: "RapportPerformance",
        utilisateurId: "system",
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent"),
        reussi: false,
        messageErreur:
          error instanceof Error ? error.message : "Erreur inconnue",
      },
    });

    return NextResponse.json(
      {
        success: false,
        error: "Erreur lors de la récupération des rapports",
      },
      { status: 500 }
    );
  }
}
