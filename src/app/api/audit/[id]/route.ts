// src/app/api/audit/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { AuthService } from "@/lib/auth";
import { prisma } from "@/lib/db";

interface JournalAuditDetail {
  id: string;
  dateCreation: string;
  action: string;
  entite: string;
  entiteId?: string;
  adresseIP?: string;
  agentUtilisateur?: string;
  messageErreur?: string;
  reussi: boolean;
  utilisateur: {
    id: string;
    nom: string;
    prenom?: string;
    email: string;
    role: string;
    coordination?: {
      id: string;
      nom: string;
    };
  };
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await AuthService.getCurrentUserFromRequest(request);
    if (!user || !["SUPER_ADMIN", "DIRECTEUR_CABINET"].includes(user.role)) {
      return NextResponse.json(
        { success: false, error: "Accès non autorisé" },
        { status: 403 }
      );
    }

    const { id } = await params;

    const journal = await prisma.journalAudit.findUnique({
      where: { id },
      include: {
        utilisateur: {
          include: {
            coordination: {
              select: {
                id: true,
                nom: true,
              },
            },
          },
        },
      },
    });

    if (!journal) {
      return NextResponse.json(
        { success: false, error: "Journal d'audit non trouvé" },
        { status: 404 }
      );
    }

    const journalDetail: JournalAuditDetail = {
      id: journal.id,
      dateCreation: journal.dateCreation.toISOString(),
      action: journal.action,
      entite: journal.entite,
      entiteId: journal.entiteId || undefined,
      adresseIP: journal.adresseIP || undefined,
      agentUtilisateur: journal.agentUtilisateur || undefined,
      messageErreur: journal.messageErreur || undefined,
      reussi: journal.reussi,
      utilisateur: {
        id: journal.utilisateur.id,
        nom: journal.utilisateur.nom,
        prenom: journal.utilisateur.prenom || undefined,
        email: journal.utilisateur.email,
        role: journal.utilisateur.role,
        coordination: journal.utilisateur.coordination
          ? {
              id: journal.utilisateur.coordination.id,
              nom: journal.utilisateur.coordination.nom,
            }
          : undefined,
      },
    };

    return NextResponse.json({
      success: true,
      data: {
        journal: journalDetail,
      },
    });
  } catch (error) {
    console.error("Erreur récupération détail audit:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Erreur lors de la récupération du détail d'audit",
      },
      { status: 500 }
    );
  }
}
