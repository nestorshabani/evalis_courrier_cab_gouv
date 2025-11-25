//src/app/api/statistiques/reception/route.ts
import { authorizeApiRequest } from "@/middleware/authorization";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const authResponse = await authorizeApiRequest(request);
    if (authResponse) return authResponse;

    // Récupérer l'utilisateur depuis les headers
    const userId = request.headers.get("X-User-ID");

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Utilisateur non identifié" },
        { status: 401 }
      );
    }

    const aujourdhui = new Date();
    const debutSemaine = new Date(aujourdhui);
    debutSemaine.setDate(aujourdhui.getDate() - 7);

    const debutMois = new Date(
      aujourdhui.getFullYear(),
      aujourdhui.getMonth(),
      1
    );

    // Statistiques des courriers enregistrés par l'agent
    const [statsAujourdhui, statsSemaine, statsMois, courriersEnAttente] =
      await Promise.all([
        // Courriers aujourd'hui
        prisma.courrier.count({
          where: {
            enregistreParId: userId,
            dateCreation: {
              gte: new Date(aujourdhui.setHours(0, 0, 0, 0)),
            },
          },
        }),

        // Courriers cette semaine
        prisma.courrier.count({
          where: {
            enregistreParId: userId,
            dateCreation: {
              gte: debutSemaine,
            },
          },
        }),

        // Courriers ce mois
        prisma.courrier.count({
          where: {
            enregistreParId: userId,
            dateCreation: {
              gte: debutMois,
            },
          },
        }),

        // Courriers en attente d'attribution
        prisma.courrier.count({
          where: {
            statut: "EN_ATTENTE",
          },
        }),
      ]);

    // Répartition par type d'expéditeur (7 derniers jours)
    const repartitionExpéditeurs = await prisma.courrier.groupBy({
      by: ["typeExpediteur"],
      where: {
        enregistreParId: userId,
        dateCreation: {
          gte: debutSemaine,
        },
      },
      _count: {
        _all: true,
      },
    });

    // Performance de saisie (courriers saisis en moins d'1 heure)
    const courriersRapides = await prisma.courrier.count({
      where: {
        enregistreParId: userId,
        dateCreation: {
          gte: debutSemaine,
        },
        // Exemple: vérifier si saisi rapidement (à adapter selon votre logique métier)
      },
    });

    const totalCourriersSemaine = statsSemaine;
    const tauxSaisieRapide =
      totalCourriersSemaine > 0
        ? Math.round((courriersRapides / totalCourriersSemaine) * 100)
        : 0;

    return NextResponse.json({
      success: true,
      data: {
        courriersAujourdhui: statsAujourdhui,
        courriersSemaine: statsSemaine,
        courriersMois: statsMois,
        enAttenteSaisie: courriersEnAttente,
        tauxSaisieRapide: tauxSaisieRapide,
        repartitionExpéditeurs: repartitionExpéditeurs.reduce((acc, item) => {
          acc[item.typeExpediteur] = item._count._all;
          return acc;
        }, {} as Record<string, number>),
      },
    });
  } catch (error) {
    console.error("Erreur API statistiques réception:", error);
    return NextResponse.json(
      { success: false, error: "Erreur lors du chargement des statistiques" },
      { status: 500 }
    );
  }
}
