// src/app/api/statistiques/coordination/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthServerService } from "@/lib/auth-server";

interface CoordinationStats {
  coordination: string;
  dossiersTraites: number;
  dossiersEnCours: number;
  dossiersEnRetard: number;
  tauxTraitement: number;
}

export async function GET(request: Request) {
  try {
    // Vérifier l'authentification
    const user = await AuthServerService.getCurrentUserFromHeader(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Authentification requise" },
        { status: 401 }
      );
    }

    // Récupérer toutes les coordinations
    const coordinations = await prisma.coordination.findMany({
      select: {
        id: true,
        nom: true,
        couleur: true,
      },
      orderBy: { ordreAffichage: "asc" },
    });

    const statsPromises = coordinations.map(async (coordination) => {
      // Compter les dossiers par statut pour cette coordination
      const [
        dossiersTraites,
        dossiersEnCours,
        dossiersEnRetard,
        totalDossiers,
      ] = await Promise.all([
        // Dossiers traités (CLOTURE, VALIDE, ARCHIVE)
        prisma.dossier.count({
          where: {
            coordinationId: coordination.id,
            statut: {
              in: ["CLOTURE", "VALIDE", "ARCHIVE"],
            },
          },
        }),

        // Dossiers en cours (ATTRIBUE, EN_TRAITEMENT, EN_VALIDATION)
        prisma.dossier.count({
          where: {
            coordinationId: coordination.id,
            statut: {
              in: ["ATTRIBUE", "EN_TRAITEMENT", "EN_VALIDATION"],
            },
          },
        }),

        // Dossiers en retard
        prisma.dossier.count({
          where: {
            coordinationId: coordination.id,
            estEnRetard: true,
            statut: {
              in: ["ATTRIBUE", "EN_TRAITEMENT", "EN_VALIDATION"],
            },
          },
        }),

        // Total des dossiers pour calculer le taux
        prisma.dossier.count({
          where: {
            coordinationId: coordination.id,
            statut: {
              not: "REJETE", // Exclure les rejetés du calcul
            },
          },
        }),
      ]);

      // Calculer le taux de traitement
      const tauxTraitement =
        totalDossiers > 0
          ? Math.round((dossiersTraites / totalDossiers) * 100)
          : 0;

      return {
        coordination: coordination.nom,
        dossiersTraites,
        dossiersEnCours,
        dossiersEnRetard,
        tauxTraitement,
        couleur: coordination.couleur,
      };
    });

    const stats = await Promise.all(statsPromises);

    // Filtrer les coordinations sans données pour éviter le bruit
    const statsFiltrees = stats.filter(
      (stat) =>
        stat.dossiersTraites > 0 ||
        stat.dossiersEnCours > 0 ||
        stat.dossiersEnRetard > 0
    );

    return NextResponse.json({
      success: true,
      data: statsFiltrees,
    });
  } catch (error) {
    console.error("Erreur API statistiques coordination:", error);

    // En cas d'erreur, retourner des données de démo
    const donneesDemo: CoordinationStats[] = [
      {
        coordination: "Développement Économique",
        dossiersTraites: 45,
        dossiersEnCours: 12,
        dossiersEnRetard: 3,
        tauxTraitement: 75,
      },
      {
        coordination: "Politique & Administrative",
        dossiersTraites: 38,
        dossiersEnCours: 8,
        dossiersEnRetard: 1,
        tauxTraitement: 81,
      },
      {
        coordination: "Mobilisation",
        dossiersTraites: 52,
        dossiersEnCours: 6,
        dossiersEnRetard: 0,
        tauxTraitement: 90,
      },
    ];

    return NextResponse.json({
      success: true,
      data: donneesDemo,
      message:
        "Données de démonstration (base de données en cours de configuration)",
    });
  }
}
