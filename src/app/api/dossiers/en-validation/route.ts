// src/app/api/dossiers/en-validation/route.ts
import { authorizeApiRequest } from "@/middleware/authorization";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  StatutDossier,
  TypeRecommandation,
  RoleUtilisateur,
  TypeExpediteur,
  PrioriteDossier,
} from "@prisma/client";

// Interface pour les details des actions de traitement
interface DetailsSoumission {
  recommandation?: TypeRecommandation;
  commentaires?: string;
  documentsProduits?: string[];
  difficultesRencontrees?: string;
}

// Interface pour la structure de réponse
interface DossierFormate {
  id: string;
  numero: string;
  objet: string;
  description?: string | null;
  typeExpediteur: TypeExpediteur;
  nomExpediteur: string;
  dateSoumission?: Date | null;
  dateAttribution?: Date | null;
  datePriseEnCharge?: Date | null;
  delaiTraitementMax?: number | null;
  delaiValidationMax?: number | null;
  priorite: PrioriteDossier;
  coordination: {
    id: string;
    nom: string;
    couleur?: string | null;
    description?: string | null;
  };
  assigneA: {
    id: string;
    nom: string;
    prenom: string | null;
    email: string;
    role: RoleUtilisateur;
  } | null;
  traitePar: {
    id: string;
    nom: string;
    prenom: string | null;
    email: string;
  } | null;
  documents: Array<{
    id: string;
    type: string;
    titre: string;
    dateCreation: Date;
    auteur: {
      nom: string;
      prenom: string | null;
    };
  }>;
  recommandation: TypeRecommandation;
  commentairesTraitement?: string | null;
  estEnRetard: boolean;
  dateDepot: Date;
  contactExpediteur?: string | null;
}

export async function GET(request: NextRequest) {
  try {
    // Vérification par le middleware d'autorisation
    const authResponse = await authorizeApiRequest(request);
    if (authResponse) return authResponse;

    // Récupérer l'utilisateur depuis les headers (déjà vérifié par le middleware)
    const userRole = request.headers.get("X-User-Role");

    // Vérifier que l'utilisateur a le droit d'accéder à cette ressource
    if (userRole !== "DIRECTEUR_CABINET" && userRole !== "SUPER_ADMIN") {
      return NextResponse.json(
        { success: false, error: "Accès non autorisé" },
        { status: 403 }
      );
    }

    // Récupérer les paramètres de query
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const limit = parseInt(searchParams.get("limit") || "50");
    const page = parseInt(searchParams.get("page") || "1");
    const coordinationId = searchParams.get("coordinationId");

    // Construire les filtres avec typage strict
    const where: {
      statut: StatutDossier;
      coordinationId?: string;
      OR?: Array<{
        numero?: { contains: string; mode: "insensitive" };
        objet?: { contains: string; mode: "insensitive" };
        nomExpediteur?: { contains: string; mode: "insensitive" };
        description?: { contains: string; mode: "insensitive" };
      }>;
    } = {
      statut: StatutDossier.EN_VALIDATION,
    };

    // Filtre par coordination si spécifié
    if (coordinationId) {
      where.coordinationId = coordinationId;
    }

    // Filtre de recherche
    if (search) {
      where.OR = [
        { numero: { contains: search, mode: "insensitive" } },
        { objet: { contains: search, mode: "insensitive" } },
        { nomExpediteur: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ];
    }

    // Récupérer les dossiers avec toutes les relations nécessaires
    const dossiers = await prisma.dossier.findMany({
      where,
      include: {
        coordination: {
          select: {
            id: true,
            nom: true,
            couleur: true,
            description: true,
          },
        },
        assigneA: {
          select: {
            id: true,
            nom: true,
            prenom: true,
            email: true,
            role: true,
          },
        },
        traitePar: {
          select: {
            id: true,
            nom: true,
            prenom: true,
            email: true,
          },
        },
        documents: {
          where: {
            estVersionCourante: true,
          },
          select: {
            id: true,
            type: true,
            titre: true,
            dateCreation: true,
            auteur: {
              select: {
                nom: true,
                prenom: true,
              },
            },
          },
          orderBy: {
            dateCreation: "desc",
          },
        },
        actionsTraitement: {
          where: {
            typeAction: "SOUMISSION_VALIDATION",
          },
          orderBy: {
            dateCreation: "desc",
          },
          take: 1,
          select: {
            dateCreation: true,
            description: true,
            details: true,
          },
        },
      },
      orderBy: [
        { priorite: "desc" },
        { dateSoumission: "asc" },
        { dateCreation: "desc" },
      ],
      skip: (page - 1) * limit,
      take: limit,
    });

    // Compter le total pour la pagination
    const total = await prisma.dossier.count({ where });

    // Formater la réponse avec typage strict
    const dossiersFormates: DossierFormate[] = dossiers.map((dossier) => {
      // Calculer si le dossier est en retard
      const estEnRetard =
        dossier.delaiValidationMax && dossier.dateSoumission
          ? new Date() >
            new Date(
              new Date(dossier.dateSoumission).getTime() +
                dossier.delaiValidationMax * 24 * 60 * 60 * 1000
            )
          : false;

      // Récupérer la recommandation depuis les actions de traitement avec typage safe
      const soumissionValidation = dossier.actionsTraitement[0];
      const details = soumissionValidation?.details as DetailsSoumission | null;

      // Déterminer la recommandation avec une valeur par défaut safe
      let recommandation: TypeRecommandation =
        TypeRecommandation.INFORMATION_PURE;
      if (
        details?.recommandation &&
        Object.values(TypeRecommandation).includes(details.recommandation)
      ) {
        recommandation = details.recommandation;
      }

      return {
        id: dossier.id,
        numero: dossier.numero,
        objet: dossier.objet,
        description: dossier.description,
        typeExpediteur: dossier.typeExpediteur,
        nomExpediteur: dossier.nomExpediteur,
        dateSoumission: dossier.dateSoumission,
        dateAttribution: dossier.dateAttribution,
        datePriseEnCharge: dossier.datePriseEnCharge,
        delaiTraitementMax: dossier.delaiTraitementMax,
        delaiValidationMax: dossier.delaiValidationMax,
        priorite: dossier.priorite,
        coordination: dossier.coordination,
        assigneA: dossier.assigneA,
        traitePar: dossier.traitePar,
        documents: dossier.documents,
        recommandation,
        commentairesTraitement:
          details?.commentaires || dossier.commentairesValidation,
        estEnRetard,
        dateDepot: dossier.dateDepot,
        contactExpediteur: dossier.contactExpediteur,
      };
    });

    return NextResponse.json({
      success: true,
      data: {
        dossiers: dossiersFormates,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error: unknown) {
    console.error("Erreur récupération dossiers en validation:", error);

    // Journalisation de l'erreur
    await prisma.journalAudit.create({
      data: {
        action: "ERREUR_RECUPERATION_DOSSIERS_VALIDATION",
        entite: "Dossier",
        utilisateurId: request.headers.get("X-User-ID") || "unknown",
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
        error: "Erreur interne du serveur lors de la récupération des dossiers",
      },
      { status: 500 }
    );
  }
}
