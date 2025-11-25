// src/app/api/courriers/statistiques/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { authorizeApiRequest } from "@/middleware/authorization";
import { StatutCourrier } from "@prisma/client";

export async function GET(request: NextRequest) {
  try {
    /* 1. Autorisation */
    const authResponse = await authorizeApiRequest(request);
    if (authResponse) return authResponse;

    const userId = request.headers.get("X-User-ID")!;

    /* 2. Bornes locales → UTC */
    const now = new Date();
    const todayStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      0,
      0,
      0
    );
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    console.log("🔐 middleware OK – X-User-ID :", userId);
    console.log(
      "📅 bornes UTC – todayStart:",
      todayStart.toISOString(),
      "weekAgo:",
      weekAgo.toISOString()
    );

    /* 3. Agrégations */
    const [courriersAujourdhui, courriersSemaine, enAttenteSaisie, totalAgent] =
      await Promise.all([
        /* Aujourd'hui par l'agent */
        prisma.courrier.count({
          where: {
            enregistreParId: userId,
            dateReception: { gte: todayStart },
          },
        }),
        /* Cette semaine par l'agent */
        prisma.courrier.count({
          where: {
            enregistreParId: userId,
            dateReception: { gte: weekAgo },
          },
        }),
        /* En attente saisie par l'agent */
        prisma.courrier.count({
          where: {
            enregistreParId: userId,
            statut: StatutCourrier.EN_ATTENTE,
          },
        }),
        /* Total courriers agent (tous statuts) */
        prisma.courrier.count({
          where: { enregistreParId: userId },
        }),
      ]);

    /* 4. Calcul taux de traitement (%) - OPTION 1 RECOMMANDÉE */
    const tauxTraitement =
      totalAgent > 0
        ? Math.round(((totalAgent - enAttenteSaisie) / totalAgent) * 100)
        : 0;

    /* 5. Log final */
    console.log("📊 JSON renvoyé :", {
      success: true,
      data: {
        stats: {
          courriersAujourdhui,
          courriersSemaine,
          enAttenteSaisie,
          tauxTraitement, // 🔥 Changé de tauxSaisieRapide à tauxTraitement
        },
      },
    });

    /* 6. Réponse */
    return NextResponse.json({
      success: true,
      data: {
        stats: {
          courriersAujourdhui,
          courriersSemaine,
          enAttenteSaisie,
          tauxTraitement, // 🔥 Changé ici aussi
        },
      },
    });
  } catch (error: unknown) {
    console.error("Erreur API statistiques courriers:", error);

    /* Journal audit erreur */
    try {
      await prisma.journalAudit.create({
        data: {
          action: "ERREUR_STATS_COURRIERS",
          entite: "Système",
          utilisateurId: "unknown",
          adresseIP: request.headers.get("x-forwarded-for") ?? "unknown",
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
      { success: false, error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}
