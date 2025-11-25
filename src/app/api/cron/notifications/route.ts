// src/app/api/cron/notifications/route.ts
import { NextRequest, NextResponse } from "next/server";
import { NotificationService } from "@/lib/notifications";

export async function GET(request: NextRequest) {
  try {
    // Vérifier la clé API pour la sécurité
    const apiKey = request.headers.get("x-api-key");
    if (apiKey !== process.env.CRON_API_KEY) {
      return NextResponse.json(
        { success: false, error: "Non autorisé" },
        { status: 401 }
      );
    }

    // Vérifier les retards
    await NotificationService.checkRetardsAttribution();
    await NotificationService.checkRetardsTraitement();

    return NextResponse.json({
      success: true,
      message: "Vérification des notifications terminée",
    });
  } catch (error) {
    console.error("Erreur cron notifications:", error);
    return NextResponse.json(
      { success: false, error: "Erreur lors de la vérification" },
      { status: 500 }
    );
  }
}
