// src/app/api/archives/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthServerService } from "@/lib/auth-server";

// Interfaces pour le typage
interface DocumentArchive {
  id: string;
  type: string;
  tailleFichier: number | null;
}

interface CoordinationArchive {
  id: string;
  nom: string;
  couleur?: string | null;
}

interface UtilisateurArchive {
  id: string;
  nom: string;
  prenom: string;
}

interface DossierComplet {
  id: string;
  numero: string;
  objet: string;
  typeExpediteur: string;
  nomExpediteur: string;
  statut: string;
  priorite: string;
  coordination: CoordinationArchive;
  assigneA?: UtilisateurArchive | null;
  documents: DocumentArchive[];
  _count: {
    documents: number;
    actionsTraitement: number;
  };
  dateCloture: Date | null;
  dateArchivage?: Date | null;
}

interface DossierFormate {
  id: string;
  numero: string;
  objet: string;
  typeExpediteur: string;
  nomExpediteur: string;
  coordination: string;
  coordinationId: string;
  coordinationCouleur?: string | null;
  dateCloture: Date | null;
  dateArchivage: Date | null;
  dureeConservation: number;
  statut: string;
  documents: number;
  taille: string;
  assigneA: string;
}

interface DossierPourConservation {
  typeExpediteur: string;
}

/**
 * GET /api/archives
 * Récupère les dossiers archivés avec filtres
 */
