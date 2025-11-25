// src/app/dashboard/components/performance-metrics.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import {
  TrendingUp,
  Clock,
  CheckCircle,
  AlertTriangle,
  Target,
  Download,
  RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface PerformanceMetricsData {
  periode: {
    debut: string;
    fin: string;
  };
  indicateursTemporels: {
    tempsMoyenAttribution: number;
    tempsMoyenTraitement: number;
    tauxRespectDelais: number;
    tempsMoyenValidation: number;
  };
  indicateursQuantitatifs: {
    totalDossiersEntrants: number;
    totalDossiersTraites: number;
    tauxTraitementComplet: number;
    documentsProduits: {
      noteTechnique: number;
      noteInformation: number;
      propositionArrete: number;
      accuseReception: number;
    };
  };
  indicateursQualitatifs: {
    tauxAcceptationRecommandations: number;
    distributionRecommandations: {
      approbation: number;
      rejet: number;
      modification: number;
      complements: number;
      information: number;
    };
    satisfactionAutorites: number;
  };
  tendances: {
    delaiTraitement: number;
    productivite: number;
    qualite: number;
  };
}

interface PerformanceMetricsProps {
  coordinationId?: string;
  className?: string;
}

export default function PerformanceMetrics({
  coordinationId,
  className,
}: PerformanceMetricsProps) {
  const [periode, setPeriode] = useState<"7j" | "30j" | "90j">("30j");
  const [vueDetaillee, setVueDetaillee] = useState(false);
  const [data, setData] = useState<PerformanceMetricsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const url = `/api/statistiques/performance?periode=${periode}${
        coordinationId ? `&coordinationId=${coordinationId}` : ""
      }`;

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Erreur ${response.status}: ${response.statusText}`);
      }

      const result: PerformanceMetricsData = await response.json();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setLoading(false);
    }
  }, [periode, coordinationId]); // Dépendances claires

  // MAINTENANT useEffect PEUT UTILISER fetchData EN TOUTE SÉCURITÉ
  useEffect(() => {
    fetchData();
  }, [fetchData]); // fetchData est stable grâce à useCallback

  const getTendanceColor = (valeur: number) => {
    if (valeur > 0) return "text-green-600 bg-green-50";
    if (valeur < 0) return "text-red-600 bg-red-50";
    return "text-gray-600 bg-gray-50";
  };

  const getTendanceIcon = (valeur: number) => {
    if (valeur > 0) return <TrendingUp className="w-4 h-4" />;
    if (valeur < 0)
      return <TrendingUp className="w-4 h-4 transform rotate-180" />;
    return <Target className="w-4 h-4" />;
  };

  const handleExport = async () => {
    try {
      const response = await fetch(
        `/api/statistiques/performance/export?periode=${periode}${
          coordinationId ? `&coordinationId=${coordinationId}` : ""
        }`
      );
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `metrics-performance-${periode}-${
          new Date().toISOString().split("T")[0]
        }.xlsx`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }
    } catch (err) {
      console.error("Erreur export:", err);
    }
  };

  if (error) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="text-center text-red-600">
          <AlertTriangle className="w-12 h-12 mx-auto mb-4" />
          <p>Erreur lors du chargement des métriques</p>
          <p className="text-sm text-gray-600 mb-4">{error}</p>
          <button
            onClick={fetchData}
            className="mt-4 px-4 py-2 bg-red-100 text-red-700 rounded-xl hover:bg-red-200 transition-colors"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  if (loading || !data) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="w-8 h-8 animate-spin text-purple-600" />
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "bg-white rounded-2xl border border-gray-200 shadow-sm p-6",
        className
      )}
    >
      {/* EN-TÊTE */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-purple-50 rounded-xl flex items-center justify-center">
            <Target className="w-6 h-6 text-purple-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              Métriques de Performance
            </h2>
            <p className="text-sm text-gray-500">
              Données en temps réel -{" "}
              {periode === "7j"
                ? "7 derniers jours"
                : periode === "30j"
                ? "30 derniers jours"
                : "90 derniers jours"}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          {/* SÉLECTION PÉRIODE */}
          <select
            value={periode}
            onChange={(e) => setPeriode(e.target.value as "7j" | "30j" | "90j")}
            disabled={loading}
            className="px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:opacity-50"
          >
            <option value="7j">7 derniers jours</option>
            <option value="30j">30 derniers jours</option>
            <option value="90j">90 derniers jours</option>
          </select>

          <button
            onClick={() => setVueDetaillee(!vueDetaillee)}
            disabled={loading}
            className={cn(
              "px-4 py-2 rounded-xl text-sm font-medium transition-colors disabled:opacity-50",
              vueDetaillee
                ? "bg-purple-100 text-purple-700 hover:bg-purple-200"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            )}
          >
            {vueDetaillee ? "Vue standard" : "Vue détaillée"}
          </button>

          <button
            onClick={handleExport}
            disabled={loading}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-xl hover:bg-blue-100 transition-colors disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span className="text-sm font-medium">Exporter</span>
          </button>

          <button
            onClick={fetchData}
            disabled={loading}
            className="p-2 text-gray-500 hover:text-gray-700 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        {/* Temps moyen attribution */}
        <div className="bg-blue-50 rounded-xl p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <Clock className="w-5 h-5 text-blue-600" />
            </div>
            <div
              className={cn(
                "px-2 py-1 rounded-full text-xs font-medium flex items-center space-x-1",
                getTendanceColor(data.tendances.delaiTraitement)
              )}
            >
              {getTendanceIcon(data.tendances.delaiTraitement)}
              <span>{Math.abs(data.tendances.delaiTraitement)}%</span>
            </div>
          </div>
          <h3 className="text-2xl font-bold text-gray-900 mb-1">
            {data.indicateursTemporels.tempsMoyenAttribution}h
          </h3>
          <p className="text-sm text-blue-700 font-medium">
            Temps moyen d'attribution
          </p>
          <p className="text-xs text-gray-500 mt-2">
            Conforme à 7.1 Indicateurs Temporels
          </p>
        </div>

        {/* Taux respect délais */}
        <div className="bg-green-50 rounded-xl p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-green-600" />
            </div>
            <div
              className={cn(
                "px-2 py-1 rounded-full text-xs font-medium flex items-center space-x-1",
                getTendanceColor(data.tendances.qualite)
              )}
            >
              {getTendanceIcon(data.tendances.qualite)}
              <span>{Math.abs(data.tendances.qualite)}%</span>
            </div>
          </div>
          <h3 className="text-2xl font-bold text-gray-900 mb-1">
            {data.indicateursTemporels.tauxRespectDelais}%
          </h3>
          <p className="text-sm text-green-700 font-medium">
            Taux respect des délais
          </p>
          <p className="text-xs text-gray-500 mt-2">
            Objectif: ≥90% (7.1 Taux respect)
          </p>
        </div>

        {/* Dossiers traités */}
        <div className="bg-orange-50 rounded-xl p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-orange-600" />
            </div>
            <div
              className={cn(
                "px-2 py-1 rounded-full text-xs font-medium flex items-center space-x-1",
                getTendanceColor(data.tendances.productivite)
              )}
            >
              {getTendanceIcon(data.tendances.productivite)}
              <span>{Math.abs(data.tendances.productivite)}%</span>
            </div>
          </div>
          <h3 className="text-2xl font-bold text-gray-900 mb-1">
            {data.indicateursQuantitatifs.totalDossiersTraites}
          </h3>
          <p className="text-sm text-orange-700 font-medium">
            Dossiers traités
          </p>
          <p className="text-xs text-gray-500 mt-2">
            Sur {data.indicateursQuantitatifs.totalDossiersEntrants} entrants
          </p>
        </div>

        {/* Taux acceptation recommandations */}
        <div className="bg-purple-50 rounded-xl p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <Target className="w-5 h-5 text-purple-600" />
            </div>
            <div className="px-2 py-1 bg-purple-100 text-purple-700 rounded-full text-xs font-medium">
              Qualité
            </div>
          </div>
          <h3 className="text-2xl font-bold text-gray-900 mb-1">
            {data.indicateursQualitatifs.tauxAcceptationRecommandations}%
          </h3>
          <p className="text-sm text-purple-700 font-medium">
            Taux acceptation recommandations
          </p>
          <p className="text-xs text-gray-500 mt-2">
            Conforme à 7.3 Indicateurs Qualitatifs
          </p>
        </div>
      </div>

      {/* VUE DÉTAILLÉE - TOUS LES INDICATEURS SECTION 7 */}
      {vueDetaillee && (
        <div className="space-y-6">
          {/* INDICATEURS TEMPORELS DÉTAILLÉS */}
          <div className="border border-gray-200 rounded-xl p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center space-x-2">
              <Clock className="w-5 h-5 text-blue-600" />
              <span>Indicateurs Temporels Détaillés (Section 7.1)</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <div className="text-2xl font-bold text-gray-900">
                  {data.indicateursTemporels.tempsMoyenAttribution}h
                </div>
                <p className="text-sm text-gray-600">Temps attribution</p>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <div className="text-2xl font-bold text-gray-900">
                  {data.indicateursTemporels.tempsMoyenTraitement}h
                </div>
                <p className="text-sm text-gray-600">Temps traitement</p>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <div className="text-2xl font-bold text-gray-900">
                  {data.indicateursTemporels.tempsMoyenValidation}h
                </div>
                <p className="text-sm text-gray-600">Temps validation</p>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <div className="text-2xl font-bold text-gray-900">
                  {data.indicateursTemporels.tauxRespectDelais}%
                </div>
                <p className="text-sm text-gray-600">Taux respect délais</p>
              </div>
            </div>
          </div>

          {/* INDICATEURS QUANTITATIFS DÉTAILLÉS */}
          <div className="border border-gray-200 rounded-xl p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center space-x-2">
              <TrendingUp className="w-5 h-5 text-orange-600" />
              <span>Indicateurs Quantitatifs (Section 7.2)</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="text-center p-4 bg-orange-50 rounded-lg">
                <div className="text-2xl font-bold text-orange-900">
                  {data.indicateursQuantitatifs.totalDossiersEntrants}
                </div>
                <p className="text-sm text-orange-700">Dossiers entrants</p>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-900">
                  {data.indicateursQuantitatifs.totalDossiersTraites}
                </div>
                <p className="text-sm text-green-700">Dossiers traités</p>
              </div>
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-900">
                  {data.indicateursQuantitatifs.tauxTraitementComplet}%
                </div>
                <p className="text-sm text-blue-700">Taux traitement complet</p>
              </div>
              <div className="text-center p-4 bg-purple-50 rounded-lg">
                <div className="text-2xl font-bold text-purple-900">
                  {Object.values(
                    data.indicateursQuantitatifs.documentsProduits
                  ).reduce((accumulateur, count) => accumulateur + count, 0)}
                </div>
                <p className="text-sm text-purple-700">Documents produits</p>
              </div>
            </div>

            {/* RÉPARTITION DOCUMENTS */}
            <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="text-center p-3 bg-white border border-gray-200 rounded-lg">
                <div className="font-semibold text-gray-900">
                  {data.indicateursQuantitatifs.documentsProduits.noteTechnique}
                </div>
                <p className="text-xs text-gray-600">Notes techniques</p>
              </div>
              <div className="text-center p-3 bg-white border border-gray-200 rounded-lg">
                <div className="font-semibold text-gray-900">
                  {
                    data.indicateursQuantitatifs.documentsProduits
                      .noteInformation
                  }
                </div>
                <p className="text-xs text-gray-600">Notes information</p>
              </div>
              <div className="text-center p-3 bg-white border border-gray-200 rounded-lg">
                <div className="font-semibold text-gray-900">
                  {
                    data.indicateursQuantitatifs.documentsProduits
                      .propositionArrete
                  }
                </div>
                <p className="text-xs text-gray-600">Propositions arrêté</p>
              </div>
              <div className="text-center p-3 bg-white border border-gray-200 rounded-lg">
                <div className="font-semibold text-gray-900">
                  {
                    data.indicateursQuantitatifs.documentsProduits
                      .accuseReception
                  }
                </div>
                <p className="text-xs text-gray-600">Accusés réception</p>
              </div>
            </div>
          </div>

          {/* INDICATEURS QUALITATIFS DÉTAILLÉS */}
          <div className="border border-gray-200 rounded-xl p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center space-x-2">
              <Target className="w-5 h-5 text-green-600" />
              <span>Indicateurs Qualitatifs (Section 7.3)</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center p-6 bg-green-50 rounded-lg">
                <div className="text-3xl font-bold text-green-900 mb-2">
                  {data.indicateursQualitatifs.tauxAcceptationRecommandations}%
                </div>
                <p className="text-sm text-green-700 font-medium">
                  Taux acceptation recommandations
                </p>
                <p className="text-xs text-gray-600 mt-2">
                  Qualité des analyses produites
                </p>
              </div>

              <div className="text-center p-6 bg-blue-50 rounded-lg">
                <div className="text-3xl font-bold text-blue-900 mb-2">
                  {data.indicateursQualitatifs.satisfactionAutorites}%
                </div>
                <p className="text-sm text-blue-700 font-medium">
                  Satisfaction des autorités
                </p>
                <p className="text-xs text-gray-600 mt-2">
                  Feedback hiérarchique
                </p>
              </div>

              <div className="p-6 bg-gray-50 rounded-lg">
                <h4 className="font-semibold text-gray-900 mb-3">
                  Distribution recommandations
                </h4>
                <div className="space-y-2">
                  {Object.entries(
                    data.indicateursQualitatifs.distributionRecommandations
                  ).map(([type, count]) => (
                    <div
                      key={type}
                      className="flex items-center justify-between text-sm"
                    >
                      <span className="text-gray-600 capitalize">
                        {type === "complements" ? "compléments" : type}
                      </span>
                      <span className="font-semibold text-gray-900">
                        {count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
