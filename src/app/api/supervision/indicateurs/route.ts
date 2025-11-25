//src/app/api/supervision/indicateurs/route.ts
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

    // 📊 PÉRIODE D'ANALYSE : 30 derniers jours
    const aujourdhui = new Date();
    const dateDebut = new Date(aujourdhui.getTime() - 30 * 24 * 60 * 60 * 1000);

    // 📈 RÉCUPÉRATION DES INDICATEURS
    const [
      totalDossiers,
      dossiersEnCours,
      dossiersValides,
      dossiersEnRetard,
      totalCourriers,
      courriersNonTraites,
      totalUtilisateursActifs,
      actionsTraitement,
      delaisMoyens,
    ] = await Promise.all([
      // Dossiers
      prisma.dossier.count({
        where: { dateCreation: { gte: dateDebut } },
      }),
      prisma.dossier.count({
        where: {
          dateCreation: { gte: dateDebut },
          statut: { in: ["ATTRIBUE", "EN_TRAITEMENT", "EN_VALIDATION"] },
        },
      }),
      prisma.dossier.count({
        where: {
          dateCreation: { gte: dateDebut },
          statut: { in: ["VALIDE", "CLOTURE"] },
        },
      }),
      prisma.dossier.count({
        where: {
          dateCreation: { gte: dateDebut },
          estEnRetard: true,
        },
      }),

      // Courriers
      prisma.courrier.count({
        where: { dateCreation: { gte: dateDebut } },
      }),
      prisma.courrier.count({
        where: {
          dateCreation: { gte: dateDebut },
          statut: { in: ["EN_ATTENTE", "ENREGISTRE"] },
        },
      }),

      // Utilisateurs
      prisma.utilisateur.count({
        where: { estActif: true },
      }),

      // Performance
      prisma.actionTraitement.findMany({
        where: {
          dateCreation: { gte: dateDebut },
          efficaciteScore: { not: null },
        },
        select: { efficaciteScore: true },
      }),

      // Délais moyens
      prisma.dossier.findMany({
        where: {
          dateCreation: { gte: dateDebut },
          dateCloture: { not: null },
        },
        select: {
          dateDepot: true,
          dateCloture: true,
        },
      }),
    ]);

    // 📊 CALCUL DES MÉTRIQUES DÉRIVÉES
    const tauxValidation =
      totalDossiers > 0
        ? Math.round((dossiersValides / totalDossiers) * 100)
        : 0;
    const tauxRetard =
      totalDossiers > 0
        ? Math.round((dossiersEnRetard / totalDossiers) * 100)
        : 0;

    const performanceMoyenne =
      actionsTraitement.length > 0
        ? Math.round(
            actionsTraitement.reduce(
              (acc, action) => acc + (action.efficaciteScore || 0),
              0
            ) / actionsTraitement.length
          )
        : 0;

    // Calcul délai moyen de traitement
    const delaiMoyen =
      delaisMoyens.length > 0
        ? Math.round(
            delaisMoyens.reduce((acc, dossier) => {
              const delai =
                dossier.dateCloture!.getTime() - dossier.dateDepot.getTime();
              return acc + delai / (1000 * 60 * 60 * 24); // Conversion en jours
            }, 0) / delaisMoyens.length
          )
        : 0;

    const indicateurs = {
      dossiers: {
        total: totalDossiers,
        enCours: dossiersEnCours,
        valides: dossiersValides,
        enRetard: dossiersEnRetard,
        tauxValidation,
        tauxRetard,
        delaiMoyenTraitement: delaiMoyen,
      },
      courriers: {
        total: totalCourriers,
        nonTraites: courriersNonTraites,
        tauxTraitement:
          totalCourriers > 0
            ? Math.round(
                ((totalCourriers - courriersNonTraites) / totalCourriers) * 100
              )
            : 0,
      },
      personnel: {
        totalActifs: totalUtilisateursActifs,
        performanceMoyenne,
      },
      tendances: {
        evolutionDossiers: 12, // % fictif pour démo
        evolutionPerformance: 5,
        chargeGlobale:
          Math.round((dossiersEnCours / totalUtilisateursActifs) * 100) || 0,
      },
    };

    return NextResponse.json({
      success: true,
      data: indicateurs,
    });
  } catch (error: unknown) {
    console.error("❌ Erreur API indicateurs:", error);
    return NextResponse.json(
      { success: false, error: "Erreur lors du chargement des indicateurs" },
      { status: 500 }
    );
  }
}
