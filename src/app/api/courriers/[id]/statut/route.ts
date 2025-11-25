//src/app/api/courriers/[id]/statut/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";
import { StatutCourrier } from "@prisma/client";

interface UpdateStatutBody {
  statut: StatutCourrier;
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

    const body: UpdateStatutBody = await request.json();
    const { statut, commentaires } = body;

    if (!statut || !Object.values(StatutCourrier).includes(statut)) {
      return NextResponse.json({ error: "Statut invalide" }, { status: 400 });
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

    interface UpdateData {
      statut: StatutCourrier;
      commentaires?: string;
    }

    const updateData: UpdateData = {
      statut,
      ...(commentaires && { commentaires }),
    };

    const courrier = await prisma.courrier.update({
      where: { id: (await params).id },
      data: updateData,
      include: {
        coordinationProposee: true,
        enregistrePar: true,
      },
    });

    // Journalisation de l'action
    await prisma.actionTraitement.create({
      data: {
        typeAction: "MODIFICATION",
        description: `Changement de statut: ${
          courrierExistant.statut
        } → ${statut}${commentaires ? ` - ${commentaires}` : ""}`,
        courrierId: (await params).id,
        utilisateurId: user.id,
        dateDebut: new Date(),
        dateFin: new Date(),
      },
    });

    await prisma.journalAudit.create({
      data: {
        action: "UPDATE_STATUT_COURRIER",
        entite: "Courrier",
        entiteId: courrier.id,
        utilisateurId: user.id,
        reussi: true,
      },
    });

    return NextResponse.json(courrier);
  } catch (error) {
    console.error("Erreur changement statut:", error);
    return NextResponse.json(
      { error: "Erreur lors du changement de statut" },
      { status: 500 }
    );
  }
}
