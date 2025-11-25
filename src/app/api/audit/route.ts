// src/app/api/audit/route.ts
import { NextRequest, NextResponse } from "next/server";
import { AuthServerService } from "@/lib/auth-server";
import { prisma } from "@/lib/db";

interface JournalAuditResponse {
  id: string;
  dateCreation: string;
  utilisateur: {
    nom: string;
    prenom?: string;
  };
  action: string;
  entite: string;
  entiteId?: string;
  adresseIP?: string;
  agentUtilisateur?: string;
  messageErreur?: string;
  reussi: boolean;
}

interface AuditStats {
  total: number;
  succes: number;
  echecs: number;
  alertes: number;
}

interface WhereCondition {
  OR?: Array<{
    action?: { contains: string; mode: "insensitive" };
    entite?: { contains: string; mode: "insensitive" };
    messageErreur?: { contains: string; mode: "insensitive" };
    utilisateur?: {
      nom?: { contains: string; mode: "insensitive" };
      prenom?: { contains: string; mode: "insensitive" };
    };
  }>;
  reussi?: boolean;
  entite?: string;
  dateCreation?: {
    gte?: Date;
    lte?: Date;
  };
  AND?: WhereCondition[];
}

export async function GET(request: NextRequest) {
  try {
    const user = await AuthServerService.getCurrentUser();
    if (!user || !["SUPER_ADMIN", "DIRECTEUR_CABINET"].includes(user.role)) {
      return NextResponse.json(
        { success: false, error: "Accès non autorisé" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const searchTerm = searchParams.get("search") || "";
    const statut = searchParams.get("statut");
    const entite = searchParams.get("entite");
    const dateDebut = searchParams.get("dateDebut");
    const dateFin = searchParams.get("dateFin");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");
    const skip = (page - 1) * limit;

    // Construction de la clause WHERE
    const whereConditions: WhereCondition[] = [];

    // Filtre par recherche
    if (searchTerm) {
      whereConditions.push({
        OR: [
          { action: { contains: searchTerm, mode: "insensitive" } },
          { entite: { contains: searchTerm, mode: "insensitive" } },
          { messageErreur: { contains: searchTerm, mode: "insensitive" } },
          {
            utilisateur: {
              nom: { contains: searchTerm, mode: "insensitive" },
            },
          },
          {
            utilisateur: {
              prenom: { contains: searchTerm, mode: "insensitive" },
            },
          },
        ],
      });
    }

    // Filtre par statut
    if (statut === "SUCCES") {
      whereConditions.push({ reussi: true });
    } else if (statut === "ECHEC") {
      whereConditions.push({ reussi: false });
    }

    // Filtre par entité
    if (entite) {
      whereConditions.push({ entite });
    }

    // Filtre par date
    if (dateDebut || dateFin) {
      const dateFilter: { gte?: Date; lte?: Date } = {};
      if (dateDebut) dateFilter.gte = new Date(dateDebut);
      if (dateFin) dateFilter.lte = new Date(dateFin);
      whereConditions.push({ dateCreation: dateFilter });
    }

    const whereClause: WhereCondition =
      whereConditions.length > 0 ? { AND: whereConditions } : {};

    // Récupération des journaux d'audit
    const [journaux, total] = await Promise.all([
      prisma.journalAudit.findMany({
        where: whereClause,
        include: {
          utilisateur: {
            select: {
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
      prisma.journalAudit.count({ where: whereClause }),
    ]);

    // Calcul des statistiques
    const stats = await calculerStatsAudit();

    // Formatage de la réponse
    const journauxFormates: JournalAuditResponse[] = journaux.map(
      (journal) => ({
        id: journal.id,
        dateCreation: journal.dateCreation.toISOString(),
        utilisateur: {
          nom: journal.utilisateur.nom,
          prenom: journal.utilisateur.prenom || undefined,
        },
        action: journal.action,
        entite: journal.entite,
        entiteId: journal.entiteId || undefined,
        adresseIP: journal.adresseIP || undefined,
        agentUtilisateur: journal.agentUtilisateur || undefined,
        messageErreur: journal.messageErreur || undefined,
        reussi: journal.reussi,
      })
    );

    return NextResponse.json({
      success: true,
      data: {
        journaux: journauxFormates,
        stats,
        pagination: {
          total,
          page,
          limit,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error("Erreur récupération audit:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Erreur lors de la récupération des journaux d'audit",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await AuthServerService.getCurrentUser(); // ✅ Correction
    if (!user || !["SUPER_ADMIN", "DIRECTEUR_CABINET"].includes(user.role)) {
      return NextResponse.json(
        { success: false, error: "Accès non autorisé" },
        { status: 403 }
      );
    }

    const { dateDebut, dateFin, format = "csv" } = await request.json();

    const whereConditions: WhereCondition[] = [];

    if (dateDebut || dateFin) {
      const dateFilter: { gte?: Date; lte?: Date } = {};
      if (dateDebut) dateFilter.gte = new Date(dateDebut);
      if (dateFin) dateFilter.lte = new Date(dateFin);
      whereConditions.push({ dateCreation: dateFilter });
    }

    const whereClause: WhereCondition =
      whereConditions.length > 0 ? { AND: whereConditions } : {};

    const journaux = await prisma.journalAudit.findMany({
      where: whereClause,
      include: {
        utilisateur: {
          select: {
            nom: true,
            prenom: true,
            email: true,
            role: true,
          },
        },
      },
      orderBy: {
        dateCreation: "desc",
      },
    });

    // Journaliser l'export
    await prisma.journalAudit.create({
      data: {
        action: "EXPORT_AUDIT",
        entite: "Audit",
        utilisateurId: user.id,
        adresseIP: request.headers.get("x-forwarded-for") || "unknown",
        agentUtilisateur: request.headers.get("user-agent") || "unknown",
        reussi: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        message: "Export généré avec succès",
        format,
        total: journaux.length,
        periode: {
          dateDebut,
          dateFin,
        },
      },
    });
  } catch (error) {
    console.error("Erreur export audit:", error);
    return NextResponse.json(
      { success: false, error: "Erreur lors de l'export des journaux d'audit" },
      { status: 500 }
    );
  }
}

async function calculerStatsAudit(): Promise<AuditStats> {
  const [total, succes, echecs] = await Promise.all([
    prisma.journalAudit.count(),
    prisma.journalAudit.count({ where: { reussi: true } }),
    prisma.journalAudit.count({ where: { reussi: false } }),
  ]);

  // Alertes : échecs récents (24h) et actions critiques
  const alertes = await prisma.journalAudit.count({
    where: {
      OR: [
        {
          reussi: false,
          dateCreation: {
            gte: new Date(Date.now() - 24 * 60 * 60 * 1000),
          },
        },
        {
          action: {
            in: ["SUPPRESSION", "MODIFICATION_DROITS", "TENTATIVE_CONNEXION"],
          },
          dateCreation: {
            gte: new Date(Date.now() - 24 * 60 * 60 * 1000),
          },
        },
      ],
    },
  });

  return {
    total,
    succes,
    echecs,
    alertes,
  };
}
