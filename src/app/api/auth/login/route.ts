// src/app/api/auth/login/route.ts
import { NextRequest, NextResponse } from "next/server";
import { AuthService } from "@/lib/auth";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // VALIDATION STRICTE DES DONNÉES
    if (!body.email?.trim() || !body.motDePasse) {
      return NextResponse.json(
        {
          success: false,
          error: "L'email et le mot de passe sont requis",
        },
        { status: 400 }
      );
    }

    const email = body.email.trim().toLowerCase();

    // VÉRIFICATION DES CREDENTIALS
    const result = await AuthService.verifyCredentials({
      email,
      motDePasse: body.motDePasse,
    });

    // JOURNALISATION DE LA TENTATIVE
    await prisma.journalAudit.create({
      data: {
        action: "TENTATIVE_CONNEXION",
        entite: "Utilisateur",
        entiteId: result.user?.id || null,
        utilisateurId: result.user?.id || "unknown",
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent") || "unknown",
        reussi: result.success,
        messageErreur: result.error || null,
      },
    });

    if (result.success && result.user && result.token) {
      // COOKIE HTTP-ONLY POUR SÉCURITÉ
      const cookieStore = await cookies();
      cookieStore.set("auth-token", result.token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 60 * 60 * 2, // 2 heures
        path: "/",
      });

      // RÉCUPÉRATION DES DONNÉES COMPLÈTES
      const userWithDetails = await prisma.utilisateur.findUnique({
        where: { id: result.user.id },
        select: {
          id: true,
          email: true,
          nom: true,
          prenom: true,
          telephone: true,
          role: true,
          coordinationId: true,
          estActif: true,
          coordination: {
            select: {
              id: true,
              nom: true,
              description: true,
            },
          },
        },
      });

      if (!userWithDetails) {
        throw new Error("Utilisateur non trouvé après authentification");
      }

      if (!userWithDetails.estActif) {
        await prisma.journalAudit.create({
          data: {
            action: "CONNEXION_COMPTE_INACTIF",
            entite: "Utilisateur",
            entiteId: userWithDetails.id,
            utilisateurId: userWithDetails.id,
            adresseIP: request.headers.get("x-forwarded-for") || "unknown",
            agentUtilisateur: request.headers.get("user-agent") || "unknown",
            reussi: false,
            messageErreur: "Compte désactivé",
          },
        });

        return NextResponse.json(
          {
            success: false,
            error:
              "Votre compte a été désactivé. Veuillez contacte l'administrateur.",
          },
          { status: 403 }
        );
      }

      // MISE À JOUR DERNIÈRE CONNEXION
      await prisma.utilisateur.update({
        where: { id: userWithDetails.id },
        data: { derniereConnexion: new Date() },
      });

      // JOURNALISATION SUCCÈS
      await prisma.journalAudit.create({
        data: {
          action: "CONNEXION_REUSSIE",
          entite: "Utilisateur",
          entiteId: userWithDetails.id,
          utilisateurId: userWithDetails.id,
          adresseIP: request.headers.get("x-forwarded-for") || "unknown",
          agentUtilisateur: request.headers.get("user-agent") || "unknown",
          reussi: true,
        },
      });

      // INCLURE TOKEN DANS LA RÉPONSE POUR LOCALSTORAGE
      const response = NextResponse.json({
        success: true,
        user: {
          id: userWithDetails.id,
          email: userWithDetails.email,
          nom: userWithDetails.nom,
          prenom: userWithDetails.prenom,
          role: userWithDetails.role,
          coordinationId: userWithDetails.coordinationId,
          telephone: userWithDetails.telephone,
          coordination: userWithDetails.coordination,
          estActif: userWithDetails.estActif,
        },
        token: result.token, // ESSENTIEL POUR LOCALSTORAGE
        message: "Authentification réussie",
      });

      response.headers.set("x-auth-token", result.token);

      return response;
    } else {
      // JOURNALISATION ÉCHEC
      await prisma.journalAudit.create({
        data: {
          action: "CONNEXION_ECHOUEE",
          entite: "Utilisateur",
          entiteId: null,
          utilisateurId: "unknown",
          adresseIP: request.headers.get("x-forwarded-for") || "unknown",
          agentUtilisateur: request.headers.get("user-agent") || "unknown",
          reussi: false,
          messageErreur: result.error || "Identifiants invalides",
        },
      });

      return NextResponse.json(
        {
          success: false,
          error: result.error || "Identifiants invalides",
          remainingAttempts: result.remainingAttempts,
        },
        { status: 401 }
      );
    }
  } catch (error: unknown) {
    console.error("Erreur API login:", error);

    try {
      await prisma.journalAudit.create({
        data: {
          action: "ERREUR_SERVEUR_LOGIN",
          entite: "Système",
          entiteId: null,
          utilisateurId: "unknown",
          adresseIP: request.headers.get("x-forwarded-for") || "unknown",
          agentUtilisateur: request.headers.get("user-agent") || "unknown",
          reussi: false,
          messageErreur:
            error instanceof Error ? error.message : "Erreur inconnue",
        },
      });
    } catch (auditError) {
      console.error("Erreur journalisation:", auditError);
    }

    return NextResponse.json(
      {
        success: false,
        error: "Erreur interne du serveur",
      },
      { status: 500 }
    );
  }
}

// MÉTHODES NON AUTORISÉES
export async function GET() {
  return NextResponse.json(
    { success: false, error: "Méthode non autorisée" },
    { status: 405 }
  );
}

export async function PUT() {
  return NextResponse.json(
    { success: false, error: "Méthode non autorisée" },
    { status: 405 }
  );
}

export async function DELETE() {
  return NextResponse.json(
    { success: false, error: "Méthode non autorisée" },
    { status: 405 }
  );
}

export async function PATCH() {
  return NextResponse.json(
    { success: false, error: "Méthode non autorisée" },
    { status: 405 }
  );
}
