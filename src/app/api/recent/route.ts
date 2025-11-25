import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";
import { Prisma } from "@prisma/client";

export async function GET(request: NextRequest) {
  try {
    const user = await AuthService.getCurrentUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get("limit") || "10");

    // Construire le filtre WHERE selon le rôle avec types Prisma
    let whereCondition: Prisma.DossierWhereInput = {};

    if (user.role === "CHARGE_ETUDES" || user.role === "CONSEILLER") {
      whereCondition = {
        OR: [{ assigneAId: user.id }, { traiteParId: user.id }],
      };
    } else if (user.role === "MINISTRE_FINANCES" && user.coordinationId) {
      whereCondition = {
        coordinationId: user.coordinationId,
      };
    }
    // SUPER_ADMIN et DIRECTEUR_CABINET voient tout (pas de filtre)

    // Récupérer les dossiers récents
    const dossiers = await prisma.dossier.findMany({
      where: whereCondition,
      include: {
        coordination: {
          select: { id: true, nom: true },
        },
        assigneA: {
          select: { id: true, nom: true, prenom: true },
        },
        traitePar: {
          select: { id: true, nom: true, prenom: true },
        },
      },
      orderBy: {
        dateCreation: "desc",
      },
      take: limit,
    });

    // Formater la réponse
    const formattedDossiers = dossiers.map((dossier) => ({
      id: dossier.id,
      numero: dossier.numero,
      objet: dossier.objet,
      description: dossier.description,
      typeExpediteur: dossier.typeExpediteur,
      nomExpediteur: dossier.nomExpediteur,
      contactExpediteur: dossier.contactExpediteur,
      priorite: dossier.priorite,
      statut: dossier.statut,
      coordination: dossier.coordination.nom,
      coordinationId: dossier.coordinationId,
      assigneA: dossier.assigneA
        ? {
            id: dossier.assigneA.id,
            nom: dossier.assigneA.nom,
            prenom: dossier.assigneA.prenom,
          }
        : undefined,
      traitePar: dossier.traitePar
        ? {
            id: dossier.traitePar.id,
            nom: dossier.traitePar.nom,
            prenom: dossier.traitePar.prenom,
          }
        : undefined,
      dateDepot: dossier.dateDepot.toISOString(),
      dateEnregistrement: dossier.dateEnregistrement.toISOString(),
      dateAttribution: dossier.dateAttribution?.toISOString(),
      datePriseEnCharge: dossier.datePriseEnCharge?.toISOString(),
      dateSoumission: dossier.dateSoumission?.toISOString(),
      dateValidation: dossier.dateValidation?.toISOString(),
      dateCloture: dossier.dateCloture?.toISOString(),
    }));

    return NextResponse.json(formattedDossiers);
  } catch (error) {
    console.error("Erreur API dossiers récents:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
