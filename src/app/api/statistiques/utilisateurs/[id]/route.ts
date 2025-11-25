import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";
import { StatutDossier, TypeActionTraitement } from "@prisma/client";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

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
        { success: false, error: "Non autorisé" },
        { status: 403 }
      );
    }

    const dossiersTraites = await prisma.dossier.count({
      where: {
        traiteParId: id,
        OR: [
          { statut: StatutDossier.CLOTURE },
          { statut: StatutDossier.VALIDE },
        ],
      },
    });

    const dossiersEnCours = await prisma.dossier.count({
      where: {
        OR: [{ assigneAId: id }, { traiteParId: id }],
        statut: {
          in: [
            StatutDossier.ATTRIBUE,
            StatutDossier.EN_TRAITEMENT,
            StatutDossier.EN_VALIDATION,
          ],
        },
      },
    });

    const dossiersEnRetard = await prisma.dossier.count({
      where: {
        OR: [{ assigneAId: id }, { traiteParId: id }],
        estEnRetard: true,
      },
    });

    const actionsTraitement = await prisma.actionTraitement.findMany({
      where: {
        utilisateurId: id,
        typeAction: {
          in: [
            TypeActionTraitement.ANALYSE,
            TypeActionTraitement.REDACTION,
            TypeActionTraitement.RECHERCHE,
          ],
        },
      },
      select: { dureeTraitement: true },
    });

    const delaiMoyen =
      actionsTraitement.length > 0
        ? actionsTraitement.reduce(
            (acc, curr) => acc + (curr.dureeTraitement || 0),
            0
          ) / actionsTraitement.length
        : 0;

    const dossiersSoumis = await prisma.dossier.count({
      where: {
        traiteParId: id,
        statut: {
          in: [
            StatutDossier.VALIDE,
            StatutDossier.CLOTURE,
            StatutDossier.REJETE,
            StatutDossier.ARCHIVE,
          ],
        },
      },
    });

    const dossiersValides = await prisma.dossier.count({
      where: {
        traiteParId: id,
        statut: {
          in: [StatutDossier.VALIDE, StatutDossier.CLOTURE],
        },
      },
    });

    const tauxReussite =
      dossiersSoumis > 0
        ? Math.round((dossiersValides / dossiersSoumis) * 100)
        : 0;

    const dossiersParStatut = await prisma.dossier.groupBy({
      by: ["statut"],
      where: {
        OR: [{ assigneAId: id }, { traiteParId: id }],
      },
      _count: {
        _all: true,
      },
    });

    const actionsRecentess = await prisma.actionTraitement.count({
      where: {
        utilisateurId: id,
        dateCreation: {
          gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        },
      },
    });

    const scorePerformance = calculatePerformanceScore(
      dossiersTraites,
      dossiersEnRetard,
      delaiMoyen,
      tauxReussite,
      actionsRecentess
    );

    const stats = {
      dossiersTraites,
      dossiersEnCours,
      dossiersEnRetard,
      delaiMoyenTraitement: Math.round(delaiMoyen * 100) / 100,
      tauxReussite,
      scorePerformance: Math.round(scorePerformance),
      activiteRecentess: actionsRecentess,
      repartitionStatuts: dossiersParStatut.reduce((acc, item) => {
        acc[item.statut] = item._count._all;
        return acc;
      }, {} as Record<string, number>),
    };

    return NextResponse.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    console.error("Erreur statistiques utilisateur:", error);

    try {
      const { id } = await params; // ✅ ID disponible dans le catch
      await prisma.journalAudit.create({
        data: {
          action: "ERREUR_STATISTIQUES_UTILISATEUR",
          entite: "Statistiques",
          entiteId: id,
          utilisateurId: "system",
          adresseIP: request.headers.get("x-forwarded-for") || "unknown",
          agentUtilisateur: request.headers.get("user-agent"),
          reussi: false,
          messageErreur:
            error instanceof Error ? error.message : "Erreur inconnue",
        },
      });
    } catch (auditError) {
      console.error("Erreur journalisation:", auditError);
    }

    return NextResponse.json(
      {
        success: false,
        error: "Erreur lors du calcul des statistiques",
      },
      { status: 500 }
    );
  }
}

function calculatePerformanceScore(
  traites: number,
  retards: number,
  delaiMoyen: number,
  tauxReussite: number,
  activiteRecentess: number = 0
): number {
  const poidsRetard = 0.25;
  const poidsDelai = 0.25;
  const poidsReussite = 0.25;
  const poidsProductivite = 0.15;
  const poidsActivite = 0.1;

  const scoreRetard = retards === 0 ? 100 : Math.max(0, 100 - retards * 10);
  const scoreDelai = delaiMoyen === 0 ? 100 : Math.max(0, 100 - delaiMoyen / 2);
  const scoreReussite = tauxReussite;
  const scoreProductivite = Math.min(100, traites * 5);
  const scoreActivite = Math.min(100, activiteRecentess * 2);

  const scoreFinal =
    scoreRetard * poidsRetard +
    scoreDelai * poidsDelai +
    scoreReussite * poidsReussite +
    scoreProductivite * poidsProductivite +
    scoreActivite * poidsActivite;

  return Math.min(100, Math.round(scoreFinal));
}
