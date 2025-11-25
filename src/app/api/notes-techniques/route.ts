// src/app/api/notes-techniques/route.ts
import { NextRequest, NextResponse } from "next/server";
import { AuthService } from "@/lib/auth";
import { prisma } from "@/lib/db";

interface NoteTechniqueResponse {
  id: string;
  titre: string;
  dossier: {
    id: string;
    numero: string;
    objet: string;
  };
  dateCreation: string;
  statut: "BROUILLON" | "SOUMIS" | "VALIDE";
  auteur: {
    id: string;
    nom: string;
    prenom?: string;
  };
  contenu?: string;
  cheminFichier?: string;
}

interface WhereCondition {
  OR?: Array<{
    titre?: { contains: string; mode: "insensitive" };
    dossier?: {
      numero?: { contains: string; mode: "insensitive" };
      objet?: { contains: string; mode: "insensitive" };
    };
  }>;
  statut?: string;
  auteurId?: string;
  dossierId?: string;
  AND?: WhereCondition[];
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
    const searchTerm = searchParams.get("search") || "";
    const statut = searchParams.get("statut");
    const dossierId = searchParams.get("dossierId");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const skip = (page - 1) * limit;

    // Construction de la clause WHERE
    const whereConditions: WhereCondition[] = [];

    // Filtre par recherche
    if (searchTerm) {
      whereConditions.push({
        OR: [
          { titre: { contains: searchTerm, mode: "insensitive" } },
          {
            dossier: {
              numero: { contains: searchTerm, mode: "insensitive" },
            },
          },
          {
            dossier: {
              objet: { contains: searchTerm, mode: "insensitive" },
            },
          },
        ],
      });
    }

    // Filtre par statut
    if (statut) {
      whereConditions.push({ statut });
    }

    // Filtre par dossier
    if (dossierId) {
      whereConditions.push({ dossierId });
    }

    // Pour les conseillers, ne montrer que leurs notes
    if (user.role === "CONSEILLER") {
      whereConditions.push({ auteurId: user.id });
    }

    const whereClause =
      whereConditions.length > 0 ? { AND: whereConditions } : {};

    const [notes, total] = await Promise.all([
      prisma.document.findMany({
        where: {
          ...whereClause,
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
            },
          },
        },
        orderBy: {
          dateCreation: "desc",
        },
        skip,
        take: limit,
      }),
      prisma.document.count({
        where: {
          ...whereClause,
          type: "NOTE_TECHNIQUE",
        },
      }),
    ]);

    const notesFormatees: NoteTechniqueResponse[] = notes.map((note) => ({
      id: note.id,
      titre: note.titre,
      dossier: {
        id: note.dossier.id,
        numero: note.dossier.numero,
        objet: note.dossier.objet,
      },
      dateCreation: note.dateCreation.toISOString(),
      statut: note.estValide ? "VALIDE" : "BROUILLON", // Adaptation du statut
      auteur: {
        id: note.auteur.id,
        nom: note.auteur.nom,
        prenom: note.auteur.prenom || undefined,
      },
      contenu: note.contenu || undefined,
      cheminFichier: note.cheminFichier || undefined,
    }));

    return NextResponse.json({
      success: true,
      data: {
        notes: notesFormatees,
        pagination: {
          total,
          page,
          limit,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error("Erreur récupération notes techniques:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Erreur lors de la récupération des notes techniques",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await AuthService.getCurrentUserFromRequest(request);
    if (!user || !["CONSEILLER", "CHARGE_ETUDES"].includes(user.role)) {
      return NextResponse.json(
        { success: false, error: "Non autorisé" },
        { status: 403 }
      );
    }

    const { titre, dossierId, contenu } = await request.json();

    if (!titre || !dossierId) {
      return NextResponse.json(
        { success: false, error: "Titre et dossier sont obligatoires" },
        { status: 400 }
      );
    }

    // Vérifier que le dossier existe
    const dossier = await prisma.dossier.findUnique({
      where: { id: dossierId },
    });

    if (!dossier) {
      return NextResponse.json(
        { success: false, error: "Dossier non trouvé" },
        { status: 404 }
      );
    }

    const noteTechnique = await prisma.document.create({
      data: {
        type: "NOTE_TECHNIQUE",
        titre,
        contenu: contenu || "",
        dossierId,
        auteurId: user.id,
        estValide: false, // Par défaut en brouillon
        estVersionCourante: true,
        version: 1,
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
          },
        },
      },
    });

    // Journaliser l'action
    await prisma.journalAudit.create({
      data: {
        action: "CREATION_NOTE_TECHNIQUE",
        entite: "Document",
        entiteId: noteTechnique.id,
        utilisateurId: user.id,
        reussi: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        message: "Note technique créée avec succès",
        note: {
          id: noteTechnique.id,
          titre: noteTechnique.titre,
          dossier: noteTechnique.dossier,
          dateCreation: noteTechnique.dateCreation.toISOString(),
          statut: "BROUILLON",
          auteur: noteTechnique.auteur,
        },
      },
    });
  } catch (error) {
    console.error("Erreur création note technique:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Erreur lors de la création de la note technique",
      },
      { status: 500 }
    );
  }
}
