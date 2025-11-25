//src/app/api/personnel/stats/route/ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const user = await AuthService.getCurrentUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    // Seuls certains rôles peuvent voir les stats du personnel
    const allowedRoles = ["SUPER_ADMIN", "DIRECTEUR_CABINET"];
    if (!allowedRoles.includes(user.role)) {
      return NextResponse.json(
        { error: "Accès non autorisé" },
        { status: 403 }
      );
    }

    // Récupérer les statistiques du personnel
    const total = await prisma.utilisateur.count();
    const actifs = await prisma.utilisateur.count({
      where: { estActif: true },
    });
    const inactifs = await prisma.utilisateur.count({
      where: { estActif: false },
    });
    const conseillers = await prisma.utilisateur.count({
      where: { role: "CONSEILLER" },
    });
    const chargesEtudes = await prisma.utilisateur.count({
      where: { role: "CHARGE_ETUDES" },
    });

    const stats = {
      total,
      actifs,
      inactifs,
      conseillers,
      chargesEtudes,
    };

    return NextResponse.json(stats);
  } catch (error) {
    console.error("Erreur API stats personnel:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
