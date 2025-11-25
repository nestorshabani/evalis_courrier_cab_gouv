//src/app/dashboard/directeur-cabinet/supervision/tableaux/page.tsx

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Download,
  RefreshCw,
  AlertTriangle,
  Building,
  Users,
  FileText,
  Clock,
} from "lucide-react";
import { toast } from "sonner";

import IndicateursPerformance from "./components/indicateurs-performance";
import AlertesDelais from "./components/alertes-delais";
import ComparaisonCoordinations from "./components/comparaison-coordinations";

interface IndicateursGlobaux {
  dossiers: {
    total: number;
    enCours: number;
    valides: number;
    enRetard: number;
    tauxValidation: number;
    tauxRetard: number;
    delaiMoyenTraitement: number;
  };
  courriers: {
    total: number;
    nonTraites: number;
    tauxTraitement: number;
  };
  personnel: {
    totalActifs: number;
    performanceMoyenne: number;
  };
  tendances: {
    evolutionDossiers: number;
    evolutionPerformance: number;
    chargeGlobale: number;
  };
}

interface AlerteDelai {
  id: string;
  type: "RETARD" | "CHARGE_ELEVEE" | "PERFORMANCE_BASSE" | "DOSSIER_BLOQUE";
  severite: "FAIBLE" | "MOYENNE" | "ELEVEE" | "CRITIQUE";
  titre: string;
  description: string;
  cible: string;
  dateDetection: string;
  actionRequise: boolean;
}

interface PerformanceCoordination {
  id: string;
  nom: string;
  couleur: string;
  responsable: string;
  statistiques: {
    totalDossiers: number;
    dossiersEnAttente: number;
    dossiersEnCours: number;
    dossiersValides: number;
    dossiersEnRetard: number;
    tauxValidation: number;
    delaiMoyenTraitement: number;
  };
  membres: number;
  performanceMoyenne: number;
}

interface IndicateurPerformance {
  label: string;
  valeur: number;
  variation?: number;
  unite?: string;
  couleur: "vert" | "rouge" | "jaune" | "bleu";
}

