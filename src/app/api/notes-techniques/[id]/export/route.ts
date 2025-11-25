import { NextRequest, NextResponse } from "next/server";
import { AuthService } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ReactElement } from "react";

// ✅ CORRECTION : Interface DocumentProps pour React-PDF
interface DocumentProps {
  title?: string;
  author?: string;
  subject?: string;
  creator?: string;
  // Ajouter d'autres props nécessaires pour Document
}

// Solution simple pour React-PDF avec typage correct
const renderToBuffer = async (element: ReactElement<DocumentProps>) => {
  const { renderToBuffer } = await import("@react-pdf/renderer");
  return renderToBuffer(element);
};

// ✅ SUPPRIMER : NoteTechniqueData non utilisé
// Interface pour les props du composant PDF
interface NoteTechniquePDFProps {
  note: {
    titre: string;
    contenu: string;
    dossier: {
      numero: string;
      objet: string;
    };
    auteur: {
      nom: string;
      prenom: string;
    };
    dateCreation: Date;
  };
}

const getNoteTechniquePDF = async (
  props: NoteTechniquePDFProps
): Promise<ReactElement<DocumentProps>> => {
  const { NoteTechniquePDF } = await import("@/components/NoteTechniquePDF");
  return NoteTechniquePDF(props) as ReactElement<DocumentProps>;
};

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await AuthService.getCurrentUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Non autorisé" },
        { status: 401 }
      );
    }

    const { id } = await params;

    const note = await prisma.document.findUnique({
      where: {
        id,
        type: "NOTE_TECHNIQUE",
      },
      include: {
        dossier: {
          select: {
            numero: true,
            objet: true,
          },
        },
        auteur: {
          select: {
            nom: true,
            prenom: true,
          },
        },
      },
    });

    if (!note) {
      return NextResponse.json(
        { success: false, error: "Note technique non trouvée" },
        { status: 404 }
      );
    }

    // ✅ Préparer les données pour le composant PDF
    const noteData = {
      titre: note.titre,
      contenu: note.contenu || "Aucun contenu rédigé.",
      dossier: note.dossier,
      auteur: {
        nom: note.auteur.nom,
        prenom: note.auteur.prenom || "", // Convertir null en string vide
      },
      dateCreation: note.dateCreation,
    };

    // ✅ CORRECTION : Typage explicite avec DocumentProps
    const pdfComponent: ReactElement<DocumentProps> = await getNoteTechniquePDF(
      { note: noteData }
    );
    const pdfBuffer = await renderToBuffer(pdfComponent);

    const pdfUint8Array = new Uint8Array(pdfBuffer);

    await prisma.journalAudit.create({
      data: {
        action: "EXPORT_NOTE_TECHNIQUE",
        entite: "Document",
        entiteId: id,
        utilisateurId: user.id,
        reussi: true,
      },
    });

    return new NextResponse(pdfUint8Array, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="note-technique-${note.dossier.numero}.pdf"`,
        "Content-Length": pdfUint8Array.length.toString(),
      },
    });
  } catch (error) {
    console.error("Erreur export note technique:", error);

    try {
      const { id } = await params;
      await prisma.journalAudit.create({
        data: {
          action: "ERREUR_EXPORT_NOTE_TECHNIQUE",
          entite: "Document",
          entiteId: id,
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
      { success: false, error: "Erreur lors de l'export de la note technique" },
      { status: 500 }
    );
  }
}
