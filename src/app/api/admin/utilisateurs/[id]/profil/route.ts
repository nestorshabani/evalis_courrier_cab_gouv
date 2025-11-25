//src/app/api/admin/utilisateurs/[id]/profil/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthServerService } from "@/lib/auth-server";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, context: RouteContext) {
  try {
    // Récupérer l'utilisateur connecté
    const currentUser = await AuthServerService.getCurrentUserFromHeader(
      request
    );

    if (!currentUser) {
      return NextResponse.json(
        { success: false, error: "Authentification requise" },
        { status: 401 }
      );
    }

    const { id } = await context.params;

    // Vérifier les permissions : l'utilisateur ne peut voir que son propre profil (sauf SUPER_ADMIN)
    if (currentUser.role !== "SUPER_ADMIN" && currentUser.id !== id) {
      return NextResponse.json(
        { success: false, error: "Accès non autorisé à ce profil" },
        { status: 403 }
      );
    }

    // Récupérer l'utilisateur demandé
    const utilisateur = await prisma.utilisateur.findUnique({
      where: {
        id,
        estActif: true, // Ne retourner que les utilisateurs actifs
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
        { status: 404 }
      );
    }

    // Formater la réponse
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

    return NextResponse.json({
      success: true,
      data: profilData,
    });
  } catch (error) {
    console.error("Erreur API profil utilisateur:", error);
    return NextResponse.json(
      { success: false, error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}
