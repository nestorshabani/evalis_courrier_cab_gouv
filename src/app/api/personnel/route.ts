// src/app/api/personnel/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";
import { RoleUtilisateur, Prisma } from "@prisma/client";

export async function GET(request: NextRequest) {
  try {
    // 🔐 AUTHENTIFICATION
    const user = await AuthService.getCurrentUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Authentification requise" },
        { status: 401 }
      );
    }

    // 🛡️ VÉRIFICATION RÔLES
    const allowedRoles: RoleUtilisateur[] = [
      "SUPER_ADMIN",
      "DIRECTEUR_CABINET",
    ];
    if (!allowedRoles.includes(user.role)) {
      return NextResponse.json(
        {
          success: false,
          error: "Permissions insuffisantes pour accéder au personnel",
        },
        { status: 403 }
      );
    }

    // 📊 RÉCUPÉRATION PARAMÈTRES
    const { searchParams } = new URL(request.url);
    const role = searchParams.get("role");
    const coordinationId = searchParams.get("coordinationId");
    const estActif = searchParams.get("estActif");
    const search = searchParams.get("search");

    // 🎯 CONSTRUCTION FILTRES
    const where: Prisma.UtilisateurWhereInput = {
      estActif: estActif ? estActif === "true" : true,
    };

    // Filtre par rôle
    if (
      role &&
      Object.values(RoleUtilisateur).includes(role as RoleUtilisateur)
    ) {
      where.role = role as RoleUtilisateur;
    }

    // Filtre par coordination
    if (coordinationId) {
      where.coordinationId = coordinationId;
    }

    // Filtre de recherche
    if (search) {
      where.OR = [
        { nom: { contains: search, mode: "insensitive" } },
        { prenom: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { telephone: { contains: search, mode: "insensitive" } },
      ];
    }

    // 📥 RÉCUPÉRATION DONNÉES
    const personnel = await prisma.utilisateur.findMany({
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
        dateCreation: true,
        coordination: {
          select: {
            id: true,
            nom: true,
            couleur: true,
          },
        },
      },
      orderBy: [
        { coordination: { nom: "asc" } },
        { nom: "asc" },
        { prenom: "asc" },
      ],
    });

    // 📊 STATISTIQUES
    const stats = {
      total: await prisma.utilisateur.count({ where: { estActif: true } }),
      actifs: await prisma.utilisateur.count({ where: { estActif: true } }),
      inactifs: await prisma.utilisateur.count({ where: { estActif: false } }),
      parRole: {
        CONSEILLER: await prisma.utilisateur.count({
          where: { ...where, role: "CONSEILLER" },
        }),
        CHARGE_ETUDES: await prisma.utilisateur.count({
          where: { ...where, role: "CHARGE_ETUDES" },
        }),
        AGENT_RECEPTION: await prisma.utilisateur.count({
          where: { ...where, role: "AGENT_RECEPTION" },
        }),
      },
    };

    return NextResponse.json({
      success: true,
      data: personnel,
      stats,
      count: personnel.length,
    });
  } catch (error: unknown) {
    console.error("❌ Erreur API personnel:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Erreur lors du chargement du personnel",
      },
      { status: 500 }
    );
  }
}

// 🚫 MÉTHODES NON AUTORISÉES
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

export async function PATCH() {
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
