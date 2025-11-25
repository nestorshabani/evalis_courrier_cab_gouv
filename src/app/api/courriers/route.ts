//src/app/api/courriers/route.ts
import { authorizeApiRequest } from "@/middleware/authorization";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";
import { generateNumeroCourrier } from "@/lib/courrier-utils";
import {
  TypeCourrier,
  StatutCourrier,
  TypeExpediteur,
  PrioriteCourrier,
} from "@prisma/client";
import { peutEffectuerAction, RoleUtilisateur } from "@/lib/permissions";

interface CourrierWhere {
  type?: TypeCourrier;
  statut?: StatutCourrier;
  coordinationProposeeId?: string;
}

export async function GET(request: NextRequest) {
  try {
    const authResponse = await authorizeApiRequest(request);
    if (authResponse) return authResponse;

    const user = await AuthService.getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const type = searchParams.get("type");
    const statut = searchParams.get("statut");
    const coordinationProposeeId = searchParams.get("coordinationProposeeId");

    const skip = (page - 1) * limit;

    const where: CourrierWhere = {};

    if (type && Object.values(TypeCourrier).includes(type as TypeCourrier)) {
      where.type = type as TypeCourrier;
    }

    if (
      statut &&
      Object.values(StatutCourrier).includes(statut as StatutCourrier)
    ) {
      where.statut = statut as StatutCourrier;
    }

    if (coordinationProposeeId) {
      where.coordinationProposeeId = coordinationProposeeId;
    } else {
      const userContext = {
        userId: user.id,
        role: user.role as RoleUtilisateur,
        coordinationId: user.coordinationId || undefined,
        email: user.email,
      };

      const peutVoirToutesCoordinations = peutEffectuerAction(
        userContext,
        "courriers",
        "read"
      );

      if (!peutVoirToutesCoordinations && user.coordinationId) {
        where.coordinationProposeeId = user.coordinationId;
      }
    }

    const [courriers, total] = await Promise.all([
      prisma.courrier.findMany({
        where,
        include: {
          coordinationProposee: { select: { nom: true, couleur: true } },
          enregistrePar: { select: { nom: true, prenom: true } },
          documents: true,
          _count: {
            select: {
              documents: true,
              actionsTraitement: true,
            },
          },
        },
        orderBy: { dateReception: "desc" },
        skip,
        take: limit,
      }),
      prisma.courrier.count({ where }),
    ]);

    return NextResponse.json({
      courriers,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Erreur API courriers:", error);
    return NextResponse.json(
      { error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const authResponse = await authorizeApiRequest(request);
    if (authResponse) return authResponse;

    const user = await AuthService.getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const body = await request.json();
    const {
      objet,
      description,
      typeExpediteur,
      nomExpediteur,
      contactExpediteur,
      adresseExpediteur,
      coordinationProposeeId,
      priorite = "NORMAL",
      motsCles = [],
    } = body;

    if (
      !objet ||
      !typeExpediteur ||
      !nomExpediteur ||
      !coordinationProposeeId
    ) {
      return NextResponse.json(
        { error: "Champs obligatoires manquants" },
        { status: 400 }
      );
    }

    if (
      !Object.values(TypeExpediteur).includes(typeExpediteur as TypeExpediteur)
    ) {
      return NextResponse.json(
        { error: "Type d'expéditeur invalide" },
        { status: 400 }
      );
    }

    if (
      !Object.values(PrioriteCourrier).includes(priorite as PrioriteCourrier)
    ) {
      return NextResponse.json({ error: "Priorité invalide" }, { status: 400 });
    }

    const numero = await generateNumeroCourrier();

    const courrier = await prisma.courrier.create({
      data: {
        numero,
        objet,
        description,
        typeExpediteur: typeExpediteur as TypeExpediteur,
        nomExpediteur,
        contactExpediteur,
        adresseExpediteur,
        coordinationProposeeId: coordinationProposeeId,
        priorite: priorite as PrioriteCourrier,
        motsCles,
        enregistreParId: user.id,
        statut: StatutCourrier.EN_ATTENTE,
      },
      include: {
        coordinationProposee: true,
        enregistrePar: true,
      },
    });

    await prisma.journalAudit.create({
      data: {
        action: "CREATION_COURRIER",
        entite: "Courrier",
        entiteId: courrier.id,
        utilisateurId: user.id,
        reussi: true,
      },
    });

    return NextResponse.json(courrier, { status: 201 });
  } catch (error) {
    console.error("Erreur création courrier:", error);
    return NextResponse.json(
      { error: "Erreur lors de la création du courrier" },
      { status: 500 }
    );
  }
}
