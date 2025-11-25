// src/app/api/dossiers/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  Prisma,
  StatutDossier,
  PrioriteDossier,
  TypeExpediteur,
} from "@prisma/client";

// GET - Liste des dossiers avec pagination et filtres
export async function GET(request: NextRequest) {
  try {
    const userId = request.headers.get("X-User-ID");
    const userRole = request.headers.get("X-User-Role");

    if (!userId || !userRole) {
      return NextResponse.json(
        { success: false, error: "Contexte utilisateur manquant" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");
    const search = searchParams.get("search") || "";
    const statut = searchParams.get("statut");
    const priorite = searchParams.get("priorite");
    const coordination = searchParams.get("coordination");
    const typeExpediteur = searchParams.get("typeExpediteur");

    const skip = (page - 1) * limit;

    // Construction des filtres avec vérification des valeurs
    const where: Prisma.DossierWhereInput = {};

    if (search) {
      where.OR = [
        { numero: { contains: search, mode: "insensitive" } },
        { objet: { contains: search, mode: "insensitive" } },
        { nomExpediteur: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ];
    }

    if (
      statut &&
      Object.values(StatutDossier).includes(statut as StatutDossier)
    ) {
      where.statut = statut as StatutDossier;
    }

    if (
      priorite &&
      Object.values(PrioriteDossier).includes(priorite as PrioriteDossier)
    ) {
      where.priorite = priorite as PrioriteDossier;
    }

    if (
      typeExpediteur &&
      Object.values(TypeExpediteur).includes(typeExpediteur as TypeExpediteur)
    ) {
      where.typeExpediteur = typeExpediteur as TypeExpediteur;
    }

    if (coordination) {
      where.coordination = {
        nom: { contains: coordination, mode: "insensitive" },
      };
    }

    // Inclure coordinationId dans la réponse pour cohérence
    const [dossiers, totalCount] = await Promise.all([
      prisma.dossier.findMany({
        where,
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
          traitePar: {
            select: {
              id: true,
              nom: true,
              prenom: true,
            },
          },
        },
        orderBy: { dateCreation: "desc" },
        skip,
        take: limit,
      }),
      prisma.dossier.count({ where }),
    ]);

    // Formater la réponse pour inclure coordinationId au niveau racine
    const dossiersFormates = dossiers.map((dossier) => ({
      ...dossier,
      coordinationId: dossier.coordinationId,
    }));

    return NextResponse.json({
      success: true,
      data: {
        dossiers: dossiersFormates,
        pagination: {
          page,
          limit,
          total: totalCount,
          totalPages: Math.ceil(totalCount / limit),
        },
      },
    });
  } catch (error: unknown) {
    console.error("Erreur API GET dossiers:", error);

    // Journal d'erreur
    try {
      await prisma.journalAudit.create({
        data: {
          action: "ERREUR_RECUPERATION_DOSSIERS",
          entite: "Système",
          utilisateurId: "unknown",
          adresseIP: request.headers.get("x-forwarded-for") || "unknown",
          agentUtilisateur: request.headers.get("user-agent"),
          reussi: false,
          messageErreur:
            error instanceof Error ? error.message : "Erreur inconnue",
        },
      });
    } catch (auditError) {
      console.error("Erreur journalisation:", auditError);
    }

    return NextResponse.json(
      { success: false, error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}

// POST - Création d'un nouveau dossier
export async function POST(request: NextRequest) {
  try {
    const userId = request.headers.get("X-User-ID");
    const userRole = request.headers.get("X-User-Role");

    if (!userId || !userRole) {
      return NextResponse.json(
        { success: false, error: "Contexte utilisateur manquant" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const {
      objet,
      description,
      typeExpediteur,
      nomExpediteur,
      contactExpediteur,
      priorite,
      coordinationId,
      adresseExpediteur,
      motsCles,
    } = body;

    // Validation des champs obligatoires
    if (!objet || !typeExpediteur || !nomExpediteur || !coordinationId) {
      return NextResponse.json(
        { success: false, error: "Champs obligatoires manquants" },
        { status: 400 }
      );
    }

    // Validation des enums
    if (!Object.values(TypeExpediteur).includes(typeExpediteur)) {
      return NextResponse.json(
        { success: false, error: "Type d'expéditeur invalide" },
        { status: 400 }
      );
    }

    if (priorite && !Object.values(PrioriteDossier).includes(priorite)) {
      return NextResponse.json(
        { success: false, error: "Priorité invalide" },
        { status: 400 }
      );
    }

    // Vérifier que la coordination existe
    const coordinationExistante = await prisma.coordination.findUnique({
      where: { id: coordinationId },
    });

    if (!coordinationExistante) {
      return NextResponse.json(
        { success: false, error: "Coordination non trouvée" },
        { status: 404 }
      );
    }

    // Génération du numéro unique
    const dernierDossier = await prisma.dossier.findFirst({
      orderBy: { dateCreation: "desc" },
      select: { numero: true },
    });

    let nouveauNumero = "GOV-2024-00001";
    if (dernierDossier?.numero) {
      const match = dernierDossier.numero.match(/\d+/);
      if (match) {
        const dernierNum = parseInt(match[0]);
        nouveauNumero = `GOV-2024-${String(dernierNum + 1).padStart(5, "0")}`;
      }
    }

    // Création avec tous les champs cohérents
    const nouveauDossier = await prisma.dossier.create({
      data: {
        numero: nouveauNumero,
        objet: objet.trim(),
        description: description?.trim(),
        typeExpediteur: typeExpediteur as TypeExpediteur,
        nomExpediteur: nomExpediteur.trim(),
        contactExpediteur: contactExpediteur?.trim(),
        priorite: (priorite as PrioriteDossier) || PrioriteDossier.NORMAL,
        coordinationId,
        adresseExpediteur: adresseExpediteur?.trim(),
        motsCles: motsCles || [],
        statut: StatutDossier.ATTENTE_ATTRIBUTION,
        dateEnregistrement: new Date(),
        dateDepot: new Date(),
        estEnRetard: false,
        nombreRelances: 0,
      },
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
          },
        },
      },
    });

    // Action de traitement pour l'historique
    await prisma.actionTraitement.create({
      data: {
        typeAction: "CREATION_DOSSIER",
        description: "Création d'un nouveau dossier",
        dossierId: nouveauDossier.id,
        utilisateurId: userId,
        details: {
          numero: nouveauDossier.numero,
          coordination: coordinationExistante.nom,
          typeExpediteur: typeExpediteur,
        },
      },
    });

    // Journalisation
    await prisma.journalAudit.create({
      data: {
        action: "CREATION_DOSSIER",
        entite: "Dossier",
        entiteId: nouveauDossier.id,
        utilisateurId: userId,
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent"),
        reussi: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        ...nouveauDossier,
        coordinationId: nouveauDossier.coordinationId,
      },
      message: "Dossier créé avec succès",
    });
  } catch (error: unknown) {
    console.error("Erreur API POST dossiers:", error);

    // Journal d'erreur détaillé
    try {
      await prisma.journalAudit.create({
        data: {
          action: "ERREUR_CREATION_DOSSIER",
          entite: "Système",
          utilisateurId: "unknown",
          adresseIP: request.headers.get("x-forwarded-for") || "unknown",
          agentUtilisateur: request.headers.get("user-agent"),
          reussi: false,
          messageErreur:
            error instanceof Error ? error.message : "Erreur inconnue",
        },
      });
    } catch (auditError) {
      console.error("Erreur journalisation:", auditError);
    }

    return NextResponse.json(
      { success: false, error: "Erreur lors de la création du dossier" },
      { status: 500 }
    );
  }
}
