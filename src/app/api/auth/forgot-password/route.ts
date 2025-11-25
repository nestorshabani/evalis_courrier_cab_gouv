// src/app/api/auth/forgot-password/route.ts
import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { sendPasswordResetEmail } from "@/lib/email";
import { generateSecureToken } from "@/lib/utils";

const prisma = new PrismaClient();

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    // Validation stricte
    if (!email?.trim()) {
      return NextResponse.json(
        { success: false, error: "L'adresse email est requise" },
        { status: 400 }
      );
    }

    const cleanEmail = email.toLowerCase().trim();

    // Validation format email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return NextResponse.json(
        { success: false, error: "Format d'email invalide" },
        { status: 400 }
      );
    }

    // Recherche de l'utilisateur avec champs cohérents
    const user = await prisma.utilisateur.findUnique({
      where: { email: cleanEmail },
      select: {
        id: true,
        email: true,
        nom: true,
        prenom: true,
        estActif: true,
      },
    });

    // Journalisation de la tentative
    await prisma.journalAudit.create({
      data: {
        action: "DEMANDE_REINITIALISATION_MDP",
        entite: "Utilisateur",
        entiteId: user?.id || null,
        utilisateurId: user?.id || "unknown",
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent") || "unknown",
      },
    });

    // Ne pas révéler si l'email existe ou non (sécurité)
    if (!user || !user.estActif) {
      // Délai artificiel pour prévenir les attaques temporelles
      await new Promise((resolve) =>
        setTimeout(resolve, 800 + Math.random() * 400)
      );

      return NextResponse.json({
        success: true,
        message:
          "Si cet email existe dans notre système, un lien de réinitialisation vous a été envoyé.",
      });
    }

    // Génération du token sécurisé
    const resetToken = generateSecureToken(32);
    const tokenExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 heure

    // NOTE: Nous devons AJOUTER ces champs à notre schéma Prisma
    // Pour l'instant, on simule l'envoi d'email sans stockage
    console.log(`Token de réinitialisation pour ${user.email}: ${resetToken}`);
    console.log(`Expire le: ${tokenExpiry}`);

    // Envoi de l'email de réinitialisation
    const emailSent = await sendPasswordResetEmail(user.email, resetToken);

    // Journalisation du résultat
    await prisma.journalAudit.create({
      data: {
        action: emailSent
          ? "EMAIL_REINITIALISATION_ENVOYE"
          : "ERREUR_ENVOI_EMAIL",
        entite: "Utilisateur",
        entiteId: user.id,
        utilisateurId: user.id,
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
      },
    });

    if (emailSent) {
      return NextResponse.json({
        success: true,
        message:
          "Si cet email existe dans notre système, un lien de réinitialisation vous a été envoyé.",
      });
    } else {
      return NextResponse.json(
        {
          success: false,
          error:
            "Erreur lors de l'envoi de l'email de réinitialisation. Veuillez réessayer.",
        },
        { status: 500 }
      );
    }
  } catch (error: unknown) {
    console.error("Erreur API forgot-password:", error);

    // Journalisation de l'erreur
    try {
      await prisma.journalAudit.create({
        data: {
          action: "ERREUR_API_REINITIALISATION",
          entite: "Système",
          utilisateurId: "unknown",
          adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        },
      });
    } catch (auditError) {
      console.error("Erreur journalisation:", auditError);
    }

    return NextResponse.json(
      {
        success: false,
        error:
          "Une erreur technique est survenue. Veuillez réessayer ultérieurement.",
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}

// Empêcher les méthodes non autorisées
export async function GET() {
  return NextResponse.json(
    {
      success: false,
      error: "Méthode non autorisée",
    },
    { status: 405 }
  );
}

export async function PUT() {
  return NextResponse.json(
    {
      success: false,
      error: "Méthode non autorisée",
    },
    { status: 405 }
  );
}

export async function DELETE() {
  return NextResponse.json(
    {
      success: false,
      error: "Méthode non autorisée",
    },
    { status: 405 }
  );
}
