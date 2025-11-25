// src/app/api/courriers/en-attente/route.ts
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

    /* 2. Pagination */
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");
    const skip = (page - 1) * limit;

    /* 3. Filtre de base */
    const whereCondition = {
      statut: StatutCourrier.EN_ATTENTE,
      ...(userRole === "AGENT_RECEPTION" && { enregistreParId: userId }),
      ...(userRole !== "AGENT_RECEPTION" &&
        userRole !== "DIRECTEUR_CABINET" &&
        userRole !== "SUPER_ADMIN" && {
          coordinationProposeeId: userId,
        }),
    };

    /* 4. Requêtes */
    const [courriers, total] = await Promise.all([
      prisma.courrier.findMany({
        where: whereCondition,
        include: {
          coordinationProposee: {
            select: { id: true, nom: true, couleur: true },
          },
          enregistrePar: {
            select: { id: true, nom: true, prenom: true },
          },
          _count: { select: { documents: true } },
        },
        orderBy: { dateReception: "desc" },
        skip,
        take: limit,
      }),
      prisma.courrier.count({ where: whereCondition }),
    ]);

    /* 5. Journal audit */
    await prisma.journalAudit.create({
      data: {
        action: "LISTE_COURRIERS_EN_ATTENTE",
        entite: "Courrier",
        utilisateurId: userId,
        adresseIP: request.headers.get("x-forwarded-for") ?? "unknown",
        agentUtilisateur: request.headers.get("user-agent"),
        reussi: true,
      },
    });

    /* 6. Réponse */
    return NextResponse.json({
      success: true,
      data: {
        courriers,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
      message: "Liste des courriers en attente récupérée avec succès",
    });
  } catch (error: unknown) {
    console.error("Erreur API liste courriers en attente:", error);

    /* Journal erreur */
    try {
      await prisma.journalAudit.create({
        data: {
          action: "ERREUR_LISTE_COURRIERS_EN_ATTENTE",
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
