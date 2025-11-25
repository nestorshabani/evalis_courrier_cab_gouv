import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";
import { StatutDossier } from "@prisma/client";

export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get("authorization")?.replace("Bearer ", "");
    if (!token) {
      return NextResponse.json(
        { success: false, error: "Token manquant" },
        { status: 401 }
      );
    }

    const user = await AuthService.verifyToken(token);
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Token invalide" },
        { status: 401 }
      );
    }

    // Vérifier que l'utilisateur est un chargé d'études
    if (user.role !== "CHARGE_ETUDES") {
      return NextResponse.json(
        { success: false, error: "Accès non autorisé" },
        { status: 403 }
      );
    }

    // Calculer les statistiques
    const maintenant = new Date();
    const debutMois = new Date(
      maintenant.getFullYear(),
      maintenant.getMonth(),
      1
    );

    const [
      dossiersTotal,
      dossiersEnCours,
      dossiersEnRetard,
      dossiersTraitesMois,
      dossiersTermines,
    ] = await Promise.all([
      // Total des dossiers assignés
      prisma.dossier.count({
        where: { assigneAId: user.id },
      }),

      // Dossiers en cours (ATTRIBUE, EN_TRAITEMENT, EN_VALIDATION)
      prisma.dossier.count({
        where: {
          assigneAId: user.id,
          statut: {
            in: [
              StatutDossier.ATTRIBUE,
              StatutDossier.EN_TRAITEMENT,
              StatutDossier.EN_VALIDATION,
            ],
          },
        },
      }),

      // Dossiers en retard
      prisma.dossier.count({
        where: {
          assigneAId: user.id,
          estEnRetard: true,
        },
      }),

      // Dossiers traités ce mois (CLOTURE, VALIDE)
      prisma.dossier.count({
        where: {
          assigneAId: user.id,
          statut: { in: [StatutDossier.CLOTURE, StatutDossier.VALIDE] },
          dateMiseAJour: { gte: debutMois },
        },
      }),

      // Dossiers terminés pour calcul du taux de respect
      prisma.dossier.findMany({
        where: {
          assigneAId: user.id,
          statut: { in: [StatutDossier.CLOTURE, StatutDossier.VALIDE] },
          datePriseEnCharge: { not: null },
        },
        select: {
          datePriseEnCharge: true,
          delaiTraitementMax: true,
        },
      }),
    ]);

    // Calculer le taux de respect des délais
    const dossiersDansLesDelais = dossiersTermines.filter((dossier) => {
      if (!dossier.datePriseEnCharge || !dossier.delaiTraitementMax)
        return false;

      const dateEcheance = new Date(dossier.datePriseEnCharge);
      dateEcheance.setDate(dateEcheance.getDate() + dossier.delaiTraitementMax);

      return dateEcheance >= new Date(); // Vérifier si traité avant l'échéance
    }).length;

    const tauxRespectDelais =
      dossiersTermines.length > 0
        ? Math.round((dossiersDansLesDelais / dossiersTermines.length) * 100)
        : 0;

    // Calculer le délai moyen de traitement
    const delaisTraitement = dossiersTermines
      .filter((dossier) => dossier.datePriseEnCharge)
      .map((dossier) => {
        const datePriseEnCharge = new Date(dossier.datePriseEnCharge!);
        const dateFin = new Date(); // Ou date de clôture si disponible
        return Math.ceil(
          (dateFin.getTime() - datePriseEnCharge.getTime()) /
            (1000 * 60 * 60 * 24)
        );
      });

    const delaiMoyenTraitement =
      delaisTraitement.length > 0
        ? Math.round(
            (delaisTraitement.reduce((a, b) => a + b, 0) /
              delaisTraitement.length) *
              10
          ) / 10
        : 0;

    return NextResponse.json({
      success: true,
      data: {
        dossiersTotal,
        dossiersEnCours,
        dossiersEnRetard,
        dossiersTraitesMois,
        tauxRespectDelais,
        delaiMoyenTraitement,
      },
    });
  } catch (error) {
    console.error("Erreur API statistiques charge études:", error);
    return NextResponse.json(
      { success: false, error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}
