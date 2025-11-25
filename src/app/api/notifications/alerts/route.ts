import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const user = await AuthService.getCurrentUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    // Récupérer les alertes selon le rôle
    const alerts = await prisma.notification.findMany({
      where: {
        OR: [
          { utilisateurId: user.id },
          {
            AND: [
              {
                type: {
                  in: [
                    "RETARD_ATTRIBUTION",
                    "RETARD_TRAITEMENT",
                    "URGENCE",
                    "ALERTE_PERFORMANCE",
                    "RELANCE_AUTOMATIQUE",
                  ],
                },
              },
              { urgence: { in: ["CRITIQUE", "ELEVE"] } },
            ],
          },
        ],
      },
      include: {
        dossier: {
          select: { id: true, numero: true, objet: true },
        },
        courrier: {
          select: { id: true, numero: true, objet: true },
        },
        utilisateur: {
          select: { nom: true, prenom: true },
        },
      },
      orderBy: {
        dateCreation: "desc",
      },
      take: 50,
    });

    return NextResponse.json(alerts);
  } catch (error) {
    console.error("Erreur API alerts:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
