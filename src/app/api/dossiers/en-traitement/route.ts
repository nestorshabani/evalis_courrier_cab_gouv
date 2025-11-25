// src/app/api/dossiers/en-traitement/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";
import { StatutDossier } from "@prisma/client";

export async function GET(request: NextRequest) {
  try {
    console.log("🔍 API Dossiers En Traitement - Début");

    const authHeader = request.headers.get("authorization");
    console.log("🔍 API - Authorization header présent:", !!authHeader);

    if (!authHeader?.startsWith("Bearer ")) {
      console.log("❌ API - Pas de token Bearer");
      return NextResponse.json(
        { success: false, error: "Authentification requise" },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    console.log("🔍 API - Token reçu:", token ? "OUI" : "NON");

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
            "Permissions insuffisantes pour accéder aux dossiers en traitement",
        },
        { status: 403 }
      );
    }

    console.log(
      "✅ API - Permissions OK, recherche des dossiers EN_TRAITEMENT..."
    );

    // Récupération des dossiers en traitement
    const dossiers = await prisma.dossier.findMany({
      where: {
        statut: StatutDossier.EN_TRAITEMENT,
      },
      orderBy: [{ priorite: "desc" }, { datePriseEnCharge: "asc" }],
      include: {
        coordination: {
          select: {
            id: true,
            nom: true,
            couleur: true,
          },
        },
        assigneA: {
          select: {
            id: true,
            nom: true,
            prenom: true,
            email: true,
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

    console.log(`🔍 API - ${dossiers.length} dossiers en traitement trouvés`);

    // 🔧 Formater la réponse pour correspondre EXACTEMENT au type Dossier
    const dossiersFormates = dossiers.map((dossier) => {
      const datePriseEnCharge = dossier.datePriseEnCharge
        ? new Date(dossier.datePriseEnCharge)
        : new Date();
      const aujourdhui = new Date();
      const delaiJoursTraitement = Math.floor(
        (aujourdhui.getTime() - datePriseEnCharge.getTime()) /
          (1000 * 60 * 60 * 24)
      );

      const estEnRetard = delaiJoursTraitement > 7;

      return {
        id: dossier.id,
        numero: dossier.numero,
        objet: dossier.objet,
        description: dossier.description || undefined,
        typeExpediteur: dossier.typeExpediteur,
        nomExpediteur: dossier.nomExpediteur,
        priorite: dossier.priorite,
        statut: dossier.statut,
        coordinationId: dossier.coordination.id,
        coordination: {
          id: dossier.coordination.id,
          nom: dossier.coordination.nom,
          couleur: dossier.coordination.couleur || undefined,
        },
        assigneA: dossier.assigneA
          ? {
              id: dossier.assigneA.id,
              nom: dossier.assigneA.nom,
              prenom: dossier.assigneA.prenom,
            }
          : undefined,
        dateDepot: dossier.dateDepot.toISOString(),
        datePriseEnCharge: dossier.datePriseEnCharge?.toISOString(),
        delaiDepuisPriseEnCharge: delaiJoursTraitement,
        estEnRetard: estEnRetard,
      };
    });

    console.log(
      "✅ API - Envoi réponse avec",
      dossiersFormates.length,
      "dossiers en traitement"
    );

    return NextResponse.json({
      success: true,
      dossiers: dossiersFormates,
      total: dossiersFormates.length,
      stats: {
        total: dossiersFormates.length,
        enRetard: dossiersFormates.filter((d) => d.estEnRetard).length,
        delaiMoyen:
          dossiersFormates.length > 0
            ? Math.round(
                dossiersFormates.reduce(
                  (acc, d) => acc + d.delaiDepuisPriseEnCharge,
                  0
                ) / dossiersFormates.length
              )
            : 0,
      },
    });
  } catch (error) {
    console.error("❌ API - Erreur dossiers en traitement:", error);
    return NextResponse.json(
      { success: false, error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}

// Méthodes non autorisées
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
