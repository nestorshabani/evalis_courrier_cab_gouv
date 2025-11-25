//src/lib/rapport-generator.ts
import ExcelJS from "exceljs";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  RapportInstantaneData,
  Alerte,
  ActiviteRecent,
} from "@/types/rapports";

// Définir l'interface pour jsPDF avec autoTable
interface AutoTableOptions {
  startY?: number;
  head?: string[][];
  body?: (string | number)[][];
  theme?: "striped" | "grid" | "plain";
  headStyles?: {
    fillColor?: number[];
    textColor?: number[];
    fontStyle?: string;
  };
  styles?: {
    fontSize?: number;
    cellPadding?: number;
  };
}

interface ExtendedJsPDF extends jsPDF {
  lastAutoTable?: {
    finalY: number;
  };
}

// Étendre jsPDF avec autoTable
declare module "jspdf" {
  interface jsPDF {
    lastAutoTable?: { finalY: number };
    autoTable: (options: AutoTableOptions) => void;
  }
}

export class RapportGenerator {
  /**
   * Génère un rapport Excel professionnel
   */
  static async generateExcel(rapport: RapportInstantaneData): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();

    // Métadonnées du document
    workbook.creator = "Cabinet du Gouverneur";
    workbook.title = "Rapport Instantané";
    workbook.created = new Date();

    // 📊 FEUILLE 1 : INDICATEURS PRINCIPAUX
    const indicateursSheet = workbook.addWorksheet("Indicateurs Principaux");

