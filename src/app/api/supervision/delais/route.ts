//src/app/api/supervision/delais/route.ts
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

    // 📊 DONNÉES DELAIS
    const aujourdhui = new Date();
    const delaiAlerte = new Date(
      aujourdhui.getTime() + 2 * 24 * 60 * 60 * 1000
    ); // +2 jours
    const delaiCritique = new Date(
      aujourdhui.getTime() - 2 * 24 * 60 * 60 * 1000
    ); // -2 jours

    const [
      dossiersEnRetard,
      dossiersEcheanceProche,
      dossiersRetardCritique,
      delaisMoyensParCoordination,
      evolutionRetards,
    ] = await Promise.all([
      // Dossiers en retard
      prisma.dossier.findMany({
        where: {
          estEnRetard: true,
          statut: { in: ["ATTRIBUE", "EN_TRAITEMENT", "EN_VALIDATION"] },
        },
        include: {
          coordination: { select: { nom: true, couleur: true } },
          assigneA: { select: { nom: true, prenom: true, email: true } },
          courrierOrigine: { select: { objet: true } },
        },
        orderBy: { dateDerniereRelance: "asc" },
      }),

      // Dossiers échéance proche
      prisma.dossier.findMany({
        where: {
          statut: { in: ["ATTRIBUE", "EN_TRAITEMENT", "EN_VALIDATION"] },
          estEnRetard: false,
          OR: [
            {
              delaiTraitementMax: { not: null },
              dateDepot: {
                lte: new Date(aujourdhui.getTime() - 24 * 60 * 60 * 1000),
              },
            },
            {
              dateDerniereRelance: { lte: delaiAlerte },
            },
          ],
        },
        include: {
          coordination: { select: { nom: true, couleur: true } },
          assigneA: { select: { nom: true, prenom: true } },
        },
      }),

      // Dossiers retard critique (> 48h)
      prisma.dossier.findMany({
        where: {
          estEnRetard: true,
          dateDerniereRelance: { lte: delaiCritique },
        },
        include: {
          coordination: { select: { nom: true, couleur: true } },
          assigneA: { select: { nom: true, prenom: true, telephone: true } },
        },
      }),

      // Délais moyens par coordination
      prisma.coordination.findMany({
        include: {
          dossiers: {
            where: {
              dateCloture: { not: null },
              dateCreation: {
                gte: new Date(aujourdhui.getTime() - 30 * 24 * 60 * 60 * 1000),
              },
            },
            select: {
              dateDepot: true,
              dateCloture: true,
              delaiTraitementMax: true,
            },
          },
        },
      }),

      // Évolution retards (7 derniers jours)
      prisma.dossier.groupBy({
        by: ["dateCreation"],
        where: {
          dateCreation: {
            gte: new Date(aujourdhui.getTime() - 7 * 24 * 60 * 60 * 1000),
          },
          estEnRetard: true,
        },
        _count: { id: true },
      }),
    ]);

    // 📈 CALCUL INDICATEURS
    const delaisMoyens = delaisMoyensParCoordination.map((coordination) => {
      const delais = coordination.dossiers
        .filter((d) => d.dateCloture)
        .map(
          (d) =>
            (d.dateCloture!.getTime() - d.dateDepot.getTime()) /
            (1000 * 60 * 60 * 24)
        );

      const delaiMoyen =
        delais.length > 0
          ? Math.round(delais.reduce((a, b) => a + b, 0) / delais.length)
          : 0;

      return {
        coordination: coordination.nom,
        couleur: coordination.couleur,
        delaiMoyen,
        totalDossiers: coordination.dossiers.length,
      };
    });

    const tendanceRetards = evolutionRetards
      .sort(
        (a, b) =>
          new Date(a.dateCreation).getTime() -
          new Date(b.dateCreation).getTime()
      )
      .map((day) => ({
        date: day.dateCreation.toISOString().split("T")[0],
        retards: day._count.id,
      }));

    const indicateurs = {
      retards: {
        total: dossiersEnRetard.length,
        critiques: dossiersRetardCritique.length,
        echeanceProche: dossiersEcheanceProche.length,
        tauxRetard:
          Math.round(
            (dossiersEnRetard.length /
              (dossiersEnRetard.length + dossiersEcheanceProche.length)) *
              100
          ) || 0,
      },
      delaisMoyens,
      tendanceRetards,
      dossiersDetail: {
        enRetard: dossiersEnRetard,
        echeanceProche: dossiersEcheanceProche,
        retardCritique: dossiersRetardCritique,
      },
    };

    return NextResponse.json({
      success: true,
      data: indicateurs,
    });
  } catch (error: unknown) {
    console.error("❌ Erreur API délais:", error);
    return NextResponse.json(
      { success: false, error: "Erreur lors du chargement des délais" },
      { status: 500 }
    );
  }
}
