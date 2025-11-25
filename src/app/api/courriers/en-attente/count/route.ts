// src/app/api/courriers/en-attente/count/route.ts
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
    const userRole = request.headers.get("X-User-Role")!;

    /* 2. Construction du filtre */
    const whereCondition = {
      statut: StatutCourrier.EN_ATTENTE,
      ...(userRole !== "AGENT_RECEPTION" &&
        userRole !== "DIRECTEUR_CABINET" &&
        userRole !== "SUPER_ADMIN" && {
          coordinationProposeeId: userId, // si jamais un rôle métier existe plus tard
        }),
    };

    /* 3. Count */
    const count = await prisma.courrier.count({ where: whereCondition });

    /* 4. Journal audit */
    await prisma.journalAudit.create({
      data: {
        action: "COUNT_COURRIERS_EN_ATTENTE",
        entite: "Courrier",
        utilisateurId: userId,
        adresseIP: request.headers.get("x-forwarded-for") ?? "unknown",
        agentUtilisateur: request.headers.get("user-agent"),
        reussi: true,
      },
    });

    /* 5. Réponse */
    return NextResponse.json({
      success: true,
      data: { count },
      message: "Nombre de courriers en attente récupéré avec succès",
    });
  } catch (error: unknown) {
    console.error("Erreur API count courriers en attente:", error);

    /* Journal erreur */
    try {
      await prisma.journalAudit.create({
        data: {
          action: "ERREUR_COUNT_COURRIERS_EN_ATTENTE",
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
