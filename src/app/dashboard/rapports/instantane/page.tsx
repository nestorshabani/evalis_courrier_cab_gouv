// src/app/dashboard/rapports/instantane/page.tsx
"use client";

import { useState, useEffect } from "react";
import {
  FileText,
  Download,
  Users,
  Clock,
  CheckCircle,
  AlertTriangle,
  Loader2,
  TrendingUp,
  Activity,
} from "lucide-react";
import { toast } from "sonner";

interface Indicateurs {
  totalDossiersActifs: number;
  dossiersEnRetard: number;
  dossiersEnAttente: number;
  courriersEntrantsNonTraites: number;
  courriersSortantsNonTraites: number;
  tauxRetard: number;
}

interface ActiviteRecent {
  id: string;
  type: string;
  description: string;
  utilisateur: string;
  dossier: string | null;
  date: string;
  heure: string;
}

interface Alerte {
  id: string;
  numero: string;
  objet: string;
  coordination: string;
  assigneA: string;
  joursRetard: number;
  priorite: string;
}

interface MetriquesPerformance {
  tempsReponseMoyen: number;
  tauxResolution: number;
  chargeUtilisateurs: Array<{
    utilisateur: string;
    dossiersActifs: number;
    performance: number;
  }>;
}

interface RapportInstantaneResponse {
  error: string;
  success: boolean;
  data: {
    timestamp: string;
    indicateurs: Indicateurs;
    repartition: {
      dossiers: Record<string, number>;
      courriers: Record<string, number>;
    };
    activiteRecent: ActiviteRecent[];
    alertes: Alerte[];
    metriquesPerformance: MetriquesPerformance;
  };
}

