import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const user = await AuthService.getCurrentUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    // Compter les dossiers assignés à l'utilisateur
    const count = await prisma.dossier.count({
      where: {
        OR: [{ assigneAId: user.id }, { traiteParId: user.id }],
        statut: {
          in: ["ATTRIBUE", "EN_TRAITEMENT", "EN_VALIDATION"],
        },
      },
    });

    // Compter les dossiers en retard
    const retardCount = await prisma.dossier.count({
      where: {
        OR: [{ assigneAId: user.id }, { traiteParId: user.id }],
        estEnRetard: true,
        statut: {
          in: ["ATTRIBUE", "EN_TRAITEMENT", "EN_VALIDATION"],
        },
      },
    });

    return NextResponse.json({
      count,
      retardCount,
    });
  } catch (error) {
    console.error("Erreur API count mes-dossiers:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
