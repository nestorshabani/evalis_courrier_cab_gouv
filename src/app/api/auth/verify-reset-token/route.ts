// src/app/api/auth/verify-reset-token/route.ts
import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get("token");

    // Validation du token
    if (!token?.trim()) {
      return NextResponse.json({
        valid: false,
        error: "Token manquant ou invalide",
      });
    }

    // NOTE: Les champs resetToken et resetTokenExpiry doivent être ajoutés au schéma
    // Pour l'instant, on simule la logique

    // Simulation: Pour la démo, on accepte un token spécifique
    const isValidToken = token === "DEMO_TOKEN_VALIDE"; // À supprimer en production

    // Recherche de l'utilisateur (simulation - à adapter quand les champs existeront)
    const user = await prisma.utilisateur.findFirst({
      where: {
        // resetToken: token,
        // resetTokenExpiry: { gt: new Date() },
        estActif: true,
      },
      select: {
        id: true,
        email: true,
        // resetTokenExpiry: true
      },
    });

    const isValid = !!user && isValidToken;

    // Journalisation de la vérification
    await prisma.journalAudit.create({
      data: {
        action: "VERIFICATION_TOKEN_REINITIALISATION",
        entite: "Utilisateur",
        entiteId: user?.id || null,
        utilisateurId: user?.id || "unknown",
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent") || "unknown",
      },
    });

    if (isValid) {
      return NextResponse.json({
        valid: true,
        message: "Token valide",
      });
    } else {
      return NextResponse.json({
        valid: false,
        error: "Token invalide ou expiré",
      });
    }
  } catch (error: unknown) {
    console.error("Erreur API verify-reset-token:", error);

    // Journalisation de l'erreur
    try {
      await prisma.journalAudit.create({
        data: {
          action: "ERREUR_VERIFICATION_TOKEN",
          entite: "Système",
          utilisateurId: "unknown",
          adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        },
      });
    } catch (auditError) {
      console.error("Erreur journalisation:", auditError);
    }

    return NextResponse.json({
      valid: false,
      error: "Erreur lors de la vérification du token",
    });
  } finally {
    await prisma.$disconnect();
  }
}

// Empêcher les méthodes non autorisées
export async function POST() {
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

// Comme pour les autres APIs de réinitialisation, les champs resetToken et resetTokenExpiry doivent être ajoutés au schéma Prisma pour une implémentation complète.
