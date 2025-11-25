// src/app/api/dossiers/recent/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");

    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json(
        { success: false, error: "Authentification requise" },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    const user = await AuthService.verifyToken(token);

    if (!user) {
      return NextResponse.json(
        { success: false, error: "Token invalide ou expiré" },
        { status: 401 }
      );
    }

    if (!user.estActif) {
      return NextResponse.json(
        { success: false, error: "Compte désactivé" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const limit = Math.min(parseInt(searchParams.get("limit") || "10"), 50);

    const dossiers = await prisma.dossier.findMany({
      take: limit,
      orderBy: { dateCreation: "desc" },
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
      },
    });

    // 🔧 Formater la réponse pour correspondre exactement au type attendu
    const dossiersFormates = dossiers.map((dossier) => ({
      id: dossier.id,
      numero: dossier.numero,
      objet: dossier.objet,
      statut: dossier.statut,
      coordination: {
        nom: dossier.coordination.nom,
        couleur: dossier.coordination.couleur || "#6B7280",
      },
      assigneA: dossier.assigneA
        ? {
            nom: dossier.assigneA.nom,
            prenom: dossier.assigneA.prenom,
          }
        : undefined,
      dateAttribution: dossier.dateAttribution?.toISOString(),
    }));

    return NextResponse.json({
      success: true,
      dossiers: dossiersFormates,
    });
  } catch (error) {
    console.error("Erreur API dossiers récents:", error);
    return NextResponse.json(
      { success: false, error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}
