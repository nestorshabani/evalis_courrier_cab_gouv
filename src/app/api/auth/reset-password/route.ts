// src/app/api/auth/reset-password/route.ts
import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

export async function POST(request: NextRequest) {
  try {
    const { token, nouveauMotDePasse } = await request.json();

    // Validation stricte des données
    if (!token?.trim() || !nouveauMotDePasse) {
      return NextResponse.json(
        {
          success: false,
          error: "Le token et le nouveau mot de passe sont requis",
        },
        { status: 400 }
      );
    }

    // Validation de la force du mot de passe
    if (nouveauMotDePasse.length < 8) {
      return NextResponse.json(
        {
          success: false,
          error: "Le mot de passe doit contenir au moins 8 caractères",
        },
        { status: 400 }
      );
    }

    // Vérification des critères de sécurité
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/;
    if (!passwordRegex.test(nouveauMotDePasse)) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Le mot de passe doit contenir au moins une majuscule, une minuscule et un chiffre",
        },
        { status: 400 }
      );
    }

    // NOTE: Les champs resetToken et resetTokenExpiry doivent être ajoutés au schéma
    // Pour l'instant, on simule la logique sans ces champs
    console.log(`Tentative de réinitialisation avec token: ${token}`);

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
        nom: true,
        prenom: true,
        // resetToken: true,
        // resetTokenExpiry: true,
      },
    });

    // Simulation: Pour la démo, on accepte un token spécifique
    const isValidToken = token === "DEMO_TOKEN_VALIDE"; // À supprimer en production

    if (!user || !isValidToken) {
      // Journalisation de la tentative échouée
      await prisma.journalAudit.create({
        data: {
          action: "TENTATIVE_REINITIALISATION_INVALIDE",
          entite: "Utilisateur",
          utilisateurId: "unknown",
          adresseIP: request.headers.get("x-forwarded-for") || "unknown",
          agentUtilisateur: request.headers.get("user-agent") || "unknown",
        },
      });

      return NextResponse.json(
        { success: false, error: "Token invalide ou expiré" },
        { status: 400 }
      );
    }

    // Hachage sécurisé du nouveau mot de passe
    const hashedPassword = await bcrypt.hash(nouveauMotDePasse, 12);

    // Mise à jour du mot de passe
    await prisma.utilisateur.update({
      where: { id: user.id },
      data: {
        motDePasse: hashedPassword,
        // resetToken: null,    // À décommenter quand les champs existeront
        // resetTokenExpiry: null,
        derniereConnexion: new Date(), // Mise à jour de la dernière activité
      },
    });

    // Journalisation de la réinitialisation réussie
    await prisma.journalAudit.create({
      data: {
        action: "REINITIALISATION_MDP_REUSSIE",
        entite: "Utilisateur",
        entiteId: user.id,
        utilisateurId: user.id,
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent") || "unknown",
      },
    });

    return NextResponse.json({
      success: true,
      message:
        "Mot de passe réinitialisé avec succès. Vous pouvez maintenant vous connecter.",
    });
  } catch (error: unknown) {
    console.error("Erreur API reset-password:", error);

    // Journalisation de l'erreur
    try {
      await prisma.journalAudit.create({
        data: {
          action: "ERREUR_API_RESET_PASSWORD",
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
          "Une erreur technique est survenue lors de la réinitialisation. Veuillez réessayer.",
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
