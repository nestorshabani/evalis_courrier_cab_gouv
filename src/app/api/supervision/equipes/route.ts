//src/app/api/supervision/equipes/route.ts
import { authorizeApiRequest } from "@/middleware/authorization";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { RoleUtilisateur, StatutDossier } from "@prisma/client";

interface PerformanceEquipe {
  id: string;
  nom: string;
  prenom: string;
  role: "CONSEILLER" | "CHARGE_ETUDES";
  coordination: {
    id: string;
    nom: string;
    couleur: string | null;
  };
  statistiques: {
    totalDossiers: number;
    dossiersEnCours: number;
    dossiersValides: number;
    dossiersEnRetard: number;
    tauxCompletion: number;
    delaiMoyenTraitement: number;
    satisfaction: number;
  };
  chargeTravail: number;
  dernierDossierTraite?: string;
  statut: "ACTIF" | "ABSENT" | "EN_FORMATION";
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

    // Récupérer tous les conseillers et chargés d'études
    const utilisateurs = await prisma.utilisateur.findMany({
      where: {
        role: {
          in: [RoleUtilisateur.CONSEILLER, RoleUtilisateur.CHARGE_ETUDES],
        },
        estActif: true,
      },
      include: {
        coordination: {
          select: { id: true, nom: true, couleur: true },
        },
        dossiersAssignes: {
          where: {
            OR: [
              { statut: StatutDossier.EN_TRAITEMENT },
              { statut: StatutDossier.EN_VALIDATION },
              { statut: StatutDossier.VALIDE },
              { statut: StatutDossier.REJETE },
            ],
          },
          include: {
            actionsTraitement: {
              where: {
                typeAction: {
                  in: [
                    "PRISE_EN_CHARGE",
                    "SOUMISSION_VALIDATION",
                    "VALIDATION",
                    "CLOTURE",
                  ],
                },
              },
              orderBy: { dateCreation: "desc" },
            },
          },
        },
      },
    });

    const equipesAvecStats: PerformanceEquipe[] = utilisateurs.map((user) => {
      const dossiers = user.dossiersAssignes;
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

      // Calcul du taux de completion
      const tauxCompletion =
        totalDossiers > 0
          ? Math.round((dossiersValides / totalDossiers) * 100)
          : 0;

      // Calcul du délai moyen de traitement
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

      // Calcul de la charge de travail (basé sur les dossiers en cours)
      const chargeTravail = Math.min(dossiersEnCours * 15, 100); // 15% par dossier en cours

      // Dernier dossier traité
      const dernierDossier = dossiers
        .filter((d) => d.dateSoumission)
        .sort(
          (a, b) =>
            new Date(b.dateSoumission!).getTime() -
            new Date(a.dateSoumission!).getTime()
        )[0];

      return {
        id: user.id,
        nom: user.nom,
        prenom: user.prenom || "",
        role: user.role as "CONSEILLER" | "CHARGE_ETUDES",
        coordination: user.coordination
          ? {
              id: user.coordination.id,
              nom: user.coordination.nom,
              couleur: user.coordination.couleur || "#6B7280",
            }
          : { id: "default", nom: "Non assigné", couleur: "#6B7280" },
        statistiques: {
          totalDossiers,
          dossiersEnCours,
          dossiersValides,
          dossiersEnRetard,
          tauxCompletion,
          delaiMoyenTraitement,
          satisfaction: Math.min(
            tauxCompletion + (100 - chargeTravail) / 2,
            100
          ), // Score composite
        },
        chargeTravail,
        dernierDossierTraite: dernierDossier?.numero,
        statut: "ACTIF" as const, // Simplifié pour la démo
      };
    });

    return NextResponse.json({
      success: true,
      data: {
        equipes: equipesAvecStats,
        total: equipesAvecStats.length,
        dateGeneration: new Date().toISOString(),
      },
    });
  } catch (error: unknown) {
    console.error("Erreur récupération équipes supervision:", error);

    await prisma.journalAudit.create({
      data: {
        action: "ERREUR_SUPERVISION_EQUIPES",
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
        error: "Erreur lors de la récupération des données équipes",
      },
      { status: 500 }
    );
  }
}
