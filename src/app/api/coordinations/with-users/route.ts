// src/app/api/coordinations/with-users/route.ts

import { NextRequest, NextResponse } from "next/server";
import { AuthServerService } from "@/lib/auth-server";
import { prisma } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const user = await AuthServerService.requireApiAuth(request);

    // Vérifier les permissions
    if (user.role !== "DIRECTEUR_CABINET" && user.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        {
          success: false,
          error: "Accès non autorisé",
        },
        { status: 403 }
      );
    }

    const coordinations = await prisma.coordination.findMany({
      where: {
        utilisateurs: {
          some: {
            estActif: true,
          },
        },
      },
      select: {
        id: true,
        nom: true,
        description: true,
        couleur: true,
        ordreAffichage: true,
        utilisateurs: {
          where: {
            estActif: true,
            role: {
              in: ["CONSEILLER", "CHARGE_ETUDES"],
            },
          },
          select: {
            id: true,
            nom: true,
            prenom: true,
            email: true,
            role: true,
            telephone: true,
          },
          orderBy: [{ role: "desc" }, { nom: "asc" }],
        },
      },
      orderBy: {
        ordreAffichage: "asc",
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        coordinations: coordinations,
      },
    });
  } catch (error: unknown) {
    console.error("Erreur API coordinations avec utilisateurs:", error);

    // Vérification type-safe du message d'erreur
    if (
      error instanceof Error &&
      error.message === "Authentification requise"
    ) {
      return NextResponse.json(
        { success: false, error: "Authentification requise" },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { success: false, error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}
