// src/app/api/auth/me/route.ts
import { NextResponse } from "next/server";
import { AuthService } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { hash } from "bcryptjs";

export async function GET(request: Request) {
  try {
    console.log("🔐 API /me - Début");

    // Récupérer le token depuis les headers
    const authHeader = request.headers.get("authorization");
    console.log("🔐 API /me - Header Authorization:", authHeader);

    if (!authHeader?.startsWith("Bearer ")) {
      console.log("❌ API /me - Pas de token Bearer");
      return NextResponse.json(
        {
          success: false,
          error: "Authentification requise",
        },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    console.log("🔐 API /me - Token reçu:", token ? "OUI" : "NON");

    //  Utiliser AuthService.verifyToken qui fonctionne avec les tokens JWT
    const user = await AuthService.verifyToken(token);
    console.log(
      "🔐 API /me - Utilisateur vérifié:",
      user ? user.email : "AUCUN"
    );

    if (!user) {
      console.log("❌ API /me - Token invalide");
      return NextResponse.json(
        {
          success: false,
          error: "Token invalide ou expiré",
        },
        { status: 401 }
      );
    }

    // Récupérer les données COMPLÈTES de l'utilisateur avec coordination
    const userComplet = await prisma.utilisateur.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        email: true,
        nom: true,
        prenom: true,
        telephone: true,
        role: true,
        coordinationId: true,
        estActif: true,
        derniereConnexion: true,
        dateCreation: true,
        coordination: {
          select: {
            id: true,
            nom: true,
            description: true,
          },
        },
      },
    });

    if (!userComplet) {
      console.log("❌ API /me - Utilisateur non trouvé en base");
      return NextResponse.json(
        {
          success: false,
          error: "Utilisateur non trouvé",
        },
        { status: 404 }
      );
    }

    console.log(" API /me - Succès, utilisateur:", userComplet.role);

    //  Retourner l'utilisateur avec TOUTES les données
    return NextResponse.json({
      success: true,
      user: {
        id: userComplet.id,
        email: userComplet.email,
        nom: userComplet.nom,
        prenom: userComplet.prenom,
        telephone: userComplet.telephone,
        role: userComplet.role,
        coordinationId: userComplet.coordinationId,
        coordination: userComplet.coordination,
        estActif: userComplet.estActif,
        derniereConnexion: userComplet.derniereConnexion,
        dateCreation: userComplet.dateCreation,
      },
    });
  } catch (error) {
    console.error("❌ API /me - Erreur:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Erreur serveur",
      },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    console.log("🔐 API /me PUT - Début");

    // Récupérer le token
    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json(
        { success: false, error: "Authentification requise" },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    const user = await AuthService.verifyToken(token);
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Token invalide" },
        { status: 401 }
      );
    }

    //  Récupérer les données de la requête
    const body = await request.json();
    const { nom, prenom, telephone, motDePasse } = body;

    // Préparer les données de mise à jour avec typage strict
    interface UpdateData {
      nom?: string;
      prenom?: string | null;
      telephone?: string | null;
      motDePasse?: string;
    }

    const updateData: UpdateData = {};
    if (nom) updateData.nom = nom;
    if (prenom !== undefined) updateData.prenom = prenom;
    if (telephone !== undefined) updateData.telephone = telephone;
    if (motDePasse) updateData.motDePasse = await hash(motDePasse, 12);

    //  Vérifier qu'il y a des données à mettre à jour
    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { success: false, error: "Aucune donnée à mettre à jour" },
        { status: 400 }
      );
    }

    // Mettre à jour l'utilisateur
    const updatedUser = await prisma.utilisateur.update({
      where: { id: user.id },
      data: updateData,
      select: {
        id: true,
        email: true,
        nom: true,
        prenom: true,
        telephone: true,
        role: true,
        coordinationId: true,
        estActif: true,
        derniereConnexion: true,
        dateCreation: true,
        coordination: {
          select: {
            id: true,
            nom: true,
            description: true,
          },
        },
      },
    });

    console.log("API /me PUT - Profil mis à jour:", updatedUser.email);

    return NextResponse.json({
      success: true,
      user: updatedUser,
      message: "Profil mis à jour avec succès",
    });
  } catch (error) {
    console.error("❌ API /me PUT - Erreur:", error);
    return NextResponse.json(
      { success: false, error: "Erreur lors de la mise à jour du profil" },
      { status: 500 }
    );
  }
}
