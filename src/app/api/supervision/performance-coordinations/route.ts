//src/app/api/supervision/performance-coordinations/route.ts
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

    // 📅 PÉRIODE : 30 derniers jours
    const aujourdhui = new Date();
    const dateDebut = new Date(aujourdhui.getTime() - 30 * 24 * 60 * 60 * 1000);

    // 📊 PERFORMANCE PAR COORDINATION
    const coordinations = await prisma.coordination.findMany({
      include: {
        utilisateurs: {
          where: { estActif: true },
          select: { id: true, nom: true, prenom: true, role: true },
        },
        dossiers: {
          where: { dateCreation: { gte: dateDebut } },
          select: {
            id: true,
            statut: true,
            estEnRetard: true,
            dateDepot: true,
            dateCloture: true,
            delaiTraitementMax: true,
          },
        },
        _count: {
          select: {
            utilisateurs: { where: { estActif: true } },
            dossiers: { where: { dateCreation: { gte: dateDebut } } },
          },
        },
      },
    });

    const performanceCoordinations = coordinations.map((coordination) => {
      const dossiers = coordination.dossiers;
      const totalDossiers = dossiers.length;
      const dossiersEnAttente = dossiers.filter(
        (d) => d.statut === "ATTENTE_ATTRIBUTION"
      ).length;
      const dossiersEnCours = dossiers.filter((d) =>
        ["ATTRIBUE", "EN_TRAITEMENT", "EN_VALIDATION"].includes(d.statut)
      ).length;
      const dossiersValides = dossiers.filter((d) =>
        ["VALIDE", "CLOTURE"].includes(d.statut)
      ).length;
      const dossiersEnRetard = dossiers.filter((d) => d.estEnRetard).length;

      // Calcul délai moyen
      const dossiersClotures = dossiers.filter((d) => d.dateCloture);
      const delaiMoyen =
        dossiersClotures.length > 0
          ? Math.round(
              dossiersClotures.reduce((acc, dossier) => {
                const delai =
                  dossier.dateCloture!.getTime() - dossier.dateDepot.getTime();
                return acc + delai / (1000 * 60 * 60 * 24);
              }, 0) / dossiersClotures.length
            )
          : 0;

      const tauxValidation =
        totalDossiers > 0
          ? Math.round((dossiersValides / totalDossiers) * 100)
          : 0;

      // Performance moyenne basée sur plusieurs facteurs
      const performanceMoyenne = Math.round(
        tauxValidation * 0.4 +
          (100 - (dossiersEnRetard / totalDossiers) * 100) * 0.3 +
          Math.max(0, 100 - delaiMoyen) * 0.3
      );

      return {
        id: coordination.id,
        nom: coordination.nom,
        couleur: coordination.couleur || "#3B82F6",
        responsable:
          coordination.utilisateurs.find((u) =>
            ["DIRECTEUR_CABINET", "CONSEILLER"].includes(u.role)
          )?.prenom || "Non défini",
        statistiques: {
          totalDossiers,
          dossiersEnAttente,
          dossiersEnCours,
          dossiersValides,
          dossiersEnRetard,
          tauxValidation,
          delaiMoyenTraitement: delaiMoyen,
        },
        membres: coordination._count.utilisateurs,
        performanceMoyenne: Math.min(100, Math.max(0, performanceMoyenne)),
      };
    });

    // Tri par performance décroissante
    performanceCoordinations.sort(
      (a, b) => b.performanceMoyenne - a.performanceMoyenne
    );

    return NextResponse.json({
      success: true,
      data: { coordinations: performanceCoordinations },
    });
  } catch (error: unknown) {
    console.error("❌ Erreur API performance coordinations:", error);
    return NextResponse.json(
      { success: false, error: "Erreur lors du chargement des performances" },
      { status: 500 }
    );
  }
}
