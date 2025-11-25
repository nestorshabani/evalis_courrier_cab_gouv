import { NextRequest, NextResponse } from "next/server";
import { AuthService } from "@/lib/auth";
import { ParametresService } from "@/lib/parametres-service";

export async function GET() {
  try {
    const user = await AuthService.getCurrentUser();
    if (!user || user.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { success: false, error: "Accès non autorisé" },
        { status: 403 }
      );
    }

    const parametres = await ParametresService.getParametresSysteme();
    const stats = await ParametresService.getStatistiquesSysteme();
    const configurationsDelai =
      await ParametresService.getConfigurationsDelai();

    return NextResponse.json({
      success: true,
      data: {
        parametres,
        stats,
        configurationsDelai,
      },
    });
  } catch (error) {
    console.error("Erreur récupération paramètres:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Erreur lors de la récupération des paramètres",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await AuthService.getCurrentUser();
    if (!user || user.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { success: false, error: "Accès non autorisé" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const result = await ParametresService.sauvegarderParametres(
      body.parametres
    );

    return NextResponse.json({
      success: true,
      message: "Paramètres sauvegardés avec succès",
      data: result,
    });
  } catch (error) {
    console.error("Erreur sauvegarde paramètres:", error);
    return NextResponse.json(
      { success: false, error: "Erreur lors de la sauvegarde des paramètres" },
      { status: 500 }
    );
  }
}
