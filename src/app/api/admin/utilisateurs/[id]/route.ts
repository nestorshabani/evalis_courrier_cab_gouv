// src/app/api/admin/utilisateurs/[id]/route.ts
import { authorizeApiRequest } from "@/middleware/authorization";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";
import bcrypt from "bcryptjs";
import { RoleUtilisateur } from "@prisma/client";

interface UpdateUserData {
  nom: string;
  prenom: string | null;
  email: string;
  telephone: string | null;
  role: RoleUtilisateur;
  coordinationId: string | null;
  estActif: boolean;
  motDePasse?: string;
}

// GET - Récupérer un utilisateur spécifique
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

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

    // Récupération de l'utilisateur
    const utilisateur = await prisma.utilisateur.findUnique({
      where: { id },
      select: {
        id: true,
        nom: true,
        prenom: true,
        email: true,
        telephone: true,
        role: true,
        estActif: true,
        derniereConnexion: true,
        dateCreation: true,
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
    });

    if (!utilisateur) {
      return NextResponse.json(
        { success: false, error: "Utilisateur non trouvé" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: utilisateur,
    });
  } catch (error: unknown) {
    console.error("Erreur API GET utilisateur:", error);

    await prisma.journalAudit.create({
      data: {
        action: "ERREUR_SERVEUR_GET_USER",
        entite: "Utilisateur",
        entiteId: id,
        utilisateurId: "unknown",
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent") || "unknown",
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

// PATCH - Modifier un utilisateur
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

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

    const currentUser = await AuthService.verifyToken(token);

    if (!currentUser || currentUser.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { success: false, error: "Accès non autorisé" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const {
      nom,
      prenom,
      email,
      telephone,
      role,
      coordinationId,
      motDePasse,
      estActif,
    } = body;

    // Validation des données
    if (!nom || !email || !role) {
      return NextResponse.json(
        { success: false, error: "Nom, email et rôle sont obligatoires" },
        { status: 400 }
      );
    }

    // Vérifier que l'utilisateur existe
    const utilisateurExistant = await prisma.utilisateur.findUnique({
      where: { id },
    });

    if (!utilisateurExistant) {
      return NextResponse.json(
        { success: false, error: "Utilisateur non trouvé" },
        { status: 404 }
      );
    }

    // Vérifier l'unicité de l'email
    if (email !== utilisateurExistant.email) {
      const emailExiste = await prisma.utilisateur.findUnique({
        where: { email },
      });

      if (emailExiste) {
        return NextResponse.json(
          { success: false, error: "Cet email est déjà utilisé" },
          { status: 400 }
        );
      }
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

    // Préparer les données de mise à jour
    const updateData: UpdateUserData = {
      nom,
      prenom: prenom || null,
      email,
      telephone: telephone || null,
      role: role as RoleUtilisateur,
      coordinationId: coordinationId || null,
      estActif,
    };

    // Hasher le mot de passe si fourni
    if (motDePasse) {
      if (motDePasse.length < 8) {
        return NextResponse.json(
          {
            success: false,
            error: "Le mot de passe doit contenir au moins 8 caractères",
          },
          { status: 400 }
        );
      }
      updateData.motDePasse = await bcrypt.hash(motDePasse, 12);
    }

    // Mettre à jour l'utilisateur
    const utilisateurModifie = await prisma.utilisateur.update({
      where: { id },
      data: updateData,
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
        action: "MODIFICATION_UTILISATEUR",
        entite: "Utilisateur",
        entiteId: id,
        utilisateurId: currentUser.id,
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent") || "unknown",
        reussi: true,
        messageErreur: null,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Utilisateur modifié avec succès",
      data: utilisateurModifie,
    });
  } catch (error: unknown) {
    console.error("Erreur API PATCH utilisateur:", error);

    await prisma.journalAudit.create({
      data: {
        action: "ERREUR_MODIFICATION_UTILISATEUR",
        entite: "Utilisateur",
        entiteId: id,
        utilisateurId: "unknown",
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent") || "unknown",
        reussi: false,
        messageErreur:
          error instanceof Error ? error.message : "Erreur inconnue",
      },
    });

    return NextResponse.json(
      {
        success: false,
        error: "Erreur lors de la modification de l'utilisateur",
      },
      { status: 500 }
    );
  }
}

// DELETE - Supprimer un utilisateur
// DELETE - Désactiver un utilisateur
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    console.log("🔍 API DELETE - Début pour utilisateur:", id);

    // AJOUT: Vérification par le middleware d'autorisation
    const authResponse = await authorizeApiRequest(request);
    if (authResponse) {
      console.log("❌ API DELETE - Middleware a bloqué:", authResponse.status);
      return authResponse;
    }

    // Vérification token
    const token = request.headers.get("authorization")?.replace("Bearer ", "");
    console.log("🔍 API DELETE - Token reçu:", token ? "OUI" : "NON");

    // CORRECTION : Vérifier que token n'est pas undefined
    if (!token) {
      console.log("❌ API DELETE - Token manquant");
      return NextResponse.json(
        { success: false, error: "Token manquant" },
        { status: 401 }
      );
    }

    const currentUser = await AuthService.verifyToken(token);
    console.log("🔍 API DELETE - Utilisateur connecté:", currentUser?.id);

    if (!currentUser || currentUser.role !== "SUPER_ADMIN") {
      console.log("❌ API DELETE - Pas SUPER_ADMIN");
      return NextResponse.json(
        { success: false, error: "Accès non autorisé" },
        { status: 403 }
      );
    }

    // Empêcher la suppression de soi-même
    if (currentUser.id === id) {
      console.log("❌ API DELETE - Tentative auto-suppression");
      return NextResponse.json(
        {
          success: false,
          error: "Vous ne pouvez pas désactiver votre propre compte",
        },
        { status: 400 }
      );
    }

    // Vérifier que l'utilisateur existe
    console.log("🔍 API DELETE - Recherche utilisateur:", id);
    const utilisateur = await prisma.utilisateur.findUnique({
      where: { id },
    });

    console.log(
      "🔍 API DELETE - Utilisateur trouvé:",
      utilisateur ? "OUI" : "NON"
    );

    if (!utilisateur) {
      console.log("❌ API DELETE - Utilisateur non trouvé en base");
      return NextResponse.json(
        { success: false, error: "Utilisateur non trouvé" },
        { status: 404 }
      );
    }

    // DEBUG: Afficher les détails de l'utilisateur
    console.log("🔍 API DELETE - Détails utilisateur:", {
      id: utilisateur.id,
      email: utilisateur.email,
      nom: utilisateur.nom,
      coordinationId: utilisateur.coordinationId,
    });

    // MODIFICATION : Désactiver l'utilisateur au lieu de le supprimer
    console.log("✅ API DELETE - Désactivation en cours...");
    const utilisateurDesactive = await prisma.utilisateur.update({
      where: { id },
      data: {
        estActif: false,
        email: `desactive_${Date.now()}_${utilisateur.email}`, // Évite les conflits d'email
        coordinationId: null, // Libère la coordination si responsable
      },
      select: {
        id: true,
        email: true,
        nom: true,
        estActif: true,
      },
    });

    console.log("✅ API DELETE - Désactivation réussie:", utilisateurDesactive);

    // Journalisation
    console.log("✅ API DELETE - Journalisation en cours...");
    await prisma.journalAudit.create({
      data: {
        action: "DESACTIVATION_UTILISATEUR",
        entite: "Utilisateur",
        entiteId: id,
        utilisateurId: currentUser.id,
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent") || "unknown",
        reussi: true,
        messageErreur: null,
      },
    });
    console.log("✅ API DELETE - Journalisation réussie");

    console.log("✅ API DELETE - Retour réponse JSON...");
    const response = NextResponse.json({
      success: true,
      message: "Utilisateur désactivé avec succès",
      data: utilisateurDesactive,
    });
    console.log("✅ API DELETE - Réponse créée");

    return response;
  } catch (error: unknown) {
    console.error("❌ API DELETE - Erreur DÉTAILLÉE:");
    console.error("❌ API DELETE - Type:", typeof error);
    console.error(
      "❌ API DELETE - Message:",
      error instanceof Error ? error.message : error
    );
    console.error(
      "❌ API DELETE - Stack:",
      error instanceof Error ? error.stack : "No stack"
    );
    console.error("❌ API DELETE - Erreur complète:", error);

    // Essayer de journaliser l'erreur
    try {
      console.log("❌ API DELETE - Tentative de journalisation d'erreur...");
      await prisma.journalAudit.create({
        data: {
          action: "ERREUR_DESACTIVATION_UTILISATEUR",
          entite: "Utilisateur",
          entiteId: id,
          utilisateurId: "unknown",
          adresseIP: request.headers.get("x-forwarded-for") || "unknown",
          agentUtilisateur: request.headers.get("user-agent") || "unknown",
          reussi: false,
          messageErreur:
            error instanceof Error ? error.message : "Erreur inconnue",
        },
      });
      console.log("❌ API DELETE - Journalisation d'erreur réussie");
    } catch (journalError) {
      console.error("❌ API DELETE - Échec journalisation:", journalError);
    }

    // Retourner une réponse d'erreur simple
    const errorResponse = NextResponse.json(
      {
        success: false,
        error: "Erreur lors de la désactivation de l'utilisateur",
        details: error instanceof Error ? error.message : "Erreur inconnue",
      },
      { status: 500 }
    );
    console.log(" API DELETE - Réponse d'erreur créée");

    return errorResponse;
  }
}

// Méthode non autorisée
export async function PUT() {
  return NextResponse.json(
    { success: false, error: "Méthode non autorisée" },
    { status: 405 }
  );
}
