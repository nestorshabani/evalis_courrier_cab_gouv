// src/app/api/dossiers/export/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { AuthService } from "@/lib/auth";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import * as XLSX from "xlsx";
import { Prisma, StatutDossier, PrioriteDossier } from "@prisma/client";

interface ExportFilters {
  statut?: StatutDossier;
  priorite?: PrioriteDossier;
  coordinationId?: string;
}

export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get("authorization")?.replace("Bearer ", "");
    if (!token) {
      return NextResponse.json(
        { success: false, error: "Token manquant" },
        { status: 401 }
      );
    }

    const user = await AuthService.verifyToken(token);
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Token invalide" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const {
      format,
      filters,
      dossierIds,
    }: {
      format: string;
      filters?: ExportFilters;
      dossierIds?: string[];
    } = body;

    if (!format) {
      return NextResponse.json(
        { success: false, error: "Format d'export requis" },
        { status: 400 }
      );
    }

    // Construire les filtres avec les types Prisma exacts
    const where: Prisma.DossierWhereInput = {};

    if (filters?.statut) where.statut = filters.statut;
    if (filters?.priorite) where.priorite = filters.priorite;
    if (filters?.coordinationId) where.coordinationId = filters.coordinationId;
    if (dossierIds && dossierIds.length > 0) where.id = { in: dossierIds };

    // Récupérer les dossiers avec le bon typage
    const dossiers = await prisma.dossier.findMany({
      where,
      include: {
        coordination: { select: { nom: true } },
        assigneA: { select: { nom: true, prenom: true } },
        traitePar: { select: { nom: true, prenom: true } },
      },
      orderBy: { dateCreation: "desc" },
    });

    if (format === "pdf") {
      const pdfBuffer = await generatePDF(dossiers);

      return new NextResponse(Buffer.from(pdfBuffer), {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="dossiers-${
            new Date().toISOString().split("T")[0]
          }.pdf"`,
        },
      });
    }

    if (format === "excel") {
      const excelBuffer = await generateExcel(dossiers);

      return new NextResponse(Buffer.from(excelBuffer), {
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="dossiers-${
            new Date().toISOString().split("T")[0]
          }.xlsx"`,
        },
      });
    }

    return NextResponse.json(
      { success: false, error: "Format non supporté" },
      { status: 400 }
    );
  } catch (error: unknown) {
    console.error("Erreur export dossiers:", error);
    return NextResponse.json(
      { success: false, error: "Erreur lors de l'export" },
      { status: 500 }
    );
  }
}

// Utiliser le type exact retourné par Prisma
type DossierExport = Prisma.DossierGetPayload<{
  include: {
    coordination: { select: { nom: true } };
    assigneA: { select: { nom: true; prenom: true } };
    traitePar: { select: { nom: true; prenom: true } };
  };
}>;

// Générer PDF
async function generatePDF(dossiers: DossierExport[]): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  let currentPage = pdfDoc.addPage([595.28, 841.89]); // A4
  const { height } = currentPage.getSize();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  let yPosition = height - 50;

  // Titre
  currentPage.drawText("LISTE DES DOSSIERS - CABINET DU GOUVERNEUR", {
    x: 50,
    y: yPosition,
    size: 16,
    font: boldFont,
    color: rgb(0, 0, 0),
  });
  yPosition -= 30;

  // Date génération
  currentPage.drawText(`Généré le ${new Date().toLocaleDateString("fr-FR")}`, {
    x: 50,
    y: yPosition,
    size: 10,
    font: font,
    color: rgb(0.5, 0.5, 0.5),
  });
  yPosition -= 40;

  // En-têtes de colonnes
  const headers = [
    "N° Dossier",
    "Objet",
    "Statut",
    "Priorité",
    "Assigné à",
    "Date dépôt",
  ];
  const columnWidths = [80, 200, 80, 60, 100, 80];
  let xPosition = 50;

  headers.forEach((header, index) => {
    currentPage.drawText(header, {
      x: xPosition,
      y: yPosition,
      size: 10,
      font: boldFont,
      color: rgb(0, 0, 0),
    });
    xPosition += columnWidths[index];
  });

  yPosition -= 20;

  // Données
  for (const dossier of dossiers) {
    if (yPosition < 50) {
      // Nouvelle page
      currentPage = pdfDoc.addPage([595.28, 841.89]);
      yPosition = height - 50;

      // Redessiner les en-têtes sur la nouvelle page
      xPosition = 50;
      headers.forEach((header, index) => {
        currentPage.drawText(header, {
          x: xPosition,
          y: yPosition,
          size: 10,
          font: boldFont,
          color: rgb(0, 0, 0),
        });
        xPosition += columnWidths[index];
      });
      yPosition -= 20;
    }

    xPosition = 50;
    const assigneANom = dossier.assigneA
      ? `${dossier.assigneA.prenom || ""} ${dossier.assigneA.nom}`.trim()
      : "Non assigné";

    const rowData = [
      dossier.numero,
      dossier.objet.substring(0, 30) + (dossier.objet.length > 30 ? "..." : ""),
      dossier.statut,
      dossier.priorite,
      assigneANom,
      new Date(dossier.dateDepot).toLocaleDateString("fr-FR"),
    ];

    rowData.forEach((text, index) => {
      currentPage.drawText(text, {
        x: xPosition,
        y: yPosition,
        size: 8,
        font: font,
        color: rgb(0, 0, 0),
      });
      xPosition += columnWidths[index];
    });

    yPosition -= 15;
  }

  return await pdfDoc.save();
}

// Générer Excel
async function generateExcel(dossiers: DossierExport[]): Promise<Buffer> {
  const data = dossiers.map((dossier) => {
    const assigneANom = dossier.assigneA
      ? `${dossier.assigneA.prenom || ""} ${dossier.assigneA.nom}`.trim()
      : "";

    const traiteParNom = dossier.traitePar
      ? `${dossier.traitePar.prenom || ""} ${dossier.traitePar.nom}`.trim()
      : "";

    return {
      "N° Dossier": dossier.numero,
      Objet: dossier.objet,
      Description: dossier.description || "",
      Statut: dossier.statut,
      Priorité: dossier.priorite,
      Coordination: dossier.coordination.nom,
      "Assigné à": assigneANom,
      "Traité par": traiteParNom,
      "Date dépôt": new Date(dossier.dateDepot).toLocaleDateString("fr-FR"),
      "Date attribution": dossier.dateAttribution
        ? new Date(dossier.dateAttribution).toLocaleDateString("fr-FR")
        : "",
      "Date validation": dossier.dateValidation
        ? new Date(dossier.dateValidation).toLocaleDateString("fr-FR")
        : "",
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Dossiers");

  // Style des colonnes
  const columnWidths = [
    { wch: 15 }, // N° Dossier
    { wch: 40 }, // Objet
    { wch: 50 }, // Description
    { wch: 15 }, // Statut
    { wch: 10 }, // Priorité
    { wch: 20 }, // Coordination
    { wch: 20 }, // Assigné à
    { wch: 20 }, // Traité par
    { wch: 12 }, // Date dépôt
    { wch: 12 }, // Date attribution
    { wch: 12 }, // Date validation
  ];
  worksheet["!cols"] = columnWidths;

  return XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
}
