// src/app/api/coordinations/route.ts
import { authorizeApiRequest } from "@/middleware/authorization";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";
import { PerformanceService } from "@/lib/performance";

export async function GET(request: NextRequest) {
  try {
    const authResponse = await authorizeApiRequest(request);
    if (authResponse) return authResponse;

    const token = request.headers.get("authorization")?.replace("Bearer ", "");

    console.log("=== 🚨 DEBUG COORDINATIONS API GET ===");
    console.log("🔐 Token présent:", !!token);
    console.log(
      "📨 Headers authorization:",
      request.headers.get("authorization")
    );

    if (!token) {
      console.log("❌ ERREUR: Token manquant");
      return NextResponse.json(
        { success: false, error: "Token manquant" },
        { status: 401 }
      );
    }

    const user = await AuthService.verifyToken(token);

    // DEBUG USER
    console.log(
      "👤 User après vérification:",
      user ? `${user.email} (${user.role})` : "NULL"
    );
    console.log("🔍 Rôle exact:", user?.role);
    console.log("🎯 Est Super Admin?:", user?.role === "SUPER_ADMIN");

    if (!user) {
      console.log("❌ ERREUR: Token invalide");
      return NextResponse.json(
        { success: false, error: "Token invalide" },
        { status: 401 }
      );
    }

    // ✅ TOUS les utilisateurs authentifiés peuvent VOIR les coordinations
    console.log(
      `✅ Accès coordinations AUTORISÉ pour: ${user.email} (${user.role})`
    );

    // Récupération des coordinations - CORRECTION : Inclure la relation responsable
    const coordinations = await prisma.coordination.findMany({
      select: {
        id: true,
        nom: true,
        description: true,
        responsableId: true, // AJOUT: Inclure l'ID du responsable
        email: true,
        telephone: true,
        couleur: true,
        ordreAffichage: true,
        dateCreation: true,
        dateMiseAJour: true,
        // AJOUT: Inclure les données du responsable via relation
        responsable: {
          select: {
            id: true,
            nom: true,
            prenom: true,
            email: true,
            role: true,
            telephone: true,
          },
        },
        _count: {
          select: {
            utilisateurs: true,
            dossiers: {
              where: {
                statut: {
                  in: [
                    "ATTENTE_ATTRIBUTION",
                    "ATTRIBUE",
                    "EN_TRAITEMENT",
                    "EN_VALIDATION",
                  ],
                },
              },
            },
          },
        },
        utilisateurs: {
          select: {
            id: true,
            nom: true,
            prenom: true,
            email: true,
            role: true,
          },
        },
      },
      orderBy: { ordreAffichage: "asc" },
    });

    // Calcul des performances
    const coordinationsAvecStats = await Promise.all(
      coordinations.map(async (coord) => {
        const metrics =
          await PerformanceService.calculerPerformanceCoordination(coord.id);

        return {
          id: coord.id,
          nom: coord.nom,
          description: coord.description,
          responsableId: coord.responsableId,
          responsable: coord.responsable,
          email: coord.email,
          telephone: coord.telephone,
          nombreMembres: coord._count.utilisateurs,
          dossiersActifs: coord._count.dossiers,
          performance: metrics.performance,
          dateCreation: coord.dateCreation,
          estActive: true,
          couleur: coord.couleur,
          ordreAffichage: coord.ordreAffichage,
          membres: coord.utilisateurs,
          metrics,
        };
      })
    );

    console.log(
      `✅ SUCCÈS: ${coordinationsAvecStats.length} coordinations retournées`
    );
    return NextResponse.json({
      success: true,
      data: coordinationsAvecStats,
    });
  } catch (error: unknown) {
    console.error("❌ ERREUR API GET coordinations:", error);
    return NextResponse.json(
      { success: false, error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}

// POST - Créer une nouvelle coordination (SUPER ADMIN SEULEMENT)
export async function POST(request: NextRequest) {
  try {
    // AJOUT: Vérification par le middleware d'autorisation
    const authResponse = await authorizeApiRequest(request);
    if (authResponse) return authResponse;

    const token = request.headers.get("authorization")?.replace("Bearer ", "");

    if (!token) {
      return NextResponse.json(
        { success: false, error: "Token manquant" },
        { status: 401 }
      );
    }

    const currentUser = await AuthService.verifyToken(token);

    if (!currentUser) {
      return NextResponse.json(
        { success: false, error: "Utilisateur non authentifié" },
        { status: 401 }
      );
    }

    // VÉRIFICATION STRICTE SUPER ADMIN UNIQUEMENT POUR LA CRÉATION
    if (currentUser.role !== "SUPER_ADMIN") {
      console.log(
        `❌ Tentative création coordination par: ${currentUser.email} (${currentUser.role})`
      );

      await prisma.journalAudit.create({
        data: {
          action: "TENTATIVE_CREATION_COORDINATION_NON_AUTORISEE",
          entite: "Coordination",
          entiteId: null,
          utilisateurId: currentUser.id,
          adresseIP: request.headers.get("x-forwarded-for") || "unknown",
          agentUtilisateur: request.headers.get("user-agent"),
          reussi: false,
          messageErreur: `Tentative création par ${currentUser.role}`,
        },
      });

      return NextResponse.json(
        {
          success: false,
          error:
            "Accès non autorisé. Seul le Super Admin peut créer des coordinations.",
        },
        { status: 403 }
      );
    }

    console.log(
      `✅ Création coordination autorisée pour Super Admin: ${currentUser.email}`
    );

    const body = await request.json();
    const {
      nom,
      description,
      responsableId, // MODIFICATION: responsableId au lieu de responsable
      couleur,
      ordreAffichage,
      email,
      telephone,
    } = body;

    if (!nom?.trim()) {
      return NextResponse.json(
        { success: false, error: "Le nom est requis" },
        { status: 400 }
      );
    }

    const existingCoordination = await prisma.coordination.findUnique({
      where: { nom: nom.trim() },
    });

    if (existingCoordination) {
      return NextResponse.json(
        { success: false, error: "Ce nom existe déjà" },
        { status: 409 }
      );
    }

    // VALIDATION: Vérifier que le responsable existe et a le bon rôle
    if (responsableId) {
      const responsable = await prisma.utilisateur.findUnique({
        where: { id: responsableId },
        select: { role: true, nom: true, prenom: true },
      });

      if (!responsable) {
        return NextResponse.json(
          { success: false, error: "Responsable non trouvé" },
          { status: 404 }
        );
      }

      // Vérifier que le responsable a un rôle autorisé
      const rolesAutorises = [
        "DIRECTEUR_CABINET",
        "MINISTRE_FINANCES",
        "CONSEILLER",
      ];
      if (!rolesAutorises.includes(responsable.role)) {
        return NextResponse.json(
          {
            success: false,
            error: `Le responsable doit être Directeur de Cabinet, Ministre des Finances ou Conseiller (actuel: ${responsable.role})`,
          },
          { status: 400 }
        );
      }

      console.log(
        `✅ Responsable validé: ${responsable.prenom} ${responsable.nom} (${responsable.role})`
      );
    }

    const nouvelleCoordination = await prisma.coordination.create({
      data: {
        nom: nom.trim(),
        description: description?.trim() || null,
        responsableId: responsableId || null, // MODIFICATION: Utiliser responsableId
        email: email?.trim() || null,
        telephone: telephone?.trim() || null,
        couleur: couleur || "#3B82F6",
        ordreAffichage: ordreAffichage || 0,
      },
      select: {
        id: true,
        nom: true,
        description: true,
        responsableId: true, // AJOUT: Inclure l'ID du responsable
        responsable: {
          // AJOUT: Inclure les données du responsable
          select: {
            id: true,
            nom: true,
            prenom: true,
            email: true,
            role: true,
          },
        },
        email: true,
        telephone: true,
        couleur: true,
        ordreAffichage: true,
        dateCreation: true,
      },
    });

    await prisma.journalAudit.create({
      data: {
        action: "CREATION_COORDINATION",
        entite: "Coordination",
        entiteId: nouvelleCoordination.id,
        utilisateurId: currentUser.id,
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent"),
        reussi: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        data: nouvelleCoordination,
        message: "Coordination créée avec succès",
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error("Erreur API POST coordinations:", error);
    return NextResponse.json(
      { success: false, error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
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
