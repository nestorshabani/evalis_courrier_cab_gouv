// src/app/api/notes-techniques/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { AuthService } from "@/lib/auth";
import { prisma } from "@/lib/db";

interface NoteTechniqueDetail {
  id: string;
  titre: string;
  contenu?: string;
  cheminFichier?: string;
  dossier: {
    id: string;
    numero: string;
    objet: string;
  };
  dateCreation: string;
  dateMiseAJour: string;
  statut: "BROUILLON" | "SOUMIS" | "VALIDE";
  auteur: {
    id: string;
    nom: string;
    prenom?: string | null; // ← Correction ici
    email: string;
    role: string;
  };
  version: number;
  estVersionCourante: boolean;
}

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
            id: true,
            numero: true,
            objet: true,
          },
        },
        auteur: {
          select: {
            id: true,
            nom: true,
            prenom: true,
            email: true,
            role: true,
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

    const noteDetail: NoteTechniqueDetail = {
      id: note.id,
      titre: note.titre,
      contenu: note.contenu || undefined,
      cheminFichier: note.cheminFichier || undefined,
      dossier: note.dossier,
      dateCreation: note.dateCreation.toISOString(),
      dateMiseAJour: note.dateMiseAJour.toISOString(),
      statut: note.estValide ? "VALIDE" : "BROUILLON",
      auteur: {
        id: note.auteur.id,
        nom: note.auteur.nom,
        prenom: note.auteur.prenom, // ← Accepte null maintenant
        email: note.auteur.email,
        role: note.auteur.role,
      },
      version: note.version,
      estVersionCourante: note.estVersionCourante,
    };

    return NextResponse.json({
      success: true,
      data: {
        note: noteDetail,
      },
    });
  } catch (error) {
    console.error("Erreur récupération détail note technique:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Erreur lors de la récupération de la note technique",
      },
      { status: 500 }
    );
  }
}

export async function PUT(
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
    const { titre, contenu, soumettre } = await request.json();

    // Vérifier que la note existe et appartient à l'utilisateur
    const noteExistante = await prisma.document.findUnique({
      where: {
        id,
        type: "NOTE_TECHNIQUE",
      },
    });

    if (!noteExistante) {
      return NextResponse.json(
        { success: false, error: "Note technique non trouvée" },
        { status: 404 }
      );
    }

    // Vérifier les permissions
    if (
      noteExistante.auteurId !== user.id &&
      !["SUPER_ADMIN", "DIRECTEUR_CABINET"].includes(user.role)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Vous n'êtes pas autorisé à modifier cette note",
        },
        { status: 403 }
      );
    }

    // Correction : Supprimer le 'any' et utiliser un type spécifique
    interface UpdateData {
      titre?: string;
      contenu?: string;
      estValide?: boolean;
      dateMiseAJour: Date;
    }

    const data: UpdateData = {
      dateMiseAJour: new Date(),
    };

    if (titre) data.titre = titre;
    if (contenu !== undefined) data.contenu = contenu;

    if (soumettre) {
      data.estValide = true;
      // Créer une notification pour les validateurs
      await prisma.notification.create({
        data: {
          type: "VALIDATION_REQUISE",
          titre: "Note technique à valider",
          message: `La note technique "${
            titre || noteExistante.titre
          }" a été soumise pour validation`,
          utilisateurId: user.id,
          dossierId: noteExistante.dossierId,
          urgence: "MOYEN",
        },
      });
    }

    const noteModifiee = await prisma.document.update({
      where: { id },
      data: data,
      include: {
        dossier: {
          select: {
            id: true,
            numero: true,
            objet: true,
          },
        },
        auteur: {
          select: {
            id: true,
            nom: true,
            prenom: true,
          },
        },
      },
    });

    // Journaliser l'action
    await prisma.journalAudit.create({
      data: {
        action: soumettre
          ? "SOUMISSION_NOTE_TECHNIQUE"
          : "MODIFICATION_NOTE_TECHNIQUE",
        entite: "Document",
        entiteId: id,
        utilisateurId: user.id,
        reussi: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        message: soumettre
          ? "Note technique soumise avec succès"
          : "Note technique modifiée avec succès",
        note: {
          id: noteModifiee.id,
          titre: noteModifiee.titre,
          dossier: noteModifiee.dossier,
          dateCreation: noteModifiee.dateCreation.toISOString(),
          statut: noteModifiee.estValide ? "VALIDE" : "BROUILLON",
          auteur: {
            id: noteModifiee.auteur.id,
            nom: noteModifiee.auteur.nom,
            prenom: noteModifiee.auteur.prenom || undefined,
          },
        },
      },
    });
  } catch (error) {
    console.error("Erreur modification note technique:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Erreur lors de la modification de la note technique",
      },
      { status: 500 }
    );
  }
}
