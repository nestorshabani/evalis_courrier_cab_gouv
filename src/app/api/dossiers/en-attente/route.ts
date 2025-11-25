// src/app/api/dossiers/en-attente/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";
import { StatutDossier } from "@prisma/client";

export async function GET(request: NextRequest) {
  try {
    // ⭐⭐⭐ LOGS DE DIAGNOSTIC AJOUTÉS ⭐⭐⭐
    console.log("🔍 API Dossiers En Attente - Début");

    const authHeader = request.headers.get("authorization");
    console.log("🔍 API - Authorization header présent:", !!authHeader);
    console.log(
      "🔍 API - Authorization header:",
      authHeader?.substring(0, 20) + "..."
    );

    if (!authHeader?.startsWith("Bearer ")) {
      console.log("❌ API - Pas de token Bearer");
      return NextResponse.json(
        { success: false, error: "Authentification requise" },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    console.log("🔍 API - Token reçu:", token ? "OUI" : "NON");
    console.log("🔍 API - Token début:", token.substring(0, 20) + "...");

    const user = await AuthService.verifyToken(token);
    console.log(
      "🔍 API - User vérifié:",
      user ? `${user.email} (${user.role})` : "NULL"
    );

    if (!user) {
      console.log("❌ API - Token invalide ou expiré");
      return NextResponse.json(
        { success: false, error: "Token invalide ou expiré" },
        { status: 401 }
      );
    }

    if (!user.estActif) {
      console.log("❌ API - Compte désactivé");
      return NextResponse.json(
        { success: false, error: "Compte désactivé" },
        { status: 403 }
      );
    }

    // Vérification des permissions pour Directeur de Cabinet
    if (user.role !== "SUPER_ADMIN" && user.role !== "DIRECTEUR_CABINET") {
      console.log("❌ API - Permissions insuffisantes, rôle:", user.role);
      return NextResponse.json(
        {
          success: false,
          error:
            "Permissions insuffisantes pour accéder aux dossiers en attente",
        },
        { status: 403 }
      );
    }

    console.log("✅ API - Permissions OK, recherche des dossiers...");

    // Récupération des dossiers en attente d'attribution
    const dossiers = await prisma.dossier.findMany({
      where: {
        statut: StatutDossier.ATTENTE_ATTRIBUTION,
      },
      orderBy: [{ priorite: "desc" }, { dateCreation: "asc" }],
      include: {
        coordination: {
          select: {
            id: true,
            nom: true,
            couleur: true,
          },
        },
        courrierOrigine: {
          select: {
            documents: {
              select: {
                id: true,
                nomFichier: true,
                typeDocument: true,
              },
            },
          },
        },
      },
    });

    console.log(`🔍 API - ${dossiers.length} dossiers trouvés`);

    // 🔧 Formater la réponse pour correspondre EXACTEMENT au type attendu par le frontend
    const dossiersFormates = dossiers.map((dossier) => {
      const dateDepot = new Date(dossier.dateDepot);
      const aujourdhui = new Date();
      const delaiJours = Math.floor(
        (aujourdhui.getTime() - dateDepot.getTime()) / (1000 * 60 * 60 * 24)
      );

      return {
        id: dossier.id,
        numero: dossier.numero,
        objet: dossier.objet,
        description: dossier.description || undefined,
        typeExpediteur: dossier.typeExpediteur,
        nomExpediteur: dossier.nomExpediteur,
        dateDepot: dossier.dateDepot.toISOString(),
        priorite: dossier.priorite,
        coordinationProposee: dossier.coordination
          ? {
              id: dossier.coordination.id,
              nom: dossier.coordination.nom,
              couleur: dossier.coordination.couleur || undefined,
            }
          : undefined,
        courrierOrigine: dossier.courrierOrigine
          ? {
              documents: dossier.courrierOrigine.documents.map((doc) => ({
                id: doc.id,
                nomFichier: doc.nomFichier,
                typeDocument: doc.typeDocument,
              })),
            }
          : undefined,
        delaiDepuisReception: delaiJours,
      };
    });

    console.log(
      "✅ API - Envoi réponse avec",
      dossiersFormates.length,
      "dossiers"
    );

    return NextResponse.json({
      success: true,
      dossiers: dossiersFormates,
    });
  } catch (error) {
    console.error("❌ API - Erreur dossiers en attente:", error);
    return NextResponse.json(
      { success: false, error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}

// Méthodes non autorisées - COHÉRENT avec vos autres endpoints
export async function POST() {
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
