//src/app/api/supervision/echeances-critiques/route.ts

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    // 🔐 AUTHENTIFICATION
    const user = await AuthService.getCurrentUserFromRequest(request);
    if (!user || !["SUPER_ADMIN", "DIRECTEUR_CABINET"].includes(user.role)) {
      return NextResponse.json(
        { success: false, error: "Accès non autorisé" },
        { status: 403 }
      );
    }

    // 🚨 ÉCHÉANCES CRITIQUES
    const aujourdhui = new Date();
    const echeanceImmediate = new Date(
      aujourdhui.getTime() + 24 * 60 * 60 * 1000
    ); // +24h

    const echeancesCritiques = await prisma.dossier.findMany({
      where: {
        statut: { in: ["ATTRIBUE", "EN_TRAITEMENT", "EN_VALIDATION"] },
        OR: [
          {
            delaiTraitementMax: { not: null },
            dateDepot: {
              lte: new Date(aujourdhui.getTime() - 23 * 60 * 60 * 1000), // 23h pour alerter 1h avant
            },
          },
          {
            dateDerniereRelance: { lte: echeanceImmediate },
          },
        ],
        estEnRetard: false, // Pas encore en retard mais bientôt
      },
      include: {
        coordination: { select: { nom: true, couleur: true } },
        assigneA: {
          select: {
            nom: true,
            prenom: true,
            email: true,
            telephone: true,
          },
        },
        courrierOrigine: { select: { objet: true, numero: true } },
      },
      orderBy: { dateDepot: "asc" },
    });

    // Calcul urgence
    const echeancesAvecUrgence = echeancesCritiques.map((dossier) => {
      const delaiRestant = dossier.delaiTraitementMax
        ? Math.max(
            0,
            dossier.delaiTraitementMax -
              Math.floor(
                (aujourdhui.getTime() - dossier.dateDepot.getTime()) /
                  (1000 * 60 * 60 * 24)
              )
          )
        : null;

      let urgence: "CRITIQUE" | "ELEVEE" | "MOYENNE" = "MOYENNE";
      if (delaiRestant !== null) {
        if (delaiRestant <= 1) urgence = "CRITIQUE";
        else if (delaiRestant <= 3) urgence = "ELEVEE";
      }

      return {
        ...dossier,
        urgence,
        delaiRestant,
      };
    });

    return NextResponse.json({
      success: true,
      data: {
        echeances: echeancesAvecUrgence,
        total: echeancesAvecUrgence.length,
        critiques: echeancesAvecUrgence.filter((e) => e.urgence === "CRITIQUE")
          .length,
      },
    });
  } catch (error: unknown) {
    console.error("❌ Erreur API échéances critiques:", error);
    return NextResponse.json(
      { success: false, error: "Erreur lors du chargement des échéances" },
      { status: 500 }
    );
  }
}
