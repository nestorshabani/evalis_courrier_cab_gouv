// src/app/dashboard/archives/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Archive,
  Search,
  Download,
  Calendar,
  FileText,
  RotateCcw,
  FolderOpen,
  BarChart3,
  Clock,
  CheckCircle,
  AlertTriangle,
  Loader2,
  FileSpreadsheet,
  FileDown,
  Shield,
} from "lucide-react";
import { toast } from "sonner";

interface DossierArchive {
  id: string;
  numero: string;
  objet: string;
  typeExpediteur: string;
  nomExpediteur: string;
  coordination: string;
  coordinationId: string;
  coordinationCouleur?: string;
  dateCloture: string;
  dateArchivage: string;
  dureeConservation: number;
  statut: "ARCHIVE" | "DESTRUCTIBLE" | "CONSERVE";
  documents: number;
  taille: string;
  assigneA: string;
}

interface StatsArchives {
  total: number;
  archive: number;
  destructible: number;
  conserve: number;
  tailleTotale: string;
  moyenneDocuments: number;
}

interface Coordination {
  id: string;
  nom: string;
}

export default function ArchivesPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filtres, setFiltres] = useState({
    coordination: "",
    annee: "",
    statut: "",
    dateDebut: "",
    dateFin: "",
  });
  const [loading, setLoading] = useState(true);
  const [dossiersArchives, setDossiersArchives] = useState<DossierArchive[]>(
    []
  );
  const [statsArchives, setStatsArchives] = useState<StatsArchives | null>(
    null
  );
  const [coordinations, setCoordinations] = useState<Coordination[]>([]);

  // Charger les données des archives
  const chargerArchives = useCallback(async () => {
    try {
      setLoading(true);

      const params = new URLSearchParams();
      if (searchTerm) params.append("search", searchTerm);
      if (filtres.coordination)
        params.append("coordinationId", filtres.coordination);
      if (filtres.statut) params.append("statut", filtres.statut);
      if (filtres.dateDebut) params.append("dateDebut", filtres.dateDebut);
      if (filtres.dateFin) params.append("dateFin", filtres.dateFin);
      if (filtres.annee) params.append("annee", filtres.annee);

      const response = await fetch(`/api/archives?${params}`);

      if (!response.ok) {
        throw new Error("Erreur lors du chargement des archives");
      }

      const data = await response.json();

      if (data.success) {
        setDossiersArchives(data.data.dossiers);
        setStatsArchives(data.data.stats);

        // Extraire les coordinations uniques avec typage correct
        const coordsUniques: Coordination[] = Array.from(
          new Map(
            data.data.dossiers.map((d: DossierArchive) => [
              d.coordinationId,
              {
                id: d.coordinationId,
                nom: d.coordination,
              } as Coordination,
            ])
          ).values()
        ) as Coordination[];

        setCoordinations(coordsUniques);
      }
    } catch (error) {
      console.error("Erreur chargement archives:", error);
      toast.error("Erreur lors du chargement des archives");
    } finally {
      setLoading(false);
    }
  }, [searchTerm, filtres]);

  // Restaurer un dossier
  const handleRestaurer = async (dossier: DossierArchive) => {
    try {
      const response = await fetch("/api/archives/restaurer", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ dossierId: dossier.id }),
      });

      const result = await response.json();

      if (result.success) {
        toast.success(`Dossier ${dossier.numero} restauré avec succès`);
        // Recharger les données
        chargerArchives();
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      console.error("Erreur restauration:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Erreur lors de la restauration"
      );
    }
  };

  // EXPORT EXCEL PROFESSIONNEL
  const handleExportExcel = async () => {
    try {
      const response = await fetch("/api/archives");
      if (!response.ok) throw new Error("Erreur récupération données");

      const result = await response.json();
      if (!result.success) throw new Error(result.error);

      // Charger la bibliothèque Excel
      const { utils, write } = await import("xlsx");

      // Préparer les données pour Excel
      const excelData = result.data.dossiers.map((dossier: DossierArchive) => ({
        "NUMÉRO DOSSIER": dossier.numero,
        OBJET: dossier.objet,
        "TYPE EXPÉDITEUR": dossier.typeExpediteur,
        "NOM EXPÉDITEUR": dossier.nomExpediteur,
        COORDINATION: dossier.coordination,
        "DATE CLÔTURE": new Date(dossier.dateCloture).toLocaleDateString(
          "fr-FR"
        ),
        "DATE ARCHIVAGE": new Date(dossier.dateArchivage).toLocaleDateString(
          "fr-FR"
        ),
        "DURÉE CONSERVATION (ANS)": dossier.dureeConservation,
        "STATUT ARCHIVAGE": dossier.statut,
        "NOMBRE DOCUMENTS": dossier.documents,
        "TAILLE DOCUMENTS": dossier.taille,
        "ASSIGNÉ À": dossier.assigneA,
      }));

      // Créer le classeur Excel
      const workbook = utils.book_new();

      // Feuille principale des données
      const worksheet = utils.json_to_sheet(excelData);
      utils.book_append_sheet(workbook, worksheet, "Archives");

      // Feuille des statistiques
      const statsData = [
        ["STATISTIQUES DES ARCHIVES"],
        [""],
        ["Total dossiers archivés", result.data.stats.total],
        ["Dossiers archivés", result.data.stats.archive],
        ["Dossiers destructibles", result.data.stats.destructible],
        ["Dossiers à conserver", result.data.stats.conserve],
        ["Taille totale", result.data.stats.tailleTotale],
        ["Moyenne documents/dossier", result.data.stats.moyenneDocuments],
        [""],
        ["Date d'export", new Date().toLocaleDateString("fr-FR")],
        ["Heure d'export", new Date().toLocaleTimeString("fr-FR")],
      ];
      const statsSheet = utils.aoa_to_sheet(statsData);
      utils.book_append_sheet(workbook, statsSheet, "Statistiques");

      // Générer le fichier Excel
      const excelBuffer = write(workbook, { bookType: "xlsx", type: "array" });
      const blob = new Blob([excelBuffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = `archives-cabinet-gouverneur-${
        new Date().toISOString().split("T")[0]
      }.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(downloadUrl);

      toast.success("Rapport Excel généré avec succès");
    } catch (error) {
      console.error("Erreur export Excel:", error);
      toast.error("Erreur lors de l'export Excel");
    }
  };

  // RAPPORT DE CONSERVATION PDF
  const handleRapportConservation = async () => {
    try {
      const response = await fetch("/api/archives");
      if (!response.ok) throw new Error("Erreur récupération données");

      const result = await response.json();
      if (!result.success) throw new Error(result.error);

      // Charger jsPDF
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF();

      // EN-TÊTE OFFICIEL
      doc.setFontSize(16);
      doc.setTextColor(0, 51, 102); // Bleu gouvernemental
      doc.text("RAPPORT DE CONSERVATION DES ARCHIVES", 20, 20);
      doc.setFontSize(10);
      doc.setTextColor(100, 100, 100);
      doc.text("CABINET DU GOUVERNEUR - MANIEMA", 20, 28);
      doc.text(
        `Date du rapport: ${new Date().toLocaleDateString("fr-FR")}`,
        20,
        35
      );

      // STATISTIQUES GLOBALES
      doc.setFontSize(12);
      doc.setTextColor(0, 0, 0);
      doc.text("STATISTIQUES GLOBALES", 20, 50);

      doc.setFontSize(10);
      doc.text(`Total dossiers archivés: ${result.data.stats.total}`, 20, 60);
      doc.text(
        `Dossiers en conservation: ${result.data.stats.conserve}`,
        20,
        67
      );
      doc.text(
        `Dossiers destructibles: ${result.data.stats.destructible}`,
        20,
        74
      );
      doc.text(
        `Taille totale des archives: ${result.data.stats.tailleTotale}`,
        20,
        81
      );

      // ALERTES DE CONSERVATION
      let yPosition = 100;
      doc.setFontSize(12);
      doc.text("ALERTES DE CONSERVATION", 20, yPosition);
      yPosition += 10;

      doc.setFontSize(10);
      if (result.data.stats.destructible > 0) {
        doc.setTextColor(200, 0, 0);
        doc.text(
          `● ${result.data.stats.destructible} dossiers atteignent leur durée de conservation maximale`,
          20,
          yPosition
        );
        yPosition += 7;
      }

      // Calcul des dossiers bientôt destructibles
      const dossiersBientotDestructibles = result.data.dossiers.filter(
        (d: DossierArchive) => {
          const dateCloture = new Date(d.dateCloture);
          const ageAnnees =
            (Date.now() - dateCloture.getTime()) / (1000 * 60 * 60 * 24 * 365);
          return (
            ageAnnees >= d.dureeConservation - 1 &&
            ageAnnees < d.dureeConservation
          );
        }
      ).length;

      if (dossiersBientotDestructibles > 0) {
        doc.setTextColor(200, 100, 0);
        doc.text(
          `● ${dossiersBientotDestructibles} dossiers seront destructibles dans moins d'un an`,
          20,
          yPosition
        );
        yPosition += 7;
      }

      doc.setTextColor(0, 0, 0);

      // TABLEAU SYNTHÈSE
      if (yPosition > 200) {
        doc.addPage();
        yPosition = 20;
      }

      doc.setFontSize(12);
      doc.text("SYNTHÈSE PAR COORDINATION", 20, yPosition);
      yPosition += 10;

      // Grouper par coordination
      // CORRECTION : Interface pour les stats par coordination
      interface StatsCoordination {
        total: number;
        conserve: number;
        destructible: number;
      }

      // CORRECTION : Version typée sans 'any'
      const parCoordination = result.data.dossiers.reduce(
        (acc: Record<string, StatsCoordination>, dossier: DossierArchive) => {
          if (!acc[dossier.coordination]) {
            acc[dossier.coordination] = {
              total: 0,
              conserve: 0,
              destructible: 0,
            };
          }
          acc[dossier.coordination].total++;
          if (dossier.statut === "CONSERVE")
            acc[dossier.coordination].conserve++;
          if (dossier.statut === "DESTRUCTIBLE")
            acc[dossier.coordination].destructible++;
          return acc;
        },
        {} as Record<string, StatsCoordination>
      );

      doc.setFontSize(8);
      Object.entries(parCoordination).forEach((entry) => {
        const [coordination, stats] = entry as [string, StatsCoordination];
        if (yPosition > 270) {
          doc.addPage();
          yPosition = 20;
        }
        doc.text(
          `${coordination}: ${stats.total} dossiers (${stats.conserve} à conserver, ${stats.destructible} destructibles)`,
          25,
          yPosition
        );
        yPosition += 5;
      });

      // PIED DE PAGE OFFICIEL
      const pageCount = doc.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(100, 100, 100);
        doc.text(
          "Document confidentiel - Cabinet du Gouverneur du Maniema",
          20,
          285
        );
        doc.text(`Page ${i} sur ${pageCount}`, 180, 285);
      }

      doc.save(
        `rapport-conservation-${new Date().toISOString().split("T")[0]}.pdf`
      );
      toast.success("Rapport de conservation généré avec succès");
    } catch (error) {
      console.error("Erreur rapport conservation:", error);
      toast.error("Erreur lors de la génération du rapport");
    }
  };

  // EXPORT JSON POUR SAUVEGARDE
  const handleExportSauvegarde = async () => {
    try {
      const response = await fetch("/api/archives");
      if (!response.ok) throw new Error("Erreur récupération données");

      const result = await response.json();
      if (!result.success) throw new Error(result.error);

      // Créer un blob JSON structuré
      const dataExport = {
        metadata: {
          exportDate: new Date().toISOString(),
          type: "sauvegarde_archives",
          version: "1.0",
          totalDossiers: result.data.dossiers.length,
        },
        statistiques: result.data.stats,
        dossiers: result.data.dossiers,
      };

      const dataStr = JSON.stringify(dataExport, null, 2);
      const blob = new Blob([dataStr], { type: "application/json" });

      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = `sauvegarde-archives-complete-${
        new Date().toISOString().split("T")[0]
      }.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(downloadUrl);

      toast.success("Sauvegarde JSON générée avec succès");
    } catch (error) {
      console.error("Erreur export sauvegarde:", error);
      toast.error("Erreur lors de l'export de sauvegarde");
    }
  };

  useEffect(() => {
    chargerArchives();
  }, [chargerArchives]);

  const getStatutColor = (statut: string) => {
    switch (statut) {
      case "ARCHIVE":
        return "text-blue-600 bg-blue-50";
      case "DESTRUCTIBLE":
        return "text-yellow-600 bg-yellow-50";
      case "CONSERVE":
        return "text-green-600 bg-green-50";
      default:
        return "text-gray-600 bg-gray-50";
    }
  };

  const getStatutIcon = (statut: string) => {
    switch (statut) {
      case "ARCHIVE":
        return <Archive className="w-4 h-4" />;
      case "DESTRUCTIBLE":
        return <AlertTriangle className="w-4 h-4" />;
      case "CONSERVE":
        return <CheckCircle className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // Années disponibles pour le filtre
  const annees = Array.from(
    new Set(dossiersArchives.map((d) => new Date(d.dateCloture).getFullYear()))
  ).sort((a, b) => b - a);

  if (loading && !dossiersArchives.length) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Chargement des archives...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête de page */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Gestion des Archives
          </h1>
          <p className="text-gray-600 mt-1">
            Archivage numérique et gestion du cycle de vie des dossiers
          </p>
        </div>

        <div className="flex items-center space-x-3">
          {/* Menu déroulant pour les exports */}
          <div className="relative group">
            <button className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all duration-200">
              <Download className="w-4 h-4" />
              <span className="font-medium">Exporter</span>
            </button>

            {/* Menu déroulant */}
            <div className="absolute right-0 top-full mt-2 w-64 bg-white border border-gray-200 rounded-xl shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-10">
              <div className="p-2 space-y-1">
                <button
                  onClick={handleExportExcel}
                  className="w-full flex items-center space-x-3 px-3 py-2 text-left text-gray-700 hover:bg-blue-50 rounded-lg transition-colors"
                >
                  <FileSpreadsheet className="w-4 h-4 text-green-600" />
                  <div>
                    <p className="text-sm font-medium">Export Excel</p>
                    <p className="text-xs text-gray-500">Rapport détaillé</p>
                  </div>
                </button>

                <button
                  onClick={handleRapportConservation}
                  className="w-full flex items-center space-x-3 px-3 py-2 text-left text-gray-700 hover:bg-blue-50 rounded-lg transition-colors"
                >
                  <Shield className="w-4 h-4 text-red-600" />
                  <div>
                    <p className="text-sm font-medium">Rapport Conservation</p>
                    <p className="text-xs text-gray-500">Audit PDF officiel</p>
                  </div>
                </button>

                <button
                  onClick={handleExportSauvegarde}
                  className="w-full flex items-center space-x-3 px-3 py-2 text-left text-gray-700 hover:bg-blue-50 rounded-lg transition-colors"
                >
                  <FileDown className="w-4 h-4 text-purple-600" />
                  <div>
                    <p className="text-sm font-medium">Sauvegarde Complète</p>
                    <p className="text-xs text-gray-500">Format JSON</p>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Le reste du code reste identique... */}
      {/* Statistiques des archives */}
      {statsArchives && (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Total Archives
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {statsArchives.total}
                </p>
              </div>
              <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                <Archive className="w-6 h-6" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Archivés</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {statsArchives.archive}
                </p>
              </div>
              <div className="p-3 bg-green-50 text-green-600 rounded-xl">
                <CheckCircle className="w-6 h-6" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Destructibles
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {statsArchives.destructible}
                </p>
              </div>
              <div className="p-3 bg-yellow-50 text-yellow-600 rounded-xl">
                <AlertTriangle className="w-6 h-6" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">À Conserver</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {statsArchives.conserve}
                </p>
              </div>
              <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
                <FolderOpen className="w-6 h-6" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Taille Totale
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {statsArchives.tailleTotale}
                </p>
              </div>
              <div className="p-3 bg-gray-50 text-gray-600 rounded-xl">
                <BarChart3 className="w-6 h-6" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Barre de contrôle */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          {/* Recherche */}
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="text"
                placeholder="Rechercher dans les archives..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="flex items-center space-x-2 text-sm text-gray-500">
            <Calendar className="w-4 h-4" />
            <span>Système d'archivage conforme à la législation</span>
          </div>
        </div>

        {/* Filtres avancés */}
        <div className="flex items-center space-x-4 p-4 bg-gray-50 rounded-xl mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Coordination
            </label>
            <select
              value={filtres.coordination}
              onChange={(e) =>
                setFiltres({ ...filtres, coordination: e.target.value })
              }
              className="w-48 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Toutes</option>
              {coordinations.map((coord) => (
                <option key={coord.id} value={coord.id}>
                  {coord.nom}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Année
            </label>
            <select
              value={filtres.annee}
              onChange={(e) =>
                setFiltres({ ...filtres, annee: e.target.value })
              }
              className="w-32 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Toutes</option>
              {annees.map((annee) => (
                <option key={annee} value={annee.toString()}>
                  {annee}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Statut
            </label>
            <select
              value={filtres.statut}
              onChange={(e) =>
                setFiltres({ ...filtres, statut: e.target.value })
              }
              className="w-36 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Tous</option>
              <option value="ARCHIVE">Archivé</option>
              <option value="DESTRUCTIBLE">Destructible</option>
              <option value="CONSERVE">À Conserver</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Date clôture début
            </label>
            <input
              type="date"
              value={filtres.dateDebut}
              onChange={(e) =>
                setFiltres({ ...filtres, dateDebut: e.target.value })
              }
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Date clôture fin
            </label>
            <input
              type="date"
              value={filtres.dateFin}
              onChange={(e) =>
                setFiltres({ ...filtres, dateFin: e.target.value })
              }
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={() =>
                setFiltres({
                  coordination: "",
                  annee: "",
                  statut: "",
                  dateDebut: "",
                  dateFin: "",
                })
              }
              className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 transition-colors"
            >
              Réinitialiser
            </button>
          </div>
        </div>

        {/* Tableau des archives */}
        <div className="overflow-hidden rounded-xl border border-gray-200">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                  Dossier
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                  Expéditeur
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                  Coordination
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                  Date Clôture
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                  Durée Conservation
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                  Documents
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                  Statut
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {dossiersArchives.map((dossier) => (
                <tr
                  key={dossier.id}
                  className="hover:bg-gray-50 transition-colors duration-150"
                >
                  {/* Dossier */}
                  <td className="px-6 py-4">
                    <div>
                      <p className="font-medium text-gray-900">
                        {dossier.numero}
                      </p>
                      <p className="text-sm text-gray-500 mt-1 max-w-xs">
                        {dossier.objet}
                      </p>
                    </div>
                  </td>

                  {/* Expéditeur */}
                  <td className="px-6 py-4">
                    <div>
                      <p className="text-sm text-gray-900">
                        {dossier.nomExpediteur}
                      </p>
                      <p className="text-xs text-gray-500">
                        {dossier.typeExpediteur}
                      </p>
                    </div>
                  </td>

                  {/* Coordination */}
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{
                          backgroundColor:
                            dossier.coordinationCouleur || "#6b7280",
                        }}
                      />
                      <span className="text-sm text-gray-600">
                        {dossier.coordination}
                      </span>
                    </div>
                  </td>

                  {/* Date Clôture */}
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-600">
                      {formatDate(dossier.dateCloture)}
                    </div>
                    <div className="text-xs text-gray-500">
                      Archivé: {formatDate(dossier.dateArchivage)}
                    </div>
                  </td>

                  {/* Durée Conservation */}
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <Clock className="w-4 h-4 text-gray-400" />
                      <span className="text-sm font-medium text-gray-900">
                        {dossier.dureeConservation} an(s)
                      </span>
                    </div>
                  </td>

                  {/* Documents */}
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <FileText className="w-4 h-4 text-gray-400" />
                      <div>
                        <span className="text-sm font-medium text-gray-900">
                          {dossier.documents}
                        </span>
                        <div className="text-xs text-gray-500">
                          {dossier.taille}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Statut */}
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getStatutColor(
                        dossier.statut
                      )}`}
                    >
                      {getStatutIcon(dossier.statut)}
                      <span className="ml-1">
                        {dossier.statut === "ARCHIVE"
                          ? "Archivé"
                          : dossier.statut === "DESTRUCTIBLE"
                          ? "Destructible"
                          : "À Conserver"}
                      </span>
                    </span>
                  </td>

                  {/* Actions */}
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleRestaurer(dossier)}
                        className="flex items-center space-x-1 px-3 py-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Restaurer le dossier"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span className="text-sm">Restaurer</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* État vide */}
          {dossiersArchives.length === 0 && (
            <div className="text-center py-12">
              <Archive className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">
                Aucun dossier archivé trouvé
              </p>
              <p className="text-gray-400 text-sm mt-1">
                Aucun résultat ne correspond à vos critères de recherche
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Gestion de la conservation */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Alertes de Conservation
          </h3>
          <div className="space-y-3">
            {statsArchives && statsArchives.destructible > 0 && (
              <div className="flex items-start space-x-3 p-4 bg-yellow-50 rounded-xl border border-yellow-200">
                <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-yellow-900">
                    Dossiers destructibles
                  </p>
                  <p className="text-sm text-yellow-700">
                    {statsArchives.destructible} dossiers atteignent leur durée
                    de conservation
                  </p>
                </div>
              </div>
            )}
            <div className="flex items-start space-x-3 p-4 bg-blue-50 rounded-xl border border-blue-200">
              <Clock className="w-5 h-5 text-blue-600 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-blue-900">
                  Audit de conservation
                </p>
                <p className="text-sm text-blue-700">
                  Prochain audit programmé dans 30 jours
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Actions de Masse
          </h3>
          <div className="space-y-3">
            <button
              onClick={handleExportExcel}
              className="w-full flex items-center space-x-3 px-4 py-3 text-left text-gray-700 hover:bg-gray-50 rounded-lg transition-colors border border-gray-200"
            >
              <FileSpreadsheet className="w-5 h-5 text-green-600" />
              <div>
                <p className="text-sm font-medium">Rapport Excel Complet</p>
                <p className="text-xs text-gray-500">
                  Export détaillé avec statistiques
                </p>
              </div>
            </button>
            <button
              onClick={handleRapportConservation}
              className="w-full flex items-center space-x-3 px-4 py-3 text-left text-gray-700 hover:bg-gray-50 rounded-lg transition-colors border border-gray-200"
            >
              <Shield className="w-5 h-5 text-red-600" />
              <div>
                <p className="text-sm font-medium">Rapport de Conservation</p>
                <p className="text-xs text-gray-500">Audit PDF officiel</p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
