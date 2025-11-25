//src/app/api/supervision/coordinations/route.ts
import { authorizeApiRequest } from "@/middleware/authorization";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { StatutDossier } from "@prisma/client";

interface PerformanceCoordination {
  id: string;
  nom: string;
  couleur: string;
  responsable: string;
  statistiques: {
    totalDossiers: number;
    dossiersEnAttente: number;
    dossiersEnCours: number;
    dossiersValides: number;
    dossiersEnRetard: number;
    tauxValidation: number;
    delaiMoyenTraitement: number;
  };
  membres: number;
  performanceMoyenne: number;
}

export async function GET(request: NextRequest) {
  try {
    const authResponse = await authorizeApiRequest(request);
    if (authResponse) return authResponse;

    const userRole = request.headers.get("X-User-Role");
    if (userRole !== "DIRECTEUR_CABINET" && userRole !== "SUPER_ADMIN") {
      return NextResponse.json(
        { success: false, error: "Accès non autorisé" },
        { status: 403 }
      );
    }

    // Récupérer toutes les coordinations avec leurs dossiers et membres
    const coordinations = await prisma.coordination.findMany({
      include: {
        dossiers: {
          include: {
            actionsTraitement: {
              where: {
                typeAction: {
                  in: [
                    "PRISE_EN_CHARGE",
                    "SOUMISSION_VALIDATION",
                    "VALIDATION",
                  ],
                },
              },
            },
          },
        },
        utilisateurs: {
          where: {
            estActif: true,
          },
          select: {
            id: true,
          },
        },
        responsable: {
          select: {
            nom: true,
            prenom: true,
          },
        },
      },
    });

    const coordinationsAvecStats: PerformanceCoordination[] = coordinations.map(
      (coordination) => {
        const dossiers = coordination.dossiers;
        const dossiersEnAttente = dossiers.filter(
          (d) => d.statut === StatutDossier.ATTENTE_ATTRIBUTION
        ).length;
        const dossiersEnCours = dossiers.filter(
          (d) =>
            d.statut === StatutDossier.EN_TRAITEMENT ||
            d.statut === StatutDossier.EN_VALIDATION
        ).length;
        const dossiersValides = dossiers.filter(
          (d) => d.statut === StatutDossier.VALIDE
        ).length;
        const dossiersEnRetard = dossiers.filter((d) => d.estEnRetard).length;
        const totalDossiers = dossiers.length;

        // Calcul du taux de validation
        const tauxValidation =
          totalDossiers > 0
            ? Math.round((dossiersValides / totalDossiers) * 100)
            : 0;

        // Calcul du délai moyen de traitement pour la coordination
        const delais = dossiers
          .filter((d) => d.datePriseEnCharge && d.dateSoumission)
          .map((d) => {
            const priseEnCharge = new Date(d.datePriseEnCharge!);
            const soumission = new Date(d.dateSoumission!);
            return Math.ceil(
              (soumission.getTime() - priseEnCharge.getTime()) /
                (1000 * 60 * 60 * 24)
            );
          });

        const delaiMoyenTraitement =
          delais.length > 0
            ? Math.round(delais.reduce((a, b) => a + b, 0) / delais.length)
            : 0;

        // Performance moyenne basée sur plusieurs facteurs
        const performanceMoyenne = Math.round(
          tauxValidation * 0.4 +
            (100 - (dossiersEnRetard / totalDossiers) * 100) * 0.3 +
            Math.max(0, 100 - delaiMoyenTraitement) * 0.3
        );

        return {
          id: coordination.id,
          nom: coordination.nom,
          couleur: coordination.couleur || "#3B82F6",
          responsable: coordination.responsable
            ? `${coordination.responsable.prenom || ""} ${
                coordination.responsable.nom
              }`.trim()
            : "Non assigné",
          statistiques: {
            totalDossiers,
            dossiersEnAttente,
            dossiersEnCours,
            dossiersValides,
            dossiersEnRetard,
            tauxValidation,
            delaiMoyenTraitement,
          },
          membres: coordination.utilisateurs.length,
          performanceMoyenne: Math.min(performanceMoyenne, 100),
        };
      }
    );

    return NextResponse.json({
      success: true,
      data: {
        coordinations: coordinationsAvecStats,
        total: coordinationsAvecStats.length,
        resume: {
          totalDossiers: coordinationsAvecStats.reduce(
            (sum, c) => sum + c.statistiques.totalDossiers,
            0
          ),
          totalMembres: coordinationsAvecStats.reduce(
            (sum, c) => sum + c.membres,
            0
          ),
          performanceGlobale:
            coordinationsAvecStats.length > 0
              ? Math.round(
                  coordinationsAvecStats.reduce(
                    (sum, c) => sum + c.performanceMoyenne,
                    0
                  ) / coordinationsAvecStats.length
                )
              : 0,
        },
      },
    });
  } catch (error: unknown) {
    console.error("Erreur récupération coordinations supervision:", error);

    await prisma.journalAudit.create({
      data: {
        action: "ERREUR_SUPERVISION_COORDINATIONS",
        entite: "Supervision",
        utilisateurId: request.headers.get("X-User-ID") || "unknown",
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent"),
        reussi: false,
        messageErreur:
          error instanceof Error ? error.message : "Erreur inconnue",
      },
    });

    return NextResponse.json(
      {
        success: false,
        error: "Erreur lors de la récupération des données coordinations",
      },
      { status: 500 }
    );
  }
}
