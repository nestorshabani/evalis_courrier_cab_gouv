import { NextRequest, NextResponse } from "next/server";
import { AuthService } from "@/lib/auth";
import { CalendrierService } from "@/lib/calendrier-service";

export async function GET(request: NextRequest) {
  try {
    const user = await AuthService.getCurrentUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Non autorisé" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const mois = parseInt(
      searchParams.get("mois") || new Date().getMonth().toString()
    );
    const annee = parseInt(
      searchParams.get("annee") || new Date().getFullYear().toString()
    );

    const echeances = await CalendrierService.getEcheancesParMois(
      user.id,
      mois,
      annee
    );
    const stats = await CalendrierService.getStatsCalendrier(user.id);

    return NextResponse.json({
      success: true,
      data: {
        echeances,
        stats,
        mois,
        annee,
      },
    });
  } catch (error) {
    console.error("Erreur récupération calendrier:", error);
    return NextResponse.json(
      { success: false, error: "Erreur lors de la récupération du calendrier" },
      { status: 500 }
    );
  }
}
