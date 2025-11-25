// src/app/dashboard/rapports/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  TrendingUp,
  Users,
  FileText,
  Clock,
  CheckCircle,
  AlertTriangle,
  Building,
  Download,
  Calendar,
  BarChart3,
  Target,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

// Interfaces COHÉRENTES avec le schéma Prisma et l'API
interface StatsGlobales {
  totalDossiersEntrants: number;
  totalDossiersTraites: number;
  totalDossiersEnRetard: number;
  tauxTraitement: number;
  delaiMoyenTraitement: number;
  tauxRespectDelais: number;
}

interface PerformanceCoordination {
  coordinationId: string;
  coordinationNom: string;
  totalDossiers: number;
  dossiersTraites: number;
  dossiersEnRetard: number;
  delaiMoyen: number;
  performance: number;
}

interface RapportData {
  statsGlobales: StatsGlobales;
  statsCoordination: PerformanceCoordination[];
  periode: {
    dateDebut: string;
    dateFin: string;
  };
}

export default function RapportsPage() {
  const router = useRouter();
  const [periode, setPeriode] = useState<
    "HEBDOMADAIRE" | "MENSUEL" | "TRIMESTRIEL"
  >("MENSUEL");
  const [dateDebut, setDateDebut] = useState<string>(
    new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]
  );
  const [dateFin, setDateFin] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [rapportData, setRapportData] = useState<RapportData | null>(null);

  // Déplacer cette fonction AVANT chargerRapport
  const chargerStatsCoordination = useCallback(async (): Promise<
    PerformanceCoordination[]
  > => {
    try {
      const token = localStorage.getItem("auth-token");
      const response = await fetch("/api/rapports/coordination", {
        headers: {
          Authorization: "Bearer " + token,
        },
      });

      if (!response.ok) throw new Error("Erreur chargement coordination");

      const result = await response.json();
      return result.success ? result.data.coordinations : [];
    } catch (error) {
      console.error("Erreur stats coordination:", error);
      return [];
    }
  }, []);

  // Ensuite chargerRapport peut l'utiliser
  const chargerRapport = useCallback(async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("auth-token");

      const response = await fetch("/api/rapports/instantane", {
        headers: {
          Authorization: "Bearer " + token,
        },
      });

      if (!response.ok)
        throw new Error("Erreur lors du chargement des données");

      const result = await response.json();

      if (result.success && result.data) {
        const dataInstantane = result.data;
        setRapportData({
          statsGlobales: {
            totalDossiersEntrants:
              dataInstantane.indicateurs.totalDossiersActifs +
              dataInstantane.indicateurs.dossiersTraites,
            totalDossiersTraites: dataInstantane.indicateurs.dossiersTraites,
            totalDossiersEnRetard: dataInstantane.indicateurs.dossiersEnRetard,
            tauxTraitement: dataInstantane.indicateurs.tauxRetard
              ? 100 - dataInstantane.indicateurs.tauxRetard
              : 0,
            delaiMoyenTraitement:
              dataInstantane.metriquesPerformance.tempsReponseMoyen,
            tauxRespectDelais: dataInstantane.indicateurs.tauxRetard
              ? 100 - dataInstantane.indicateurs.tauxRetard
              : 0,
          },
          statsCoordination: await chargerStatsCoordination(),
          periode: {
            dateDebut,
            dateFin,
          },
        });
      }
    } catch (error) {
      console.error("Erreur chargement rapport:", error);
      toast.error("Erreur lors du chargement des données");
    } finally {
      setLoading(false);
    }
  }, [dateDebut, dateFin, chargerStatsCoordination]);

  // Chargement initial
  useEffect(() => {
    chargerRapport();
  }, [chargerRapport]);

  // Génération d'un nouveau rapport
  const genererRapport = async (format: "excel" | "pdf" = "excel") => {
    try {
      setGenerating(true);
      const token = localStorage.getItem("auth-token");
      console.log("🔄 Début génération rapport...", format);

      // 1. Récupérer les données du rapport
      const response = await fetch("/api/rapports/instantane", {
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
      });

      console.log("📡 Statut réponse instantané:", response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error("❌ Erreur API instantané:", errorText);
        throw new Error("Erreur chargement données");
      }

      const result = await response.json();
      console.log("✅ Données instantané reçues:", result.success);

      if (!result.success) {
        console.error("❌ Erreur dans les données:", result.error);
        throw new Error(result.error || "Erreur dans les données");
      }

      // 2. Générer le fichier Excel/PDF
      console.log("🔄 Appel API génération...");
      const generateResponse = await fetch(
        `/api/rapports/generer?format=${format}`,
        {
          method: "POST",
          headers: {
            Authorization: "Bearer " + token,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(result.data),
        }
      );

      console.log("📡 Statut réponse génération:", generateResponse.status);

      if (!generateResponse.ok) {
        const errorText = await generateResponse.text();
        console.error("❌ Erreur génération:", errorText);
        throw new Error("Erreur génération fichier");
      }

      // 3. Télécharger le fichier
      const blob = await generateResponse.blob();
      console.log("✅ Blob créé, taille:", blob.size);

      const extension = format === "excel" ? "xlsx" : "pdf";
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = `rapport-performance-${periode.toLowerCase()}-${
        new Date().toISOString().split("T")[0]
      }.${extension}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(downloadUrl);

      console.log("🎉 Téléchargement réussi!");
      toast.success(`Rapport ${format.toUpperCase()} généré avec succès`);
    } catch (error) {
      console.error("💥 Erreur complète génération:", error);
      toast.error(
        error instanceof Error ? error.message : "Erreur lors de la génération"
      );
    } finally {
      setGenerating(false);
    }
  };
  const handleExportRapport = async () => {
    try {
      const token = localStorage.getItem("auth-token");

      // Récupérer les données
      const response = await fetch("/api/rapports/instantane", {
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) throw new Error("Erreur récupération données");

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || "Erreur dans les données");
      }

      // Générer le PDF pour l'export
      const generateResponse = await fetch("/api/rapports/generer?format=pdf", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(result.data),
      });

      if (!generateResponse.ok) {
        throw new Error("Erreur génération PDF");
      }

      // Télécharger le PDF
      const blob = await generateResponse.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = `rapport-export-${
        new Date().toISOString().split("T")[0]
      }.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(downloadUrl);

      toast.success("Rapport exporté en PDF avec succès");
    } catch (error) {
      console.error("Erreur export:", error);
      toast.error("Erreur lors de l'export");
    }
  };
  const handleVueCoordination = () => {
    router.push("/dashboard/rapports/coordination");
  };

  const handleVueSectorielle = () => {
    router.push("/dashboard/rapports/sectoriel");
  };

  // ✅ CORRECTION : Fonction sécurisée pour calculer la performance
  const calculerPerformanceMoyenne = (stats: StatsGlobales): number => {
    const tauxTraitement = stats.tauxTraitement || 0;
    const delaiMoyen = stats.delaiMoyenTraitement || 0;
    const tauxRespect = stats.tauxRespectDelais || 0;

    // Éviter la division par zéro et les valeurs NaN
    const scoreDelai = delaiMoyen > 0 ? 100 - (delaiMoyen / 48) * 100 : 0;

    const performance = (tauxTraitement + scoreDelai + tauxRespect) / 3;

    // Retourner 0 si NaN, sinon arrondir
    return isNaN(performance) ? 0 : Math.round(performance);
  };

  // Données calculées basées sur les données réelles
  const rapportGlobal = rapportData?.statsGlobales
    ? {
        periode: `${new Date(dateDebut).toLocaleDateString()} au ${new Date(
          dateFin
        ).toLocaleDateString()}`,
        totalDossiers: rapportData.statsGlobales.totalDossiersEntrants || 0,
        dossiersTraites: rapportData.statsGlobales.totalDossiersTraites || 0,
        dossiersEnRetard: rapportData.statsGlobales.totalDossiersEnRetard || 0,
        tauxTraitement: Math.round(
          rapportData.statsGlobales.tauxTraitement || 0
        ),
        delaiMoyenTraitement:
          Math.round(
            (rapportData.statsGlobales.delaiMoyenTraitement || 0) * 100
          ) / 100,
        performanceMoyenne: calculerPerformanceMoyenne(
          rapportData.statsGlobales
        ), // ✅ Correction
      }
    : {
        periode: "Chargement...",
        totalDossiers: 0,
        dossiersTraites: 0,
        dossiersEnRetard: 0,
        tauxTraitement: 0,
        delaiMoyenTraitement: 0,
        performanceMoyenne: 0,
      };

  const performancesCoordination = rapportData?.statsCoordination || [];

  // Indicateurs KPI stratégiques - BASÉS SUR LES DONNÉES RÉELLES
  const indicateursStrategiques = [
    {
      label: "Taux de Traitement Global",
      valeur: `${rapportGlobal.tauxTraitement}%`,
      cible: "90%",
      statut:
        rapportGlobal.tauxTraitement >= 90
          ? "atteint"
          : rapportGlobal.tauxTraitement >= 70
          ? "alerte"
          : "critique",
      icon: Target,
    },
    {
      label: "Délai Moyen de Traitement",
      valeur: `${rapportGlobal.delaiMoyenTraitement}h`,
      cible: "24h",
      statut:
        rapportGlobal.delaiMoyenTraitement <= 24
          ? "atteint"
          : rapportGlobal.delaiMoyenTraitement <= 48
          ? "alerte"
          : "critique",
      icon: Clock,
    },
    {
      label: "Dossiers en Retard",
      valeur: rapportGlobal.dossiersEnRetard.toString(),
      cible: "< 10",
      statut:
        rapportGlobal.dossiersEnRetard < 10
          ? "atteint"
          : rapportGlobal.dossiersEnRetard < 20
          ? "alerte"
          : "critique",
      icon: AlertTriangle,
    },
    {
      label: "Performance Moyenne",
      valeur: `${rapportGlobal.performanceMoyenne}/100`,
      cible: "85/100",
      statut:
        rapportGlobal.performanceMoyenne >= 85
          ? "atteint"
          : rapportGlobal.performanceMoyenne >= 70
          ? "alerte"
          : "critique",
      icon: TrendingUp,
    },
  ];

  const getStatutColor = (statut: string) => {
    switch (statut) {
      case "atteint":
        return "text-green-600 bg-green-50";
      case "alerte":
        return "text-yellow-600 bg-yellow-50";
      case "critique":
        return "text-red-600 bg-red-50";
      default:
        return "text-gray-600 bg-gray-50";
    }
  };

  const getStatutIcon = (statut: string) => {
    switch (statut) {
      case "atteint":
        return <CheckCircle className="w-4 h-4" />;
      case "alerte":
      case "critique":
        return <AlertTriangle className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const getPerformanceColor = (performance: number) => {
    if (performance >= 90) return "text-green-600 bg-green-50";
    if (performance >= 75) return "text-blue-600 bg-blue-50";
    if (performance >= 60) return "text-yellow-600 bg-yellow-50";
    return "text-red-600 bg-red-50";
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Chargement des rapports...</p>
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
            Rapports & Tableaux de Bord
          </h1>
          <p className="text-gray-600 mt-1">
            Vue stratégique et indicateurs de performance du cabinet
          </p>
        </div>

        {/* REMPLACEZ le menu déroulant par cette version SIMPLIFIÉE */}
        <div className="flex items-center space-x-2">
          <button
            onClick={handleExportRapport}
            className="flex items-center space-x-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all duration-200"
          >
            <Download className="w-4 h-4" />
            <span className="font-medium">Exporter PDF</span>
          </button>

          {/* Deux boutons séparés au lieu d'un menu déroulant */}
          <button
            onClick={() => genererRapport("excel")}
            disabled={generating}
            className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-all duration-200 disabled:opacity-50"
          >
            {generating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileText className="w-4 h-4" />
            )}
            <span className="font-medium">
              {generating ? "Génération..." : "Excel"}
            </span>
          </button>

          <button
            onClick={() => genererRapport("pdf")}
            disabled={generating}
            className="flex items-center space-x-2 px-4 py-2 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-all duration-200 disabled:opacity-50"
          >
            {generating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileText className="w-4 h-4" />
            )}
            <span className="font-medium">
              {generating ? "Génération..." : "PDF"}
            </span>
          </button>
        </div>
      </div>

      {/* Période et filtres */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4">
            {/* Sélecteur de période */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Période
              </label>
              <div className="flex space-x-1 bg-gray-100 rounded-lg p-1">
                {[
                  { value: "HEBDOMADAIRE", label: "Semaine" },
                  { value: "MENSUEL", label: "Mois" },
                  { value: "TRIMESTRIEL", label: "Trimestre" },
                ].map((p) => (
                  <button
                    key={p.value}
                    onClick={() =>
                      setPeriode(
                        p.value as "HEBDOMADAIRE" | "MENSUEL" | "TRIMESTRIEL"
                      )
                    }
                    className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${
                      periode === p.value
                        ? "bg-white text-gray-900 shadow-sm"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Dates personnalisées */}
            <div className="flex items-center space-x-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Du
                </label>
                <input
                  type="date"
                  value={dateDebut}
                  onChange={(e) => setDateDebut(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Au
                </label>
                <input
                  type="date"
                  value={dateFin}
                  onChange={(e) => setDateFin(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-2 text-sm text-gray-500">
            <Calendar className="w-4 h-4" />
            <span>
              Mis à jour aujourd'hui à{" "}
              {new Date().toLocaleTimeString("fr-FR", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>
        </div>

        {/* Indicateurs stratégiques KPI */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {indicateursStrategiques.map((indicateur) => {
            const Icon = indicateur.icon;
            return (
              <div
                key={indicateur.label}
                className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm"
              >
                <div className="flex items-center justify-between mb-4">
                  <div
                    className={`p-2 rounded-lg ${
                      getStatutColor(indicateur.statut).split(" ")[1]
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div
                    className={`flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium ${getStatutColor(
                      indicateur.statut
                    )}`}
                  >
                    {getStatutIcon(indicateur.statut)}
                    <span>
                      {indicateur.statut === "atteint"
                        ? "Atteint"
                        : indicateur.statut === "alerte"
                        ? "Alerte"
                        : "Critique"}
                    </span>
                  </div>
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">
                    {indicateur.valeur}
                  </p>
                  <p className="text-sm text-gray-600 mt-1">
                    {indicateur.label}
                  </p>
                  <p className="text-xs text-gray-500 mt-2">
                    Cible: {indicateur.cible}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Métriques globales */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="text-center p-6 bg-blue-50 rounded-2xl border border-blue-200">
            <div className="text-3xl font-bold text-blue-900">
              {rapportGlobal.totalDossiers}
            </div>
            <div className="text-sm text-blue-700 mt-2">Dossiers Totaux</div>
          </div>
          <div className="text-center p-6 bg-green-50 rounded-2xl border border-green-200">
            <div className="text-3xl font-bold text-green-900">
              {rapportGlobal.dossiersTraites}
            </div>
            <div className="text-sm text-green-700 mt-2">Dossiers Traités</div>
          </div>
          <div className="text-center p-6 bg-red-50 rounded-2xl border border-red-200">
            <div className="text-3xl font-bold text-red-900">
              {rapportGlobal.dossiersEnRetard}
            </div>
            <div className="text-sm text-red-700 mt-2">Dossiers en Retard</div>
          </div>
          <div className="text-center p-6 bg-purple-50 rounded-2xl border border-purple-200">
            <div className="text-3xl font-bold text-purple-900">
              {rapportGlobal.performanceMoyenne}%
            </div>
            <div className="text-sm text-purple-700 mt-2">
              Performance Moyenne
            </div>
          </div>
        </div>
      </div>

      {/* Performance par coordination */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="border-b border-gray-200 bg-gray-50 px-6 py-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">
              Performance par Coordination
            </h2>
            <button
              onClick={handleVueCoordination}
              className="flex items-center space-x-2 text-blue-600 hover:text-blue-700 text-sm font-medium"
            >
              <span>Vue détaillée</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="p-6">
          {performancesCoordination.length > 0 ? (
            <div className="overflow-hidden rounded-xl border border-gray-200">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Coordination
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Dossiers Traités
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Dossiers en Retard
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Délai Moyen
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Performance
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {performancesCoordination.map((coord) => (
                    <tr
                      key={coord.coordinationId}
                      className="hover:bg-gray-50 transition-colors duration-150"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-blue-100 rounded-lg">
                            <Building className="w-4 h-4 text-blue-600" />
                          </div>
                          <span className="font-medium text-gray-900">
                            {coord.coordinationNom}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-2">
                          <FileText className="w-4 h-4 text-gray-400" />
                          <span className="font-medium text-gray-900">
                            {coord.dossiersTraites}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-2">
                          {coord.dossiersEnRetard > 0 ? (
                            <AlertTriangle className="w-4 h-4 text-red-500" />
                          ) : (
                            <CheckCircle className="w-4 h-4 text-green-500" />
                          )}
                          <span
                            className={
                              coord.dossiersEnRetard > 0
                                ? "text-red-600 font-medium"
                                : "text-gray-600"
                            }
                          >
                            {coord.dossiersEnRetard}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {Math.round((coord.delaiMoyen || 0) * 100) / 100}h
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getPerformanceColor(
                            coord.performance || 0
                          )}`}
                        >
                          <Target className="w-3 h-3 mr-1" />
                          {Math.round(coord.performance || 0)}/100
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12">
              <Building className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">
                Aucune donnée de coordination disponible
              </p>
              <p className="text-gray-400 text-sm mt-1">
                Générez un rapport pour voir les performances par coordination
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Cartes d'actions rapides */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <button
          onClick={handleVueCoordination}
          className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow duration-200 text-left group"
        >
          <div className="flex items-center space-x-3 mb-3">
            <div className="p-2 bg-blue-100 rounded-lg group-hover:bg-blue-200 transition-colors">
              <Users className="w-6 h-6 text-blue-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">
              Vue par Coordination
            </h3>
          </div>
          <p className="text-sm text-gray-600">
            Analyse détaillée de la performance par équipe et gestion des
            ressources
          </p>
        </button>

        <button
          onClick={handleVueSectorielle}
          className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow duration-200 text-left group"
        >
          <div className="flex items-center space-x-3 mb-3">
            <div className="p-2 bg-green-100 rounded-lg group-hover:bg-green-200 transition-colors">
              <TrendingUp className="w-6 h-6 text-green-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">
              Vue Sectorielle
            </h3>
          </div>
          <p className="text-sm text-gray-600">
            Indicateurs économiques et impact des décisions financières
          </p>
        </button>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center space-x-3 mb-3">
            <div className="p-2 bg-purple-100 rounded-lg">
              <BarChart3 className="w-6 h-6 text-purple-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">
              Rapports Automatiques
            </h3>
          </div>
          <p className="text-sm text-gray-600 mb-4">
            Recevez les rapports périodiques par email
          </p>
          <div className="space-y-2">
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                className="rounded border-gray-300"
                defaultChecked
              />
              <span className="text-sm text-gray-700">
                Rapport Hebdomadaire
              </span>
            </label>
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                className="rounded border-gray-300"
                defaultChecked
              />
              <span className="text-sm text-gray-700">Rapport Mensuel</span>
            </label>
            <label className="flex items-center space-x-2">
              <input type="checkbox" className="rounded border-gray-300" />
              <span className="text-sm text-gray-700">Alertes Critiques</span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
