// src/app/api/rapports/route.ts
import { NextRequest, NextResponse } from "next/server";
import { AuthService } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { PeriodeRapport } from "@prisma/client";

/**
 * GET /api/rapports
 * Récupère la liste des rapports existants
 */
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
    const periode = searchParams.get("periode") as PeriodeRapport;

    const skip = (page - 1) * limit;

    const where = periode ? { periode } : {};

    const [rapports, total] = await Promise.all([
      prisma.rapportPerformance.findMany({
        where,
        orderBy: { dateGeneration: "desc" },
        skip,
        take: limit,
        select: {
          id: true,
          titre: true,
          periode: true,
          dateDebut: true,
          dateFin: true,
          totalDossiersEntrants: true,
          totalDossiersTraites: true,
          tauxTraitement: true,
          delaiMoyenTraitement: true,
          dateGeneration: true,
          estAutomatique: true,
          generePar: true,
        },
      }),
      prisma.rapportPerformance.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        rapports,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error("Erreur récupération rapports:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Erreur lors de la récupération des rapports",
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/rapports
 * Crée un nouveau rapport (alternative à /api/rapports/generer)
 */
export async function POST(request: NextRequest) {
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

    const body = await request.json();
    const { periode, dateDebut, dateFin, titre } = body;

    // Validation des paramètres
    if (!periode || !dateDebut || !dateFin) {
      return NextResponse.json(
        {
          success: false,
          error: "Période, dateDebut et dateFin sont requis",
        },
        { status: 400 }
      );
    }

    // Redirige vers l'endpoint de génération
    const response = await fetch(
      `${process.env.NEXTAUTH_URL}/api/rapports/generer`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: request.headers.get("authorization") || "",
        },
        body: JSON.stringify({ periode, dateDebut, dateFin, titre }),
      }
    );

    const data = await response.json();

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error("Erreur création rapport:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Erreur lors de la création du rapport",
      },
      { status: 500 }
    );
  }
}