export default function RapportInstantanePage() {
  const [loading, setLoading] = useState(true);
  const [, setRefreshing] = useState(false);
  const [rapport, setRapport] = useState<
    RapportInstantaneResponse["data"] | null
  >(null);

  // Charger les données du rapport instantané
  const chargerRapport = async (showRefresh = false) => {
    try {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      console.log("🔄 Début chargement rapport...");
      const token = localStorage.getItem("auth-token");
      const response = await fetch("/api/rapports/instantane", {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      console.log("📡 Statut réponse:", response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error("❌ Erreur détaillée:", errorText);
        throw new Error(`Erreur HTTP: ${response.status}`);
      }

      const data = await response.json();
      console.log("✅ Données reçues:", data);

      if (data.success) {
        setRapport(data.data);
        if (showRefresh) {
          toast.success("Rapport actualisé");
        }
      } else {
        console.error("❌ Erreur dans la réponse:", data.error);
      }
    } catch (error) {
      console.error("💥 Erreur complète:", error);
      toast.error("Erreur lors du chargement du rapport");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const telechargerRapport = async (format: "excel" | "pdf" = "excel") => {
    try {
      const token = localStorage.getItem("auth-token");

      // 1. Récupérer les données du rapport
      const response = await fetch("/api/rapports/instantane", {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) throw new Error("Erreur récupération données");

      const data: RapportInstantaneResponse = await response.json();

      if (!data.success) {
        throw new Error(data.error || "Erreur dans les données");
      }

      // 2. Appeler l'API de génération pour créer le fichier Excel/PDF
      const generateResponse = await fetch(
        `/api/rapports/generer?format=${format}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(data.data),
        }
      );

      if (!generateResponse.ok) {
        throw new Error("Erreur génération fichier");
      }

      // 3. Télécharger le fichier généré
      const blob = await generateResponse.blob();
      const extension = format === "excel" ? "xlsx" : "pdf";
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = `rapport-instantane-${
        new Date().toISOString().split("T")[0]
      }.${extension}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(downloadUrl);

      toast.success(`Rapport ${format.toUpperCase()} téléchargé avec succès`);
    } catch (error) {
      console.error("Erreur téléchargement:", error);
      toast.error("Erreur lors du téléchargement");
    }
  };

  const getPrioriteColor = (priorite: string) => {
    switch (priorite) {
      case "URGENT":
        return "text-red-600 bg-red-50 border-red-200";
      case "ELEVEE":
        return "text-orange-600 bg-orange-50 border-orange-200";
      case "NORMAL":
        return "text-blue-600 bg-blue-50 border-blue-200";
      default:
        return "text-gray-600 bg-gray-50 border-gray-200";
    }
  };

  const getTypeActionColor = (type: string) => {
    switch (type) {
      case "CREATION_DOSSIER":
        return "text-green-600 bg-green-50";
      case "VALIDATION":
        return "text-blue-600 bg-blue-50";
      case "ATTRIBUTION":
        return "text-purple-600 bg-purple-50";
      case "CLOTURE":
        return "text-emerald-600 bg-emerald-50";
      default:
        return "text-gray-600 bg-gray-50";
    }
  };

  const formatTypeAction = (type: string) => {
    const types: Record<string, string> = {
      CREATION_DOSSIER: "Création",
      ATTRIBUTION: "Attribution",
      PRISE_EN_CHARGE: "Prise en charge",
      ANALYSE: "Analyse",
      REDACTION: "Rédaction",
      VALIDATION: "Validation",
      CLOTURE: "Clôture",
      REJET: "Rejet",
    };
    return types[type] || type;
  };

  useEffect(() => {
    chargerRapport();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Chargement du rapport instantané...</p>
        </div>
      </div>
    );
  }

  if (!rapport) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600">Aucune donnée disponible</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Rapport Instantané
          </h1>
          <p className="text-gray-600 mt-1">
            Vue d'ensemble en temps réel de l'activité du cabinet
          </p>
          <p className="text-sm text-gray-500 mt-1">
            Dernière mise à jour:{" "}
            {new Date(rapport.timestamp).toLocaleString("fr-FR")}
          </p>
        </div>

        {/* REMPLACEZ l'ancien bouton par ces DEUX boutons */}
        <div className="flex items-center space-x-2">
          <button
            onClick={() => telechargerRapport("excel")}
            className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-all duration-200"
          >
            <Download className="w-4 h-4" />
            <span className="font-medium">Excel</span>
          </button>

          <button
            onClick={() => telechargerRapport("pdf")}
            className="flex items-center space-x-2 px-4 py-2 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-all duration-200"
          >
            <Download className="w-4 h-4" />
            <span className="font-medium">PDF</span>
          </button>
        </div>
      </div>

      {/* Indicateurs principaux */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="text-center p-6 bg-blue-50 rounded-2xl border border-blue-200">
          <FileText className="w-8 h-8 text-blue-600 mx-auto mb-2" />
          <div className="text-2xl font-bold text-blue-900">
            {rapport.indicateurs.totalDossiersActifs}
          </div>
          <div className="text-sm text-blue-700">Dossiers Actifs</div>
        </div>

        <div className="text-center p-6 bg-green-50 rounded-2xl border border-green-200">
          <CheckCircle className="w-8 h-8 text-green-600 mx-auto mb-2" />
          <div className="text-2xl font-bold text-green-900">
            {rapport.indicateurs.dossiersEnAttente}
          </div>
          <div className="text-sm text-green-700">En Attente</div>
        </div>

        <div className="text-center p-6 bg-red-50 rounded-2xl border border-red-200">
          <Clock className="w-8 h-8 text-red-600 mx-auto mb-2" />
          <div className="text-2xl font-bold text-red-900">
            {rapport.indicateurs.dossiersEnRetard}
          </div>
          <div className="text-sm text-red-700">En Retard</div>
        </div>

        <div className="text-center p-6 bg-purple-50 rounded-2xl border border-purple-200">
          <Users className="w-8 h-8 text-purple-600 mx-auto mb-2" />
          <div className="text-2xl font-bold text-purple-900">
            {Math.round(rapport.indicateurs.tauxRetard)}%
          </div>
          <div className="text-sm text-purple-700">Taux de Retard</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Alertes critiques */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
              <AlertTriangle className="w-5 h-5 text-red-500" />
              <span>Alertes Critiques</span>
            </h2>
            <span className="bg-red-100 text-red-800 text-sm font-medium px-2 py-1 rounded-full">
              {rapport.alertes.length}
            </span>
          </div>

          {rapport.alertes.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-2" />
              <p>Aucune alerte critique</p>
            </div>
          ) : (
            <div className="space-y-3">
              {rapport.alertes.map((alerte) => (
                <div
                  key={alerte.id}
                  className={`p-4 rounded-xl border ${getPrioriteColor(
                    alerte.priorite
                  )}`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="font-medium text-gray-900">
                        {alerte.numero}
                      </p>
                      <p className="text-sm text-gray-600">{alerte.objet}</p>
                    </div>
                    <span className="text-xs font-medium px-2 py-1 bg-red-100 text-red-800 rounded-full">
                      +{alerte.joursRetard}j
                    </span>
                  </div>
                  <div className="text-sm text-gray-600">
                    <p>Coordination: {alerte.coordination}</p>
                    <p>Assigné à: {alerte.assigneA}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Activité récente */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
              <Activity className="w-5 h-5 text-blue-500" />
              <span>Activité Récente</span>
            </h2>
            <span className="bg-blue-100 text-blue-800 text-sm font-medium px-2 py-1 rounded-full">
              {rapport.activiteRecent.length}
            </span>
          </div>

          {rapport.activiteRecent.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>Aucune activité récente</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {rapport.activiteRecent.map((activite) => (
                <div
                  key={activite.id}
                  className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg"
                >
                  <div
                    className={`p-2 rounded-lg ${getTypeActionColor(
                      activite.type
                    )}`}
                  >
                    <Activity className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900">
                      {formatTypeAction(activite.type)}
                    </p>
                    <p className="text-sm text-gray-600 truncate">
                      {activite.description}
                    </p>
                    <div className="flex items-center space-x-2 text-xs text-gray-500 mt-1">
                      <span>Par {activite.utilisateur}</span>
                      <span>•</span>
                      <span>{activite.heure}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Métriques de performance */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center space-x-2">
          <TrendingUp className="w-5 h-5 text-green-500" />
          <span>Métriques de Performance</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center p-4 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl border border-blue-200">
            <Clock className="w-8 h-8 text-blue-600 mx-auto mb-2" />
            <div className="text-xl font-bold text-blue-900">
              {rapport.metriquesPerformance.tempsReponseMoyen.toFixed(1)}h
            </div>
            <div className="text-sm text-blue-700">Temps réponse moyen</div>
          </div>

          <div className="text-center p-4 bg-gradient-to-br from-green-50 to-green-100 rounded-xl border border-green-200">
            <CheckCircle className="w-8 h-8 text-green-600 mx-auto mb-2" />
            <div className="text-xl font-bold text-green-900">
              {Math.round(rapport.metriquesPerformance.tauxResolution)}%
            </div>
            <div className="text-sm text-green-700">Taux de résolution</div>
          </div>

          <div className="text-center p-4 bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl border border-purple-200">
            <Users className="w-8 h-8 text-purple-600 mx-auto mb-2" />
            <div className="text-xl font-bold text-purple-900">
              {rapport.metriquesPerformance.chargeUtilisateurs.length}
            </div>
            <div className="text-sm text-purple-700">Utilisateurs actifs</div>
          </div>
        </div>

        {/* Charge des utilisateurs */}
        {rapport.metriquesPerformance.chargeUtilisateurs.length > 0 && (
          <div className="mt-6">
            <h3 className="font-medium text-gray-900 mb-3">
              Charge par Utilisateur
            </h3>
            <div className="space-y-2">
              {rapport.metriquesPerformance.chargeUtilisateurs.map(
                (user, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <span className="font-medium text-gray-900">
                      {user.utilisateur}
                    </span>
                    <div className="flex items-center space-x-4">
                      <span className="text-sm text-gray-600">
                        {user.dossiersActifs} dossiers
                      </span>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          user.performance >= 80
                            ? "bg-green-100 text-green-800"
                            : user.performance >= 60
                            ? "bg-yellow-100 text-yellow-800"
                            : "bg-red-100 text-red-800"
                        }`}
                      >
                        {Math.round(user.performance)}%
                      </span>
                    </div>
                  </div>
                )
              )}
            </div>
          </div>
        )}
      </div>

      {/* Répartition */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Répartition des dossiers */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <h3 className="font-semibold text-gray-900 mb-4">
            Dossiers par Statut
          </h3>
          <div className="space-y-2">
            {Object.entries(rapport.repartition.dossiers).map(
              ([statut, count]) => (
                <div key={statut} className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 capitalize">
                    {statut.toLowerCase().replace(/_/g, " ")}
                  </span>
                  <span className="font-medium text-gray-900">{count}</span>
                </div>
              )
            )}
          </div>
        </div>

        {/* Répartition des courriers */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <h3 className="font-semibold text-gray-900 mb-4">
            Courriers par Statut
          </h3>
          <div className="space-y-2">
            {Object.entries(rapport.repartition.courriers).map(
              ([statut, count]) => (
                <div key={statut} className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 capitalize">
                    {statut.toLowerCase().replace(/_/g, " ")}
                  </span>
                  <span className="font-medium text-gray-900">{count}</span>
                </div>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