export async function GET(request: NextRequest) {
  try {
    const user = await AuthServerService.getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Non autorisé" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const searchTerm = searchParams.get("search") || "";
    const coordinationId = searchParams.get("coordinationId");
    const dateDebut = searchParams.get("dateDebut");
    const dateFin = searchParams.get("dateFin");
    const annee = searchParams.get("annee");

    // Construction progressive de la clause WHERE
    const conditions: Array<Record<string, unknown>> = [
      { OR: [{ statut: "CLOTURE" }, { statut: "ARCHIVE" }] },
    ];
    // Filtre par recherche
    if (searchTerm) {
      conditions.push({
        OR: [
          { numero: { contains: searchTerm, mode: "insensitive" } },
          { objet: { contains: searchTerm, mode: "insensitive" } },
          { nomExpediteur: { contains: searchTerm, mode: "insensitive" } },
        ],
      });
    }

    // Filtre par coordination
    if (coordinationId) {
      conditions.push({ coordinationId: coordinationId });
    }

    // Filtre par date
    if (dateDebut || dateFin) {
      const dateFilter: { gte?: Date; lte?: Date } = {};
      if (dateDebut) dateFilter.gte = new Date(dateDebut);
      if (dateFin) dateFilter.lte = new Date(dateFin);
      conditions.push({ dateCloture: dateFilter });
    }

    // Filtre par année
    if (annee) {
      const anneeInt = parseInt(annee);
      conditions.push({
        dateCloture: {
          gte: new Date(anneeInt, 0, 1),
          lte: new Date(anneeInt, 11, 31),
        },
      });
    }

    // Construction finale de la clause WHERE
    const whereClause =
      conditions.length > 1 ? { AND: conditions } : conditions[0];

    const dossiersArchives = await prisma.dossier.findMany({
      where: whereClause,
      include: {
        coordination: {
          select: {
            id: true,
            nom: true,
            couleur: true,
          },
        },
        assigneA: {
          select: {
            id: true,
            nom: true,
            prenom: true,
          },
        },
        documents: {
          select: {
            id: true,
            type: true,
            tailleFichier: true,
          },
        },
        _count: {
          select: {
            documents: true,
            actionsTraitement: true,
          },
        },
      },
      orderBy: {
        dateCloture: "desc",
      },
      take: 100,
    });

    // Calcul des statistiques
    const stats = await calculerStatsArchives();

    return NextResponse.json({
      success: true,
      data: {
        dossiers: dossiersArchives.map((dossier) =>
          formatDossierArchive(dossier as unknown as DossierComplet)
        ),
        stats,
        pagination: {
          total: dossiersArchives.length,
          page: 1,
          limit: 100,
        },
      },
    });
  } catch (error) {
    console.error("Erreur archives:", error);
    return NextResponse.json(
      { success: false, error: "Erreur lors de la récupération des archives" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await AuthServerService.getCurrentUser();
    if (!user || !["SUPER_ADMIN", "DIRECTEUR_CABINET"].includes(user.role)) {
      return NextResponse.json(
        { success: false, error: "Non autorisé" },
        { status: 401 }
      );
    }

    const { dossierId } = await request.json();

    if (!dossierId) {
      return NextResponse.json(
        { success: false, error: "ID dossier manquant" },
        { status: 400 }
      );
    }

    // Restaurer le dossier
    const dossierRestaure = await prisma.dossier.update({
      where: { id: dossierId },
      data: {
        statut: "ATTENTE_ATTRIBUTION",
      },
      include: {
        coordination: {
          select: { nom: true },
        },
        assigneA: {
          select: {
            nom: true,
            prenom: true,
          },
        },
        documents: {
          select: {
            tailleFichier: true,
          },
        },
        _count: {
          select: {
            documents: true,
          },
        },
      },
    });

    // Journaliser l'action
    await prisma.journalAudit.create({
      data: {
        action: "RESTAURATION_ARCHIVE",
        entite: "Dossier",
        entiteId: dossierId,
        utilisateurId: user.id,
        messageErreur: null,
        reussi: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        message: "Dossier restauré avec succès",
        dossier: formatDossierArchive(
          dossierRestaure as unknown as DossierComplet
        ),
      },
    });
  } catch (error) {
    console.error("Erreur restauration:", error);
    return NextResponse.json(
      { success: false, error: "Erreur lors de la restauration" },
      { status: 500 }
    );
  }
}

/**
 * Calcule les statistiques des archives
 */
async function calculerStatsArchives() {
  const [totalDossiers, dossiersClotures, dossiersArchives, tailleTotale] =
    await Promise.all([
      prisma.dossier.count({
        where: {
          OR: [{ statut: "CLOTURE" }, { statut: "ARCHIVE" }],
        },
      }),
      prisma.dossier.count({
        where: {
          statut: "CLOTURE",
        },
      }),
      prisma.dossier.count({
        where: {
          statut: "ARCHIVE",
        },
      }),
      prisma.document.aggregate({
        where: {
          dossier: {
            OR: [{ statut: "CLOTURE" }, { statut: "ARCHIVE" }],
          },
        },
        _sum: {
          tailleFichier: true,
        },
      }),
    ]);

  const dossiersDestructibles = await prisma.dossier.count({
    where: {
      statut: "CLOTURE",
      dateCloture: {
        lte: new Date(Date.now() - 3 * 365 * 24 * 60 * 60 * 1000),
      },
    },
  });

  const dossiersAConserver = await prisma.dossier.count({
    where: {
      OR: [
        { statut: "CLOTURE", priorite: "URGENT" },
        { statut: "CLOTURE", typeExpediteur: "ADMINISTRATION" },
        { statut: "ARCHIVE", priorite: "URGENT" },
        { statut: "ARCHIVE", typeExpediteur: "ADMINISTRATION" },
      ],
    },
  });

  return {
    total: totalDossiers,
    archive: dossiersArchives,
    cloture: dossiersClotures,
    destructible: dossiersDestructibles,
    conserve: dossiersAConserver,
    tailleTotale: formatTaille(tailleTotale._sum.tailleFichier || 0),
    moyenneDocuments: await calculerMoyenneDocuments(),
  };
}

/**
 * Calcule la moyenne des documents par dossier archivé
 */
async function calculerMoyenneDocuments(): Promise<number> {
  const dossiersAvecDocuments = await prisma.dossier.findMany({
    where: {
      OR: [{ statut: "CLOTURE" }, { statut: "ARCHIVE" }],
    },
    include: {
      _count: {
        select: {
          documents: true,
        },
      },
    },
  });

  if (dossiersAvecDocuments.length === 0) return 0;

  const totalDocuments = dossiersAvecDocuments.reduce(
    (sum, dossier) => sum + dossier._count.documents,
    0
  );

  return Math.round(totalDocuments / dossiersAvecDocuments.length);
}

/**
 * Formate la taille en format lisible
 */
function formatTaille(tailleOctets: number): string {
  if (tailleOctets >= 1024 * 1024 * 1024) {
    return `${(tailleOctets / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  } else if (tailleOctets >= 1024 * 1024) {
    return `${(tailleOctets / (1024 * 1024)).toFixed(1)} MB`;
  } else if (tailleOctets >= 1024) {
    return `${(tailleOctets / 1024).toFixed(1)} KB`;
  }
  return `${tailleOctets} B`;
}

/**
 * Formate un dossier pour l'API archives
 */
function formatDossierArchive(dossier: DossierComplet): DossierFormate {
  const tailleDocuments = dossier.documents.reduce(
    (sum: number, doc: DocumentArchive) => sum + (doc.tailleFichier || 0),
    0
  );

  let statutArchivage = "ARCHIVE";

  if (dossier.dateCloture) {
    const ageJours = Math.floor(
      (Date.now() - dossier.dateCloture.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (dossier.statut === "CLOTURE") {
      if (ageJours > 365 * 3) {
        statutArchivage = "DESTRUCTIBLE";
      } else if (
        dossier.priorite === "URGENT" ||
        dossier.typeExpediteur === "ADMINISTRATION"
      ) {
        statutArchivage = "CONSERVE";
      } else {
        statutArchivage = "ARCHIVE";
      }
    }
  }

  return {
    id: dossier.id,
    numero: dossier.numero,
    objet: dossier.objet,
    typeExpediteur: dossier.typeExpediteur,
    nomExpediteur: dossier.nomExpediteur,
    coordination: dossier.coordination.nom,
    coordinationId: dossier.coordination.id,
    coordinationCouleur: dossier.coordination.couleur,
    dateCloture: dossier.dateCloture,
    dateArchivage: dossier.dateArchivage || null,
    dureeConservation: calculerDureeConservation({
      typeExpediteur: dossier.typeExpediteur,
    }),
    statut: statutArchivage,
    documents: dossier._count.documents,
    taille: formatTaille(tailleDocuments),
    assigneA: dossier.assigneA
      ? `${dossier.assigneA.prenom} ${dossier.assigneA.nom}`
      : "Non assigné",
  };
}

/**
 * Calcule la durée de conservation selon le type de dossier
 */
function calculerDureeConservation(dossier: DossierPourConservation): number {
  switch (dossier.typeExpediteur) {
    case "ADMINISTRATION":
      return 10;
    case "ENTREPRISE":
      return 7;
    case "ONG":
      return 5;
    case "CITOYEN":
    default:
      return 3;
  }
}