export default function TableauxSupervisionPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [indicateurs, setIndicateurs] = useState<IndicateursGlobaux | null>(
    null
  );
  const [alertes, setAlertes] = useState<AlerteDelai[]>([]);
  const [coordinations, setCoordinations] = useState<PerformanceCoordination[]>(
    []
  );
  const [sectionActive, setSectionActive] = useState<
    "overview" | "alertes" | "performance"
  >("overview");

  useEffect(() => {
    chargerDonneesSupervision();
  }, []);

  const chargerDonneesSupervision = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("auth-token");

      const [indicateursResponse, alertesResponse, coordinationsResponse] =
        await Promise.all([
          fetch("/api/supervision/indicateurs", {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch("/api/supervision/alertes", {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch("/api/supervision/performance-coordinations", {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

      if (indicateursResponse.ok) {
        const data = await indicateursResponse.json();
        setIndicateurs(data.data);
      } else {
        throw new Error("Erreur indicateurs");
      }

      if (alertesResponse.ok) {
        const data = await alertesResponse.json();
        setAlertes(data.data.alertes || []);
      }

      if (coordinationsResponse.ok) {
        const data = await coordinationsResponse.json();
        setCoordinations(data.data.coordinations || []);
      }
    } catch (error) {
      console.error("Erreur chargement supervision:", error);
      toast.error("Erreur lors du chargement des données de supervision");
    } finally {
      setLoading(false);
    }
  };

  const handleRafraichir = () => {
    chargerDonneesSupervision();
    toast.success("Données rafraîchies");
  };

  const handleExporter = () => {
    toast.loading("Préparation de l'export...");
    // Implémentation d'export à venir
    setTimeout(() => {
      toast.success("Export préparé avec succès");
    }, 2000);
  };

  const handleAlerteClick = (alerte: AlerteDelai) => {
    toast.info(`Alerte: ${alerte.titre}`, {
      description: alerte.description,
    });
  };

  const handleCoordinationClick = (coordination: PerformanceCoordination) => {
    router.push(
      `/dashboard/directeur-cabinet/coordonnations/${coordination.id}`
    );
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Tableaux de Supervision
            </h1>
            <p className="text-gray-600 mt-1">
              Chargement des indicateurs de performance...
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="bg-gray-200 rounded-2xl p-6 animate-pulse">
              <div className="h-6 bg-gray-300 rounded mb-4 w-3/4"></div>
              <div className="h-4 bg-gray-300 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const indicateursPerformance: IndicateurPerformance[] = indicateurs
    ? [
        {
          label: "Dossiers Traités",
          valeur: indicateurs.dossiers.total,
          variation: indicateurs.tendances.evolutionDossiers,
          couleur: "bleu",
        },
        {
          label: "Taux Validation",
          valeur: indicateurs.dossiers.tauxValidation,
          variation: indicateurs.tendances.evolutionPerformance,
          unite: "%",
          couleur:
            indicateurs.dossiers.tauxValidation >= 80
              ? "vert"
              : indicateurs.dossiers.tauxValidation >= 60
              ? "jaune"
              : "rouge",
        },
        {
          label: "Délai Moyen",
          valeur: indicateurs.dossiers.delaiMoyenTraitement,
          unite: "j",
          couleur:
            indicateurs.dossiers.delaiMoyenTraitement <= 5
              ? "vert"
              : indicateurs.dossiers.delaiMoyenTraitement <= 10
              ? "jaune"
              : "rouge",
        },
        {
          label: "Performance Équipe",
          valeur: indicateurs.personnel.performanceMoyenne,
          unite: "%",
          couleur:
            indicateurs.personnel.performanceMoyenne >= 80
              ? "vert"
              : indicateurs.personnel.performanceMoyenne >= 60
              ? "jaune"
              : "rouge",
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Tableaux de Supervision
          </h1>
          <p className="text-gray-600 mt-1">
            Indicateurs de performance, alertes et comparaison des coordinations
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={handleRafraichir}
            className="flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Rafraîchir</span>
          </button>
          <button
            onClick={handleExporter}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Exporter</span>
          </button>
        </div>
      </div>

      {/* Navigation par sections */}
      <div className="bg-white rounded-2xl border border-gray-200 p-1">
        <div className="flex space-x-1">
          {[
            { id: "overview", label: "Vue d'ensemble", icon: BarChart3 },
            { id: "alertes", label: "Alertes", icon: AlertTriangle },
            { id: "performance", label: "Performance", icon: Building },
          ].map((section) => {
            const Icon = section.icon;
            return (
              <button
                key={section.id}
                onClick={() =>
                  setSectionActive(
                    section.id as "overview" | "alertes" | "performance"
                  )
                }
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors flex-1 justify-center ${
                  sectionActive === section.id
                    ? "bg-blue-600 text-white"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="font-medium">{section.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Contenu des sections */}
      {sectionActive === "overview" && (
        <div className="space-y-6">
          {/* Indicateurs de performance */}
          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Indicateurs Clés de Performance
            </h2>
            <IndicateursPerformance indicateurs={indicateursPerformance} />
          </div>

          {/* Résumé global */}
          {indicateurs && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white rounded-2xl border border-gray-200 p-6 text-center">
                <FileText className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-gray-900">
                  {indicateurs.dossiers.enCours}
                </div>
                <div className="text-sm text-gray-600">Dossiers en cours</div>
              </div>
              <div className="bg-white rounded-2xl border border-gray-200 p-6 text-center">
                <Clock className="w-8 h-8 text-red-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-gray-900">
                  {indicateurs.dossiers.enRetard}
                </div>
                <div className="text-sm text-gray-600">Dossiers en retard</div>
              </div>
              <div className="bg-white rounded-2xl border border-gray-200 p-6 text-center">
                <Users className="w-8 h-8 text-green-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-gray-900">
                  {indicateurs.personnel.totalActifs}
                </div>
                <div className="text-sm text-gray-600">
                  Collaborateurs actifs
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-gray-200 p-6 text-center">
                <BarChart3 className="w-8 h-8 text-purple-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-gray-900">
                  {indicateurs.tendances.chargeGlobale}%
                </div>
                <div className="text-sm text-gray-600">Charge globale</div>
              </div>
            </div>
          )}
        </div>
      )}

      {sectionActive === "alertes" && (
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Alertes et Délais Critiques
          </h2>
          <AlertesDelais alertes={alertes} onAlerteClick={handleAlerteClick} />
        </div>
      )}

      {sectionActive === "performance" && (
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Performance par Coordination
          </h2>
          <ComparaisonCoordinations
            coordinations={coordinations}
            onCoordinationClick={handleCoordinationClick}
          />
        </div>
      )}
    </div>
  );
}
