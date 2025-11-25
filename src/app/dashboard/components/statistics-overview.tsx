"use client";

import { useState, useEffect } from "react";
import {
  FolderOpen,
  CheckCircle,
  Clock,
  AlertTriangle,
  TrendingUp,
  Users,
  FileText,
  BarChart3,
  RefreshCw,
} from "lucide-react";
import { RoleUtilisateur } from "@prisma/client";
import StatCard from "./stat-card";
import { useRouter } from "next/navigation";

interface StatisticsMetrics {
  totalDossiers: number;
  dossiersTraites: number;
  dossiersEnCours: number;
  dossiersEnRetard: number;
  tauxTraitement: number;
  tempsMoyenTraitement: number;
  conseillersActifs: number;
  notesTechniquesProduites: number;
}

interface StatisticsOverviewProps {
  user: {
    id: string;
    nom: string;
    prenom?: string | null;
    email: string;
    role: RoleUtilisateur;
    coordinationId?: string | null;
  };
}

export default function StatisticsOverview({}: StatisticsOverviewProps) {
  const router = useRouter();
  const [metrics, setMetrics] = useState<StatisticsMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // CHARGEMENT DYNAMIQUE DES STATISTIQUES
  useEffect(() => {
    loadStatistics();
  }, []);

  const loadStatistics = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const token = localStorage.getItem("auth-token");

      const response = await fetch("/api/statistiques/overview", {
        headers: {
          "Authorization": "Bearer " + token,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Erreur ${response.status}`);
      }

      const data = await response.json();
      setMetrics(data);
    } catch (err) {
      console.error("Erreur chargement statistiques:", err);
      setError("Impossible de charger les statistiques");
    } finally {
      setIsLoading(false);
    }
  };

  // Utiliser les métriques ou des valeurs par défaut pendant le chargement
  const currentMetrics = metrics || {
    totalDossiers: 0,
    dossiersTraites: 0,
    dossiersEnCours: 0,
    dossiersEnRetard: 0,
    tauxTraitement: 0,
    tempsMoyenTraitement: 0,
    conseillersActifs: 0,
    notesTechniquesProduites: 0,
  };

  // Calculs dérivés
  const dossiersNonTraites =
    currentMetrics.totalDossiers - currentMetrics.dossiersTraites;
  const tauxRetard =
    currentMetrics.totalDossiers > 0
      ? (
          (currentMetrics.dossiersEnRetard / currentMetrics.totalDossiers) *
          100
        ).toFixed(1)
      : "0.0";
  const productiviteMoyenne =
    currentMetrics.conseillersActifs > 0
      ? Math.round(
          currentMetrics.dossiersTraites / currentMetrics.conseillersActifs
        )
      : 0;

  const handleCardClick = (type: string) => {
    switch (type) {
      case "total":
        router.push("/dashboard/dossiers");
        break;
      case "traites":
        router.push("/dashboard/dossiers/valides");
        break;
      case "retard":
        router.push("/dashboard/dossiers/en-retard");
        break;
      case "performance":
        router.push("/dashboard/rapports");
        break;
    }
  };

  if (error) {
    return (
      <div className="space-y-6">
        <div className="text-center py-12">
          <AlertTriangle className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Erreur de chargement
          </h3>
          <p className="text-gray-500 mb-4">{error}</p>
          <button
            onClick={loadStatistics}
            className="flex items-center space-x-2 mx-auto px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Réessayer</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête section */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Vue d'Ensemble</h2>
          <p className="text-gray-600 mt-1">
            Statistiques globales et indicateurs de performance
          </p>
        </div>

        {/* Filtres rapides */}
        <div className="flex items-center space-x-3">
          <select
            className="text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            disabled={isLoading}
          >
            <option>30 derniers jours</option>
            <option>7 derniers jours</option>
            <option>3 derniers mois</option>
            <option>Cette année</option>
          </select>
        </div>
      </div>

      {/* Grille de statistiques principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total des dossiers */}
        <StatCard
          title="Total Dossiers"
          value={currentMetrics.totalDossiers.toLocaleString()}
          icon={FolderOpen}
          trend={{
            value: currentMetrics.totalDossiers > 100 ? 12 : 0,
            type: "positive",
            period: "30 derniers jours",
          }}
          description="Dossiers actifs"
          variant="primary"
          onClick={() => handleCardClick("total")}
          loading={isLoading}
        />

        {/* Dossiers traités */}
        <StatCard
          title="Dossiers Traités"
          value={currentMetrics.dossiersTraites.toLocaleString()}
          icon={CheckCircle}
          trend={{
            value: currentMetrics.dossiersTraites > 50 ? 8 : 0,
            type: "positive",
            period: "30 derniers jours",
          }}
          description={`${currentMetrics.tauxTraitement}% de traitement`}
          variant="success"
          onClick={() => handleCardClick("traites")}
          loading={isLoading}
        />

        {/* Dossiers en retard */}
        <StatCard
          title="Dossiers en Retard"
          value={currentMetrics.dossiersEnRetard.toString()}
          icon={AlertTriangle}
          trend={{
            value: currentMetrics.dossiersEnRetard > 5 ? 5 : 0,
            type: "negative",
            period: "30 derniers jours",
          }}
          description={`${tauxRetard}% du total`}
          variant="error"
          onClick={() => handleCardClick("retard")}
          loading={isLoading}
        />

        {/* Performance globale */}
        <StatCard
          title="Performance"
          value={`${currentMetrics.tauxTraitement}%`}
          icon={TrendingUp}
          trend={{
            value: currentMetrics.tauxTraitement > 60 ? 3.2 : 0,
            type: "positive",
            period: "30 derniers jours",
          }}
          description="Taux de traitement"
          variant="warning"
          onClick={() => handleCardClick("performance")}
          loading={isLoading}
        />
      </div>

      {/* Deuxième ligne - Métriques avancées */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Dossiers en cours */}
        <StatCard
          title="En Cours"
          value={currentMetrics.dossiersEnCours.toString()}
          icon={Clock}
          description="En traitement actif"
          variant="default"
          loading={isLoading}
        />

        {/* Temps moyen traitement */}
        <StatCard
          title="Temps Moyen"
          value={`${currentMetrics.tempsMoyenTraitement}j`}
          icon={BarChart3}
          trend={{
            value: currentMetrics.tempsMoyenTraitement < 5 ? -0.5 : 0,
            type: "positive",
            period: "30 derniers jours",
          }}
          description="Durée moyenne"
          variant="default"
          loading={isLoading}
        />

        {/* Équipe active */}
        <StatCard
          title="Équipe Active"
          value={currentMetrics.conseillersActifs.toString()}
          icon={Users}
          description="Conseillers & chargés d'études"
          variant="default"
          loading={isLoading}
        />

        {/* Notes techniques */}
        <StatCard
          title="Notes Produites"
          value={currentMetrics.notesTechniquesProduites.toString()}
          icon={FileText}
          trend={{
            value: currentMetrics.notesTechniquesProduites > 20 ? 15 : 0,
            type: "positive",
            period: "30 derniers jours",
          }}
          description="Analyses réalisées"
          variant="default"
          loading={isLoading}
        />
      </div>

      {/* Indicateurs de performance avancés */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-4">
        <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-blue-900">
                Productivité Moyenne
              </p>
              <p className="text-2xl font-bold text-blue-700 mt-1">
                {productiviteMoyenne}
              </p>
              <p className="text-xs text-blue-600 mt-1">dossiers/personne</p>
            </div>
            <TrendingUp className="w-8 h-8 text-blue-600" />
          </div>
        </div>

        <div className="bg-green-50 rounded-xl p-4 border border-green-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-green-900">
                Dossiers Résolus
              </p>
              <p className="text-2xl font-bold text-green-700 mt-1">
                {dossiersNonTraites}
              </p>
              <p className="text-xs text-green-600 mt-1">
                en attente de traitement
              </p>
            </div>
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
        </div>

        <div className="bg-orange-50 rounded-xl p-4 border border-orange-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-orange-900">
                Efficacité
              </p>
              <p className="text-2xl font-bold text-orange-700 mt-1">
                {currentMetrics.tempsMoyenTraitement}j
              </p>
              <p className="text-xs text-orange-600 mt-1">cycle moyen</p>
            </div>
            <Clock className="w-8 h-8 text-orange-600" />
          </div>
        </div>
      </div>

      {/* État de chargement global */}
      {isLoading && !metrics && (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-gray-500 mt-4 text-lg">
            Chargement des statistiques...
          </p>
          <p className="text-gray-400 text-sm mt-1">
            Analyse des données en temps réel
          </p>
        </div>
      )}
    </div>
  );
}
