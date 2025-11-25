//src/app/api/courriers/[id]/attribuer/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";

interface AttributionBody {
  utilisateurId: string;
  delaiTraitementMax?: number;
  commentaires?: string;
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await AuthService.getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const body: AttributionBody = await request.json();
    const { utilisateurId, delaiTraitementMax, commentaires } = body;

    if (!utilisateurId) {
      return NextResponse.json(
        { error: "ID utilisateur requis" },
        { status: 400 }
      );
    }

    // Vérifier que le courrier existe
    const courrierExistant = await prisma.courrier.findUnique({
      where: { id: (await params).id },
    });

    if (!courrierExistant) {
      return NextResponse.json(
        { error: "Courrier non trouvé" },
        { status: 404 }
      );
    }

    // Vérifier que l'utilisateur existe
    const utilisateur = await prisma.utilisateur.findUnique({
      where: { id: utilisateurId, estActif: true },
    });

    if (!utilisateur) {
      return NextResponse.json(
        { error: "Utilisateur non trouvé ou inactif" },
        { status: 404 }
      );
    }

    const courrier = await prisma.courrier.update({
      where: { id: (await params).id },
      data: {
        statut: "ENREGISTRE",
      },
      include: {
        coordinationProposee: true,
        enregistrePar: true,
      },
    });

    // Journalisation de l'action
    await prisma.actionTraitement.create({
      data: {
        typeAction: "ATTRIBUTION",
        description: `Attribution à ${utilisateur.prenom} ${utilisateur.nom}${
          commentaires ? ` - ${commentaires}` : ""
        }`,
        courrierId: (await params).id,
        utilisateurId: user.id,
        dateDebut: new Date(),
        dateFin: new Date(),
        details: {
          attribueA: utilisateurId,
          delaiTraitementMax,
          commentaires,
        },
      },
    });

    // Créer une notification pour l'utilisateur attribué
    await prisma.notification.create({
      data: {
        type: "ATTRIBUTION",
        titre: "Nouveau courrier attribué",
        message: `Le courrier "${courrier.objet}" vous a été attribué`,
        utilisateurId: utilisateurId,
        courrierId: (await params).id,
        urgence: "MOYEN",
        donnees: {
          courrierNumero: courrier.numero,
          courrierObjet: courrier.objet,
          attribuePar: user.id,
        },
      },
    });

    await prisma.journalAudit.create({
      data: {
        action: "ATTRIBUTION_COURRIER",
        entite: "Courrier",
        entiteId: courrier.id,
        utilisateurId: user.id,
        reussi: true,
      },
    });

    return NextResponse.json(courrier);
  } catch (error) {
    console.error("Erreur attribution courrier:", error);
    return NextResponse.json(
      { error: "Erreur lors de l'attribution du courrier" },
      { status: 500 }
    );
  }
}
