// src/app/api/dossiers/search/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";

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
    const query = searchParams.get("q") || "";
    const limit = parseInt(searchParams.get("limit") || "10");

    if (!query) {
      return NextResponse.json(
        { success: false, error: "Terme de recherche manquant" },
        { status: 400 }
      );
    }

    const dossiers = await prisma.dossier.findMany({
      where: {
        OR: [
          { numero: { contains: query, mode: "insensitive" } },
          { objet: { contains: query, mode: "insensitive" } },
          { nomExpediteur: { contains: query, mode: "insensitive" } },
          { description: { contains: query, mode: "insensitive" } },
          { motsCles: { has: query } },
        ],
      },
      include: {
        coordination: {
          select: { nom: true, couleur: true },
        },
        assigneA: {
          select: { id: true, nom: true, prenom: true },
        },
      },
      orderBy: { dateCreation: "desc" },
      take: limit,
    });

    return NextResponse.json({
      success: true,
      data: {
        dossiers,
        total: dossiers.length,
        query,
      },
    });
  } catch (error: unknown) {
    console.error("Erreur API recherche dossiers:", error);
    return NextResponse.json(
      { success: false, error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}
