//src/app/api/courriers/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await AuthService.getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const courrier = await prisma.courrier.findUnique({
      where: { id: (await params).id },
      include: {
        coordinationProposee: true,
        enregistrePar: {
          select: { id: true, nom: true, prenom: true, email: true },
        },
        documents: true,
        actionsTraitement: {
          include: {
            utilisateur: {
              select: { nom: true, prenom: true, role: true },
            },
          },
          orderBy: { dateCreation: "desc" },
        },
        notifications: {
          orderBy: { dateCreation: "desc" },
          take: 10,
        },
      },
    });

    if (!courrier) {
      return NextResponse.json(
        { error: "Courrier non trouvé" },
        { status: 404 }
      );
    }

    return NextResponse.json(courrier);
  } catch (error) {
    console.error("Erreur détail courrier:", error);
    return NextResponse.json(
      { error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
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

    const body = await request.json();
    const {
      objet,
      description,
      typeExpediteur,
      nomExpediteur,
      contactExpediteur,
      adresseExpediteur,
      coordinationId,
      priorite,
      statut,
      motsCles,
      commentaires,
    } = body;

    const courrier = await prisma.courrier.update({
      where: { id: (await params).id },
      data: {
        ...(objet && { objet }),
        ...(description && { description }),
        ...(typeExpediteur && { typeExpediteur }),
        ...(nomExpediteur && { nomExpediteur }),
        ...(contactExpediteur && { contactExpediteur }),
        ...(adresseExpediteur && { adresseExpediteur }),
        ...(coordinationId && { coordinationProposeeId: coordinationId }),
        ...(priorite && { priorite }),
        ...(statut && { statut }),
        ...(motsCles && { motsCles }),
        ...(commentaires && { commentaires }),
      },
      include: {
        coordinationProposee: true,
        enregistrePar: true,
        documents: true,
      },
    });

    await prisma.journalAudit.create({
      data: {
        action: "MODIFICATION_COURRIER",
        entite: "Courrier",
        entiteId: courrier.id,
        utilisateurId: user.id,
        reussi: true,
      },
    });

    return NextResponse.json(courrier);
  } catch (error) {
    console.error("Erreur modification courrier:", error);
    return NextResponse.json(
      { error: "Erreur lors de la modification du courrier" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await AuthService.getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    await prisma.courrier.delete({
      where: { id: (await params).id },
    });

    await prisma.journalAudit.create({
      data: {
        action: "SUPPRESSION_COURRIER",
        entite: "Courrier",
        entiteId: (await params).id,
        utilisateurId: user.id,
        reussi: true,
      },
    });

    return NextResponse.json({ message: "Courrier supprimé avec succès" });
  } catch (error) {
    console.error("Erreur suppression courrier:", error);
    return NextResponse.json(
      { error: "Erreur lors de la suppression du courrier" },
      { status: 500 }
    );
  }
}
