// src/app/api/courriers/export/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";
import {
  StatutCourrier,
  PrioriteCourrier,
  TypeCourrier,
  Prisma,
} from "@prisma/client";

interface ExportFiltres {
  type?: TypeCourrier;
  statut?: StatutCourrier;
  priorite?: PrioriteCourrier;
  coordinationProposeeId?: string;
  dateDebut?: string;
  dateFin?: string;
}

export async function GET(request: NextRequest) {
  try {
    const user = await AuthService.getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const filtres: ExportFiltres = {
      type: (searchParams.get("type") as TypeCourrier) || undefined,
      statut: (searchParams.get("statut") as StatutCourrier) || undefined,
      priorite: (searchParams.get("priorite") as PrioriteCourrier) || undefined,
      coordinationProposeeId:
        searchParams.get("coordinationProposeeId") || undefined,
      dateDebut: searchParams.get("dateDebut") || undefined,
      dateFin: searchParams.get("dateFin") || undefined,
    };

    // Construire les conditions de recherche
    const where: Prisma.CourrierWhereInput = {};

    if (filtres.type) where.type = filtres.type;
    if (filtres.statut) where.statut = filtres.statut;
    if (filtres.priorite) where.priorite = filtres.priorite;
    if (filtres.coordinationProposeeId)
      where.coordinationProposeeId = filtres.coordinationProposeeId;

    if (filtres.dateDebut || filtres.dateFin) {
      where.dateReception = {};
      if (filtres.dateDebut)
        where.dateReception.gte = new Date(filtres.dateDebut);
      if (filtres.dateFin) {
        const dateFin = new Date(filtres.dateFin);
        dateFin.setHours(23, 59, 59, 999);
        where.dateReception.lte = dateFin;
      }
    }

    // Récupérer les courriers avec les relations nécessaires
    const courriers = await prisma.courrier.findMany({
      where,
      include: {
        coordinationProposee: { select: { nom: true } },
        enregistrePar: { select: { nom: true, prenom: true } },
        documents: { select: { nomFichier: true } },
        _count: {
          select: {
            documents: true,
            actionsTraitement: true,
          },
        },
      },
      orderBy: { dateReception: "desc" },
    });

    // Formater les données pour l'export
    const data = courriers.map((courrier) => ({
      Numéro: courrier.numero,
      Type: courrier.type === "ENTRANT" ? "Entrant" : "Sortant",
      Objet: courrier.objet,
      Expéditeur: courrier.nomExpediteur,
      Contact: courrier.contactExpediteur || "",
      Coordination: courrier.coordinationProposee?.nom || "",
      Statut: courrier.statut,
      Priorité: courrier.priorite,
      "Date Réception": courrier.dateReception.toLocaleDateString("fr-FR"),
      "Enregistré par": `${courrier.enregistrePar.prenom} ${courrier.enregistrePar.nom}`,
      "Nombre documents": courrier._count.documents,
      "Nombre actions": courrier._count.actionsTraitement,
      "Mots-clés": courrier.motsCles.join(", "),
      Commentaires: courrier.commentaires || "",
    }));

    // Générer le CSV
    const headers = Object.keys(data[0] || {});
    const csvContent = [
      headers.join(","),
      ...data.map((row) =>
        headers
          .map((header) => {
            const value = row[header as keyof typeof row];
            return `"${String(value).replace(/"/g, '""')}"`;
          })
          .join(",")
      ),
    ].join("\n");

    await prisma.journalAudit.create({
      data: {
        action: "EXPORT_COURRIERS",
        entite: "Courrier",
        entiteId: null,
        utilisateurId: user.id,
        reussi: true,
        messageErreur: JSON.stringify({
          filtres,
          nombreCourriers: courriers.length,
          typeExport: "CSV",
        }),
      },
    });

    // Retourner le fichier
    const filename = `courriers-export-${
      new Date().toISOString().split("T")[0]
    }.csv`;

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("Erreur export courriers:", error);

    // Journalisation de l'erreur
    try {
      await prisma.journalAudit.create({
        data: {
          action: "EXPORT_COURRIERS",
          entite: "Courrier",
          entiteId: null,
          utilisateurId: "system",
          reussi: false,
          messageErreur:
            error instanceof Error ? error.message : "Erreur inconnue",
        },
      });
    } catch (journalError) {
      console.error("Erreur journalisation:", journalError);
    }

    return NextResponse.json(
      { error: "Erreur lors de l'export des courriers" },
      { status: 500 }
    );
  }
}
