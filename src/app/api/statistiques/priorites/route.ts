// src/app/api/statistiques/priorites/route.ts
import { NextRequest, NextResponse } from "next/server";
import { AuthServerService } from "@/lib/auth-server";
import { prisma } from "@/lib/db";

// TYPES CONFORMES AU SCHEMA PRISMA
interface PriorityData {
  name: string;
  value: number;
  color: string;
  description: string;
}

interface PriorityStatsResponse {
  totalDossiers: number;
  distribution: PriorityData[];
  periode: {
    debut: string;
    fin: string;
  };
}

export async function GET(request: NextRequest) {
  try {
    // Utiliser getCurrentUserFromHeader pour cohérence avec le middleware
    const session = await AuthServerService.getCurrentUserFromHeader(request);
    if (!session) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const coordinationId = searchParams.get("coordinationId");

    // PÉRIODE : 30 DERNIERS JOURS POUR AVOIR DES DONNÉES SIGNIFICATIVES
    const maintenant = new Date();
    const dateDebut = new Date(maintenant.getTime() - 30 * 24 * 60 * 60 * 1000);

    // FILTRES BASE DE DONNÉES
    const whereClause: {
      dateCreation: { gte: Date; lte: Date };
      coordinationId?: string;
    } = {
      dateCreation: {
        gte: dateDebut,
        lte: maintenant,
      },
    };

    if (coordinationId) {
      whereClause.coordinationId = coordinationId;
    }

    // RÉCUPÉRATION DES DOSSIERS POUR CALCULER LA DISTRIBUTION
    const dossiers = await prisma.dossier.findMany({
      where: whereClause,
      select: {
        id: true,
        priorite: true,
      },
    });

    // COMPTAGE PAR PRIORITÉ
    const compteurs = {
      URGENT: 0,
      ELEVEE: 0,
      NORMAL: 0,
      BASSE: 0,
    };

    dossiers.forEach((dossier) => {
      switch (dossier.priorite) {
        case "URGENT":
          compteurs.URGENT++;
          break;
        case "ELEVEE":
          compteurs.ELEVEE++;
          break;
        case "NORMAL":
          compteurs.NORMAL++;
          break;
        case "BASSE":
          compteurs.BASSE++;
          break;
        default:
          compteurs.NORMAL++; // Valeur par défaut
      }
    });

    const totalDossiers = dossiers.length;

    // CALCUL DES POURCENTAGES
    const distribution: PriorityData[] = [
      {
        name: "Urgent",
        value:
          totalDossiers > 0
            ? Math.round((compteurs.URGENT / totalDossiers) * 100)
            : 0,
        color: "#EF4444",
        description: "Dossiers nécessitant une attention immédiate",
      },
      {
        name: "Élevée",
        value:
          totalDossiers > 0
            ? Math.round((compteurs.ELEVEE / totalDossiers) * 100)
            : 0,
        color: "#F59E0B",
        description: "Dossiers prioritaires à traiter rapidement",
      },
      {
        name: "Normal",
        value:
          totalDossiers > 0
            ? Math.round((compteurs.NORMAL / totalDossiers) * 100)
            : 0,
        color: "#3B82F6",
        description: "Dossiers standards dans les délais normaux",
      },
      {
        name: "Basse",
        value:
          totalDossiers > 0
            ? Math.round((compteurs.BASSE / totalDossiers) * 100)
            : 0,
        color: "#10B981",
        description: "Dossiers pouvant être traités en second plan",
      },
    ];

    // VÉRIFICATION QUE LA SOMME FAIT 100%
    const somme = distribution.reduce((acc, item) => acc + item.value, 0);
    if (somme !== 100 && totalDossiers > 0) {
      // Ajustement du plus grand pourcentage pour arriver à 100%
      const indexMax = distribution.reduce(
        (maxIndex, item, index, arr) =>
          item.value > arr[maxIndex].value ? index : maxIndex,
        0
      );
      distribution[indexMax].value += 100 - somme;
    }

    const response: PriorityStatsResponse = {
      totalDossiers,
      distribution,
      periode: {
        debut: dateDebut.toISOString(),
        fin: maintenant.toISOString(),
      },
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Erreur récupération distribution priorités:", error);
    return NextResponse.json(
      {
        error:
          "Erreur lors de la récupération de la distribution des priorités",
      },
      { status: 500 }
    );
  }
}
