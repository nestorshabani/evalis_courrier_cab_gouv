// src/app/api/admin/utilisateurs/route.ts
import { authorizeApiRequest } from "@/middleware/authorization";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";
import { Prisma, RoleUtilisateur } from "@prisma/client";

// GET - Récupérer la liste des utilisateurs avec filtres optionnels
export async function GET(request: NextRequest) {
  try {
    // AJOUT: Vérification par le middleware d'autorisation
    const authResponse = await authorizeApiRequest(request);
    if (authResponse) return authResponse;

    // Vérification token avec VOTRE système
    const token = request.headers.get("authorization")?.replace("Bearer ", "");

    if (!token) {
      return NextResponse.json(
        { success: false, error: "Token manquant" },
        { status: 401 }
      );
    }

    const user = await AuthService.verifyToken(token);

    if (!user || user.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { success: false, error: "Accès non autorisé" },
        { status: 403 }
      );
    }

    // Récupération des paramètres de filtrage
    const { searchParams } = new URL(request.url);
    const roles = searchParams.get("roles");
    const coordinationId = searchParams.get("coordinationId");
    const estActif = searchParams.get("estActif");

    const where: Prisma.UtilisateurWhereInput = {};

    // Filtre par rôles
    if (roles) {
      const rolesArray = roles.split(",").map((role) => role.trim());
      const rolesValides: RoleUtilisateur[] = [];

      rolesArray.forEach((role) => {
        if (Object.values(RoleUtilisateur).includes(role as RoleUtilisateur)) {
          rolesValides.push(role as RoleUtilisateur);
        }
      });

      if (rolesValides.length > 0) {
        where.role = { in: rolesValides };
      }
    }

    // Filtre par coordination
    if (coordinationId) {
      where.coordinationId = coordinationId;
    }

    if (estActif !== null) {
      where.estActif = estActif === "true";
    } else {
      // PAR DÉFAUT, on ne montre que les utilisateurs actifs
      where.estActif = true;
    }

    // Récupération des utilisateurs avec filtres
    const utilisateurs = await prisma.utilisateur.findMany({
      where,
      select: {
        id: true,
        nom: true,
        prenom: true,
        email: true,
        telephone: true,
        role: true,
        estActif: true,
        derniereConnexion: true,
        coordination: {
          select: {
            id: true,
            nom: true,
          },
        },
        coordinationsResponsable: {
          select: {
            id: true,
            nom: true,
          },
        },
      },
      orderBy: { dateCreation: "desc" },
    });

    return NextResponse.json({
      success: true,
      data: utilisateurs,
      count: utilisateurs.length,
    });
  } catch (error: unknown) {
    console.error("Erreur API GET utilisateurs:", error);

    await prisma.journalAudit.create({
      data: {
        action: "ERREUR_SERVEUR_GET_USERS",
        entite: "Système",
        entiteId: null,
        utilisateurId: "unknown",
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent"),
        reussi: false,
        messageErreur:
          error instanceof Error ? error.message : "Erreur inconnue",
      },
    });

    return NextResponse.json(
      { success: false, error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}

// POST - Créer un nouvel utilisateur
export async function POST(request: NextRequest) {
  try {
    // AJOUT: Vérification par le middleware d'autorisation
    const authResponse = await authorizeApiRequest(request);
    if (authResponse) return authResponse;

    // Vérification token
    const token = request.headers.get("authorization")?.replace("Bearer ", "");

    if (!token) {
      return NextResponse.json(
        { success: false, error: "Token manquant" },
        { status: 401 }
      );
    }

    const user = await AuthService.verifyToken(token);

    if (!user || user.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { success: false, error: "Accès non autorisé" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { nom, prenom, email, telephone, role, coordinationId, motDePasse } =
      body;

    // Validation des données
    if (!nom || !email || !role || !motDePasse) {
      return NextResponse.json(
        {
          success: false,
          error: "Tous les champs obligatoires doivent être remplis",
        },
        { status: 400 }
      );
    }

    // Vérifier l'unicité de l'email
    const emailExiste = await prisma.utilisateur.findUnique({
      where: { email },
    });

    if (emailExiste) {
      return NextResponse.json(
        { success: false, error: "Cet email est déjà utilisé" },
        { status: 400 }
      );
    }

    // Vérifier que la coordination existe si spécifiée
    if (coordinationId) {
      const coordinationExiste = await prisma.coordination.findUnique({
        where: { id: coordinationId },
      });

      if (!coordinationExiste) {
        return NextResponse.json(
          { success: false, error: "Coordination non trouvée" },
          { status: 404 }
        );
      }
    }

    // Hasher le mot de passe
    const bcrypt = await import("bcryptjs");
    const motDePasseHash = await bcrypt.hash(motDePasse, 12);

    // Créer l'utilisateur
    const nouvelUtilisateur = await prisma.utilisateur.create({
      data: {
        nom,
        prenom,
        email,
        telephone,
        role,
        coordinationId,
        motDePasse: motDePasseHash,
        estActif: true,
      },
      select: {
        id: true,
        nom: true,
        prenom: true,
        email: true,
        telephone: true,
        role: true,
        estActif: true,
        coordination: {
          select: {
            id: true,
            nom: true,
          },
        },
      },
    });

    // Journalisation
    await prisma.journalAudit.create({
      data: {
        action: "CREATION_UTILISATEUR",
        entite: "Utilisateur",
        entiteId: nouvelUtilisateur.id,
        utilisateurId: user.id,
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent"),
        reussi: true,
        messageErreur: null,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Utilisateur créé avec succès",
      data: nouvelUtilisateur,
    });
  } catch (error: unknown) {
    console.error("Erreur API POST utilisateurs:", error);

    await prisma.journalAudit.create({
      data: {
        action: "ERREUR_CREATION_UTILISATEUR",
        entite: "Système",
        entiteId: null,
        utilisateurId: "unknown",
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent"),
        reussi: false,
        messageErreur:
          error instanceof Error ? error.message : "Erreur inconnue",
      },
    });

    return NextResponse.json(
      { success: false, error: "Erreur lors de la création de l'utilisateur" },
      { status: 500 }
    );
  }
}

// PATCH - Mise à jour des affectations en lot
export async function PATCH(request: NextRequest) {
  try {
    // AJOUT: Vérification par le middleware d'autorisation
    const authResponse = await authorizeApiRequest(request);
    if (authResponse) return authResponse;

    // Vérification token avec VOTRE système
    const token = request.headers.get("authorization")?.replace("Bearer ", "");

    if (!token) {
      return NextResponse.json(
        { success: false, error: "Token manquant" },
        { status: 401 }
      );
    }

    const user = await AuthService.verifyToken(token);

    if (!user || user.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { success: false, error: "Accès non autorisé" },
        { status: 403 }
      );
    }

    const { updates } = await request.json();

    if (!Array.isArray(updates)) {
      return NextResponse.json(
        { success: false, error: "Format de données invalide" },
        { status: 400 }
      );
    }

    // Validation des données
    for (const update of updates) {
      if (!update.userId || typeof update.coordinationId !== "string") {
        return NextResponse.json(
          { success: false, error: "Données de mise à jour invalides" },
          { status: 400 }
        );
      }

      // Vérifier que la coordination existe si elle est spécifiée
      if (update.coordinationId && update.coordinationId !== "NULL") {
        const coordinationExists = await prisma.coordination.findUnique({
          where: { id: update.coordinationId },
        });

        if (!coordinationExists) {
          return NextResponse.json(
            {
              success: false,
              error: `Coordination ${update.coordinationId} non trouvée`,
            },
            { status: 404 }
          );
        }
      }
    }

    // Exécuter les mises à jour en transaction
    const result = await prisma.$transaction(
      updates.map((update: { userId: string; coordinationId: string | null }) =>
        prisma.utilisateur.update({
          where: { id: update.userId },
          data: {
            coordinationId:
              update.coordinationId === "NULL" ? null : update.coordinationId,
          },
          select: {
            id: true,
            nom: true,
            prenom: true,
            email: true,
            coordination: {
              select: {
                id: true,
                nom: true,
              },
            },
          },
        })
      )
    );

    // Journalisation de l'action
    await prisma.journalAudit.create({
      data: {
        action: "BATCH_AFFECTATION_USERS",
        entite: "Utilisateur",
        entiteId: null,
        utilisateurId: user.id,
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent"),
        reussi: true,
        messageErreur: null,
      },
    });

    return NextResponse.json({
      success: true,
      message: `${updates.length} affectation(s) mise(s) à jour avec succès`,
      data: result,
    });
  } catch (error: unknown) {
    console.error("Erreur API PATCH utilisateurs:", error);

    await prisma.journalAudit.create({
      data: {
        action: "ERREUR_SERVEUR_PATCH_USERS",
        entite: "Système",
        entiteId: null,
        utilisateurId: "unknown",
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent"),
        reussi: false,
        messageErreur:
          error instanceof Error ? error.message : "Erreur inconnue",
      },
    });

    return NextResponse.json(
      {
        success: false,
        error: "Erreur lors de la mise à jour des affectations",
      },
      { status: 500 }
    );
  }
}

// Méthodes non autorisées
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
