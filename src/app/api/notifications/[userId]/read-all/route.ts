import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    // Vérification d'authentification avec votre système JWT
    const user = await AuthService.getCurrentUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    // Vérifier que l'utilisateur peut marquer ses propres notifications
    if (
      user.id !== (await params).userId &&
      user.role !== "SUPER_ADMIN" &&
      user.role !== "DIRECTEUR_CABINET"
    ) {
      return NextResponse.json(
        { error: "Accès non autorisé" },
        { status: 403 }
      );
    }

    await prisma.notification.updateMany({
      where: {
        utilisateurId: (await params).userId,
        estLue: false,
      },
      data: {
        estLue: true,
        dateLecture: new Date(),
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erreur API marquer toutes notifications lues:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