    // En-tête stylisé
    indicateursSheet.mergeCells("A1:D2");
    indicateursSheet.getCell("A1").value =
      "RAPPORT INSTANTANÉ - CABINET DU GOUVERNEUR";
    indicateursSheet.getCell("A1").font = {
      size: 16,
      bold: true,
      color: { argb: "FFFFFF" },
    };
    indicateursSheet.getCell("A1").fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "2E5BFF" },
    };
    indicateursSheet.getCell("A1").alignment = {
      horizontal: "center",
      vertical: "middle",
    };

    // Indicateurs principaux
    indicateursSheet.addRow([""]);
    indicateursSheet.addRow(["INDICATEURS PRINCIPAUX", "", "", ""]);
    indicateursSheet.addRow([
      "Dossiers Actifs",
      rapport.indicateurs.totalDossiersActifs,
      "Dossiers en Retard",
      rapport.indicateurs.dossiersEnRetard,
    ]);
    indicateursSheet.addRow([
      "Dossiers en Attente",
      rapport.indicateurs.dossiersEnAttente,
      "Taux de Retard",
      `${rapport.indicateurs.tauxRetard.toFixed(1)}%`,
    ]);
    indicateursSheet.addRow([
      "Courriers Entrants",
      rapport.indicateurs.courriersEntrantsNonTraites,
      "Courriers Sortants",
      rapport.indicateurs.courriersSortantsNonTraites,
    ]);

    // Style des indicateurs
    indicateursSheet.getRow(4).font = { bold: true };
    indicateursSheet.getRow(5).font = { bold: true };
    indicateursSheet.getRow(6).font = { bold: true };

    // 📈 FEUILLE 2 : RÉPARTITION DES DOSSIERS
    const repartitionSheet = workbook.addWorksheet("Répartition Dossiers");

    repartitionSheet.addRow(["STATUT DOSSIER", "QUANTITÉ"]);
    Object.entries(rapport.repartition.dossiers).forEach(([statut, count]) => {
      repartitionSheet.addRow([this.formatStatut(statut), count]);
    });

    // 🚨 FEUILLE 3 : ALERTES CRITIQUES
    if (rapport.alertes.length > 0) {
      const alertesSheet = workbook.addWorksheet("Alertes Critiques");

      alertesSheet.addRow([
        "NUMÉRO",
        "OBJET",
        "COORDINATION",
        "ASSIGNÉ À",
        "JOURS RETARD",
        "PRIORITÉ",
      ]);
      rapport.alertes.forEach((alerte: Alerte) => {
        alertesSheet.addRow([
          alerte.numero,
          alerte.objet,
          alerte.coordination,
          alerte.assigneA,
          alerte.joursRetard,
          alerte.priorite,
        ]);
      });
    }

    // 📋 FEUILLE 4 : ACTIVITÉ RÉCENTE
    const activiteSheet = workbook.addWorksheet("Activité Récente");

    activiteSheet.addRow([
      "TYPE",
      "DESCRIPTION",
      "UTILISATEUR",
      "DOSSIER",
      "HEURE",
    ]);
    rapport.activiteRecent.forEach((activite: ActiviteRecent) => {
      activiteSheet.addRow([
        this.formatTypeAction(activite.type),
        activite.description,
        activite.utilisateur,
        activite.dossier || "N/A",
        activite.heure,
      ]);
    });

    // Ajuster les largeurs de colonnes
    indicateursSheet.columns = [
      { width: 25 },
      { width: 15 },
      { width: 25 },
      { width: 15 },
    ];

    // Générer le buffer Excel
    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

  /**
   * Génère un rapport PDF professionnel
   */
  static async generatePDF(rapport: RapportInstantaneData): Promise<Buffer> {
    const doc = new jsPDF() as ExtendedJsPDF;

    // En-tête du document
    doc.setFontSize(20);
    doc.setTextColor(40, 40, 40);
    doc.text("RAPPORT INSTANTANÉ", 105, 20, { align: "center" });

    doc.setFontSize(12);
    doc.setTextColor(100, 100, 100);
    doc.text("Cabinet du Gouverneur", 105, 30, { align: "center" });
    doc.text(
      `Généré le ${new Date(rapport.timestamp).toLocaleDateString("fr-FR")}`,
      105,
      37,
      { align: "center" }
    );

    let yPosition = 50;

    // 📊 INDICATEURS PRINCIPAUX
    doc.setFontSize(14);
    doc.setTextColor(40, 40, 40);
    doc.text("INDICATEURS PRINCIPAUX", 14, yPosition);
    yPosition += 10;

    const indicateursData = [
      ["Dossiers Actifs", rapport.indicateurs.totalDossiersActifs.toString()],
      ["Dossiers en Retard", rapport.indicateurs.dossiersEnRetard.toString()],
      ["Dossiers en Attente", rapport.indicateurs.dossiersEnAttente.toString()],
      ["Taux de Retard", `${rapport.indicateurs.tauxRetard.toFixed(1)}%`],
      [
        "Courriers Entrants",
        rapport.indicateurs.courriersEntrantsNonTraites.toString(),
      ],
      [
        "Courriers Sortants",
        rapport.indicateurs.courriersSortantsNonTraites.toString(),
      ],
    ];

    // Utiliser autoTable directement
    autoTable(doc, {
      startY: yPosition,
      head: [["Indicateur", "Valeur"]],
      body: indicateursData,
      theme: "grid",
      headStyles: { fillColor: [46, 91, 255] },
      styles: { fontSize: 10, cellPadding: 3 },
    });

    // Récupérer la position finale
    const lastAutoTable = doc.lastAutoTable;
    yPosition = lastAutoTable?.finalY
      ? lastAutoTable.finalY + 15
      : yPosition + 15;

    // 🚨 ALERTES CRITIQUES
    if (rapport.alertes.length > 0) {
      doc.setFontSize(14);
      doc.text("ALERTES CRITIQUES", 14, yPosition);
      yPosition += 10;

      const alertesData = rapport.alertes.map((alerte: Alerte) => [
        alerte.numero,
        alerte.objet.substring(0, 30) + (alerte.objet.length > 30 ? "..." : ""),
        alerte.coordination,
        alerte.assigneA,
        `+${alerte.joursRetard}j`,
      ]);

      autoTable(doc, {
        startY: yPosition,
        head: [["Numéro", "Objet", "Coordination", "Assigné à", "Retard"]],
        body: alertesData,
        theme: "grid",
        headStyles: { fillColor: [255, 77, 79] },
        styles: { fontSize: 8, cellPadding: 2 },
      });

      const lastAlertesTable = doc.lastAutoTable;
      yPosition = lastAlertesTable?.finalY
        ? lastAlertesTable.finalY + 15
        : yPosition + 15;
    }

    // 📈 MÉTRIQUES DE PERFORMANCE
    doc.setFontSize(14);
    doc.text("MÉTRIQUES DE PERFORMANCE", 14, yPosition);
    yPosition += 10;

    const performanceData = [
      [
        "Temps réponse moyen",
        `${rapport.metriquesPerformance.tempsReponseMoyen.toFixed(1)}h`,
      ],
      [
        "Taux de résolution",
        `${Math.round(rapport.metriquesPerformance.tauxResolution)}%`,
      ],
      [
        "Utilisateurs actifs",
        rapport.metriquesPerformance.chargeUtilisateurs.length.toString(),
      ],
    ];

    autoTable(doc, {
      startY: yPosition,
      head: [["Métrique", "Valeur"]],
      body: performanceData,
      theme: "grid",
      headStyles: { fillColor: [56, 161, 105] },
      styles: { fontSize: 10, cellPadding: 3 },
    });

    // Pied de page
    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150, 150, 150);
      doc.text(`Page ${i} sur ${pageCount}`, 105, 290, { align: "center" });
    }

    const pdfBuffer = doc.output("arraybuffer");
    return Buffer.from(pdfBuffer);
  }

  /**
   * Formate les statuts pour l'affichage
   */
  private static formatStatut(statut: string): string {
    const statuts: Record<string, string> = {
      ENREGISTRE: "Enregistré",
      ATTENTE_ATTRIBUTION: "En attente attribution",
      ATTRIBUE: "Attribué",
      EN_TRAITEMENT: "En traitement",
      EN_VALIDATION: "En validation",
      VALIDE: "Validé",
      CLOTURE: "Clôturé",
    };
    return statuts[statut] || statut;
  }

  /**
   * Formate les types d'action
   */
  private static formatTypeAction(type: string): string {
    const types: Record<string, string> = {
      CREATION_DOSSIER: "Création dossier",
      ATTRIBUTION: "Attribution",
      PRISE_EN_CHARGE: "Prise en charge",
      ANALYSE: "Analyse",
      REDACTION: "Rédaction",
      VALIDATION: "Validation",
      CLOTURE: "Clôture",
    };
    return types[type] || type;
  }
}
