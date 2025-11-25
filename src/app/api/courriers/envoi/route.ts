// src/app/api/courriers/envoi/route.ts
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

interface CourrierEnvoiWhere {
  type: TypeCourrier;
  statut?: StatutCourrier;
}

export async function GET(request: NextRequest) {
  try {
    const user = await AuthService.getCurrentUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Non autorisé" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const statut = searchParams.get("statut");

    const skip = (page - 1) * limit;

    const where: CourrierEnvoiWhere = {
      type: TypeCourrier.SORTANT,
    };

    if (
      statut &&
      Object.values(StatutCourrier).includes(statut as StatutCourrier)
    ) {
      where.statut = statut as StatutCourrier;
    }

    const [courriers, total] = await Promise.all([
      prisma.courrier.findMany({
        where,
        include: {
          coordinationProposee: {
            select: { id: true, nom: true, couleur: true },
          },
          enregistrePar: { select: { id: true, nom: true, prenom: true } },
          documents: true,
        },
        orderBy: { dateCreation: "desc" },
        skip,
        take: limit,
      }),
      prisma.courrier.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        courriers,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error("Erreur API courriers envoi:", error);
    return NextResponse.json(
      { success: false, error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await AuthService.getCurrentUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Non autorisé" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const {
      objet,
      description,
      destinataire,
      coordinationId,
      priorite = "NORMAL",
      motsCles = [],
    } = body;

    if (!objet || !destinataire || !coordinationId) {
      return NextResponse.json(
        { success: false, error: "Champs obligatoires manquants" },
        { status: 400 }
      );
    }

    if (
      !Object.values(PrioriteCourrier).includes(priorite as PrioriteCourrier)
    ) {
      return NextResponse.json(
        { success: false, error: "Priorité invalide" },
        { status: 400 }
      );
    }

    const numero = await generateNumeroCourrier();

    const courrier = await prisma.courrier.create({
      data: {
        numero,
        type: TypeCourrier.SORTANT,
        objet,
        description,
        typeExpediteur: TypeExpediteur.ADMINISTRATION,
        nomExpediteur: "Cabinet du Gouverneur",
        coordinationProposeeId: coordinationId,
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
        action: "CREATION_COURRIER_SORTANT",
        entite: "Courrier",
        entiteId: courrier.id,
        utilisateurId: user.id,
        reussi: true,
      },
    });

    return NextResponse.json(
      { success: true, data: courrier },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erreur création courrier sortant:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Erreur lors de la création du courrier sortant",
      },
      { status: 500 }
    );
  }
}
