import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    // Vérification d'authentification avec votre système JWT
    const user = await AuthService.getCurrentUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const userId = (await params).userId;

    // ✅ CORRECTION : Autoriser l'utilisateur à accéder à SES propres notifications
    // et les rôles de supervision à accéder à toutes les notifications
    const peutAcceder =
      user.id === userId ||
      user.role === "SUPER_ADMIN" ||
      user.role === "DIRECTEUR_CABINET";

    if (!peutAcceder) {
      return NextResponse.json(
        { error: "Accès non autorisé" },
        { status: 403 }
      );
    }

    const count = await prisma.notification.count({
      where: {
        utilisateurId: userId,
        estLue: false,
      },
    });

    return NextResponse.json({ count });
  } catch (error) {
    console.error("Erreur API count notifications:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
