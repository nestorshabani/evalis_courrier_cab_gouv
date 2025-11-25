//src/app/api/notifications/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";

export async function GET(
  request: NextRequest,
  {}: { params: Promise<unknown> }
) {
  try {
    // Vérification d'authentification avec votre système JWT
    const user = await AuthService.getCurrentUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    // Récupérer les notifications avec plus de détails
    const notifications = await prisma.notification.findMany({
      where: {
        utilisateurId: user.id,
      },
      include: {
        dossier: {
          select: {
            id: true,
            numero: true,
            objet: true,
            statut: true,
          },
        },
        courrier: {
          select: {
            id: true,
            numero: true,
            objet: true,
            statut: true,
          },
        },
        evenement: {
          select: {
            id: true,
            titre: true,
            dateDebut: true,
            typeEvenement: true,
          },
        },
      },
      orderBy: {
        dateCreation: "desc",
      },
      take: 50,
    });

    // Compter les notifications non lues
    const countNonLues = await prisma.notification.count({
      where: {
        utilisateurId: user.id,
        estLue: false,
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        notifications,
        countNonLues,
        total: notifications.length,
      },
    });
  } catch (error) {
    console.error("Erreur API notifications:", error);

    try {
      await prisma.journalAudit.create({
        data: {
          action: "ERREUR_RECUPERATION_NOTIFICATIONS",
          entite: "Notification",
          entiteId: "system",
          utilisateurId: "unknown",
          adresseIP: request.headers.get("x-forwarded-for") || "unknown",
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
      { success: false, error: "Erreur serveur" },
      { status: 500 }
    );
  }
}

// ✅ CORRECTION : Préfixer params avec _ pour indiquer qu'il est intentionnellement non utilisé
export async function PATCH(
  request: NextRequest,
  { params: _params }: { params: Promise<unknown> } // ✅ _params pour éviter l'erreur unused
) {
  try {
    const user = await AuthService.getCurrentUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const body = await request.json();
    const { notificationId } = body;

    if (!notificationId) {
      return NextResponse.json(
        { success: false, error: "ID de notification manquant" },
        { status: 400 }
      );
    }

    const notification = await prisma.notification.findFirst({
      where: {
        id: notificationId,
        utilisateurId: user.id,
      },
    });

    if (!notification) {
      return NextResponse.json(
        { success: false, error: "Notification non trouvée" },
        { status: 404 }
      );
    }

    const notificationModifiee = await prisma.notification.update({
      where: { id: notificationId },
      data: {
        estLue: true,
        dateLecture: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      data: notificationModifiee,
      message: "Notification marquée comme lue",
    });
  } catch (error) {
    console.error("Erreur API marquer notification lue:", error);
    return NextResponse.json(
      { success: false, error: "Erreur serveur" },
      { status: 500 }
    );
  }
}

// ✅ CORRECTION : Préfixer params avec _
export async function PUT(
  request: NextRequest,
  { params: _params }: { params: Promise<unknown> } // ✅ _params pour éviter l'erreur unused
) {
  try {
    const user = await AuthService.getCurrentUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const result = await prisma.notification.updateMany({
      where: {
        utilisateurId: user.id,
        estLue: false,
      },
      data: {
        estLue: true,
        dateLecture: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      data: { count: result.count },
      message: `${result.count} notification(s) marquée(s) comme lue(s)`,
    });
  } catch (error) {
    console.error("Erreur API marquer toutes notifications lues:", error);
    return NextResponse.json(
      { success: false, error: "Erreur serveur" },
      { status: 500 }
    );
  }
}
