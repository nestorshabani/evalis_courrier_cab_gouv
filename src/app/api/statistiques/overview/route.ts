import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const user = await AuthService.getCurrentUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    // Calculer les dates pour les statistiques (30 derniers jours)
    const trenteJours = new Date();
    trenteJours.setDate(trenteJours.getDate() - 30);

    // Récupérer toutes les statistiques en parallèle
    const [
      totalDossiers,
      dossiersTraites,
      dossiersEnCours,
      dossiersEnRetard,
      conseillersActifs,
      notesTechniquesProduites,
      actionsTraitement,
    ] = await Promise.all([
      // Total des dossiers
      prisma.dossier.count({
        where: {
          dateCreation: { gte: trenteJours },
        },
      }),

      // Dossiers traités (clôturés ou validés)
      prisma.dossier.count({
        where: {
          statut: { in: ["CLOTURE", "VALIDE"] },
          dateCreation: { gte: trenteJours },
        },
      }),

      // Dossiers en cours
      prisma.dossier.count({
        where: {
          statut: { in: ["ATTRIBUE", "EN_TRAITEMENT", "EN_VALIDATION"] },
          dateCreation: { gte: trenteJours },
        },
      }),

      // Dossiers en retard
      prisma.dossier.count({
        where: {
          estEnRetard: true,
          dateCreation: { gte: trenteJours },
        },
      }),

      // Conseillers actifs
      prisma.utilisateur.count({
        where: {
          role: { in: ["CONSEILLER", "CHARGE_ETUDES"] },
          estActif: true,
          derniereConnexion: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Connectés dans les 7 derniers jours
          },
        },
      }),

      // Notes techniques produites
      prisma.document.count({
        where: {
          type: "NOTE_TECHNIQUE",
          dateCreation: { gte: trenteJours },
        },
      }),

      // Actions de traitement pour calcul du temps moyen
      prisma.actionTraitement.findMany({
        where: {
          typeAction: { in: ["ANALYSE", "REDACTION", "RECHERCHE"] },
          dateCreation: { gte: trenteJours },
          dureeTraitement: { not: null },
        },
        select: { dureeTraitement: true },
      }),
    ]);

    // Calculer le taux de traitement
    const tauxTraitement =
      totalDossiers > 0
        ? Math.round((dossiersTraites / totalDossiers) * 100)
        : 0;

    // Calculer le temps moyen de traitement (en jours)
    const tempsMoyenTraitement =
      actionsTraitement.length > 0
        ? Number(
            (
              actionsTraitement.reduce(
                (acc, curr) => acc + (curr.dureeTraitement || 0),
                0
              ) /
              actionsTraitement.length /
              24
            ).toFixed(1)
          )
        : 0;

    const stats = {
      totalDossiers,
      dossiersTraites,
      dossiersEnCours,
      dossiersEnRetard,
      tauxTraitement,
      tempsMoyenTraitement,
      conseillersActifs,
      notesTechniquesProduites,
    };

    return NextResponse.json(stats);
  } catch (error) {
    console.error("Erreur API statistiques overview:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
