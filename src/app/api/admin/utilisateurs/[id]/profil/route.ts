//src/app/api/admin/utilisateurs/[id]/profil/route.ts

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthServerService } from "@/lib/auth-server";

interface RouteContext {
  params: { id: string };
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function GET(request: Request, context: RouteContext) {
  try {
    const currentUser = await AuthServerService.getCurrentUserFromHeader(
      request
    );

    if (!currentUser) {
      return NextResponse.json(
        { success: false, error: "Authentification requise" },
        { status: 401, headers: corsHeaders }
      );
    }

    const { id } = context.params;

    if (currentUser.role !== "SUPER_ADMIN" && currentUser.id !== id) {
      return NextResponse.json(
        { success: false, error: "Accès non autorisé à ce profil" },
        { status: 403, headers: corsHeaders }
      );
    }

    const utilisateur = await prisma.utilisateur.findUnique({
      where: {
        id,
        estActif: true,
      },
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
        { status: 404, headers: corsHeaders }
      );
    }

    const profilData = {
      id: utilisateur.id,
      email: utilisateur.email,
      nom: utilisateur.nom,
      prenom: utilisateur.prenom,
      telephone: utilisateur.telephone,
      role: utilisateur.role,
      coordination: utilisateur.coordination,
      estActif: utilisateur.estActif,
      derniereConnexion: utilisateur.derniereConnexion?.toISOString() || null,
      dateCreation: utilisateur.dateCreation.toISOString(),
      coordinationsResponsable: utilisateur.coordinationsResponsable,
    };

    return NextResponse.json(
      {
        success: true,
        data: profilData,
      },
      { headers: corsHeaders }
    );
  } catch (error) {
    console.error("Erreur API profil utilisateur:", error);
    return NextResponse.json(
      { success: false, error: "Erreur interne du serveur" },
      { status: 500, headers: corsHeaders }
    );
  }
}

export async function POST() {
  return NextResponse.json(
    { success: false, error: "Méthode non autorisée" },
    { status: 405, headers: corsHeaders }
  );
}

export async function PUT() {
  return NextResponse.json(
    { success: false, error: "Méthode non autorisée" },
    { status: 405, headers: corsHeaders }
  );
}

export async function PATCH() {
  return NextResponse.json(
    { success: false, error: "Méthode non autorisée" },
    { status: 405, headers: corsHeaders }
  );
}

export async function DELETE() {
  return NextResponse.json(
    { success: false, error: "Méthode non autorisée" },
    { status: 405, headers: corsHeaders }
  );
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: corsHeaders,
  });
}
