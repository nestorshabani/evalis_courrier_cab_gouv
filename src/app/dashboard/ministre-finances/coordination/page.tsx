// src/app/dashboard/ministre-finances/coordination/page.tsx

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Building,
  Users,
  DollarSign,
  TrendingUp,
  BarChart3,
  Target,
  Clock,
  CheckCircle,
  AlertTriangle,
  Mail,
  Phone,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/hooks/useApi";
import { useAuth } from "@/hooks/useAuth";

interface CoordinationFinances {
  id: string;
  nom: string;
  description: string;
  responsable: string;
  email?: string;
  telephone?: string;
  nombreMembres: number;
  dossiersEnCours: number;
  dossiersEnValidation: number;
  dossiersValidesMois: number;
  budgetTotal: number;
  depensesMois: number;
  performance: number;
  delaiMoyenValidation: number;
  dateCreation: string;
  estActive: boolean;
  couleur?: string;
}

interface IndicateurBudget {
  label: string;
  valeur: number;
  variation: number;
  objectif: number;
  statut: "atteint" | "en_cours" | "alerte";
}

export default function CoordinationFinancesPage() {
  const router = useRouter();
  const { apiCall } = useApi();
  const { isLoading: authLoading } = useAuth();

  const [coordination, setCoordination] = useState<CoordinationFinances | null>(
    null
  );
  const [indicateursBudget, setIndicateursBudget] = useState<
    IndicateurBudget[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [periodeRapport, setPeriodeRapport] = useState<string>("mois");

  // Chargement des données de la coordination finances
  useEffect(() => {
    if (authLoading) return;

    const loadCoordinationData = async () => {
      try {
        setIsLoading(true);

        // Charger les données de la coordination finances
        const [coordinationResponse, indicateursResponse] = await Promise.all([
          apiCall("/api/coordinations/finances"),
          apiCall("/api/rapports/indicateurs-budget?periode=" + periodeRapport),
        ]);

        if (coordinationResponse.success) {
          setCoordination(coordinationResponse.data as CoordinationFinances);
        }

        if (indicateursResponse.success) {
          setIndicateursBudget(indicateursResponse.data as IndicateurBudget[]);
        }
      } catch (error) {
        console.error("Erreur chargement coordination finances:", error);
        toast.error("Erreur lors du chargement des données");
        // Fallback sur des données mockées cohérentes
        setCoordination(getCoordinationFinancesMock());
        setIndicateursBudget(getIndicateursBudgetMock());
      } finally {
        setIsLoading(false);
      }
    };

    loadCoordinationData();
  }, [apiCall, authLoading, periodeRapport]);

  const getPerformanceColor = (performance: number) => {
    if (performance >= 90) return "text-green-600 bg-green-50";
    if (performance >= 75) return "text-blue-600 bg-blue-50";
    if (performance >= 60) return "text-yellow-600 bg-yellow-50";
    return "text-red-600 bg-red-50";
  };

  const getStatutColor = (statut: string) => {
    switch (statut) {
      case "atteint":
        return "text-green-700 bg-green-100";
      case "en_cours":
        return "text-blue-700 bg-blue-100";
      case "alerte":
        return "text-red-700 bg-red-100";
      default:
        return "text-gray-700 bg-gray-100";
    }
  };

  const getVariationColor = (variation: number) => {
    return variation >= 0 ? "text-green-600" : "text-red-600";
  };

  const getVariationIcon = (variation: number) => {
    return variation >= 0 ? "↗" : "↘";
  };

  // Données mockées de fallback - COHÉRENTES avec le rôle ministre
  const getCoordinationFinancesMock = (): CoordinationFinances => ({
    id: "coord_finances",
    nom: "Coordination des Finances",
    description:
      "Gestion des ressources financières, budgétaires et de la trésorerie provinciale",
    responsable: "Ministre des Finances",
    email: "finances@maniema.cd",
    telephone: "+243 97 000 0002",
    nombreMembres: 8,
    dossiersEnCours: 15,
    dossiersEnValidation: 12,
    dossiersValidesMois: 45,
    budgetTotal: 2500000000, // 2.5 milliards
    depensesMois: 185000000, // 185 millions
    performance: 85,
    delaiMoyenValidation: 2.5,
    dateCreation: "2024-01-01",
    estActive: true,
    couleur: "#10B981",
  });

  const getIndicateursBudgetMock = (): IndicateurBudget[] => [
    {
      label: "Exécution Budgétaire",
      valeur: 74,
      variation: 2.5,
      objectif: 80,
      statut: "en_cours",
    },
    {
      label: "Engagements Mensuels",
      valeur: 185,
      variation: -5.2,
      objectif: 200,
      statut: "alerte",
    },
    {
      label: "Taux de Validation",
      valeur: 92,
      variation: 3.1,
      objectif: 90,
      statut: "atteint",
    },
    {
      label: "Délai Moyen Validation",
      valeur: 2.5,
      variation: -0.8,
      objectif: 3,
      statut: "atteint",
    },
  ];

  if (authLoading || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
          <p className="text-gray-600">
            Chargement de la coordination finances...
          </p>
        </div>
      </div>
    );
  }

  if (!coordination) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Building className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg">Coordination non trouvée</p>
          <p className="text-gray-400 text-sm mt-1">
            Impossible de charger les données de la coordination finances
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête de page SPÉCIFIQUE ministre */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Ma Coordination - Finances
          </h1>
          <p className="text-gray-600 mt-1">
            Supervision financière et gestion budgétaire provinciale
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <select
            value={periodeRapport}
            onChange={(e) => setPeriodeRapport(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
          >
            <option value="semaine">Semaine</option>
            <option value="mois">Mois</option>
            <option value="trimestre">Trimestre</option>
          </select>

          <button
            onClick={() =>
              router.push("/dashboard/ministre-finances/rapports-sectoriels")
            }
            className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-all duration-200 shadow-sm hover:shadow-md"
          >
            <BarChart3 className="w-4 h-4" />
            <span className="font-medium">Rapports Sectoriels</span>
          </button>
        </div>
      </div>

      {/* Carte principale de la coordination */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-center space-x-4">
            <div
              className="p-3 rounded-xl"
              style={{
                backgroundColor: coordination.couleur
                  ? `${coordination.couleur}20`
                  : "#ECFDF5",
                color: coordination.couleur || "#10B981",
              }}
            >
              <DollarSign className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                {coordination.nom}
              </h2>
              <p className="text-gray-600 mt-1">{coordination.description}</p>
              <div className="flex items-center space-x-4 mt-2">
                {coordination.estActive ? (
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    <UserCheck className="w-3 h-3 mr-1" />
                    Coordination Active
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                    Inactive
                  </span>
                )}
                <span className="text-sm text-gray-500">
                  Créée le{" "}
                  {new Date(coordination.dateCreation).toLocaleDateString(
                    "fr-FR"
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Informations responsables et contact */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
              Responsable
            </h3>
            <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
              <Users className="w-5 h-5 text-gray-400" />
              <div>
                <p className="font-medium text-gray-900">
                  {coordination.responsable}
                </p>
                <p className="text-sm text-gray-500">Ministre des Finances</p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
              Contact
            </h3>
            <div className="space-y-2">
              {coordination.email && (
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                  <Mail className="w-4 h-4" />
                  <span>{coordination.email}</span>
                </div>
              )}
              {coordination.telephone && (
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                  <Phone className="w-4 h-4" />
                  <span>{coordination.telephone}</span>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
              Performance Globale
            </h3>
            <div className="flex items-center space-x-3">
              <div
                className={`px-3 py-2 rounded-lg ${getPerformanceColor(
                  coordination.performance
                )}`}
              >
                <span className="font-bold text-lg">
                  {coordination.performance}%
                </span>
              </div>
              <div className="text-sm text-gray-600">
                {coordination.performance >= 90
                  ? "Performance Excellente"
                  : coordination.performance >= 75
                  ? "Performance Bonne"
                  : coordination.performance >= 60
                  ? "Performance Moyenne"
                  : "À Améliorer"}
              </div>
            </div>
          </div>
        </div>

        {/* Statistiques financières principales */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-2xl border border-green-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-green-800">
                  Budget Total
                </p>
                <p className="text-2xl font-bold text-green-900 mt-1">
                  {(coordination.budgetTotal / 1000000).toFixed(1)}M
                </p>
                <p className="text-xs text-green-600 mt-1">Budget alloué</p>
              </div>
              <div className="p-3 bg-green-200 text-green-700 rounded-xl">
                <DollarSign className="w-6 h-6" />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl border border-blue-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-800">
                  Dépenses Mois
                </p>
                <p className="text-2xl font-bold text-blue-900 mt-1">
                  {(coordination.depensesMois / 1000000).toFixed(1)}M
                </p>
                <p className="text-xs text-blue-600 mt-1">Engagées ce mois</p>
              </div>
              <div className="p-3 bg-blue-200 text-blue-700 rounded-xl">
                <TrendingUp className="w-6 h-6" />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-2xl border border-purple-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-purple-800">
                  En Validation
                </p>
                <p className="text-2xl font-bold text-purple-900 mt-1">
                  {coordination.dossiersEnValidation}
                </p>
                <p className="text-xs text-purple-600 mt-1">
                  Dossiers en attente
                </p>
              </div>
              <div className="p-3 bg-purple-200 text-purple-700 rounded-xl">
                <Clock className="w-6 h-6" />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-2xl border border-orange-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-orange-800">
                  Délai Moyen
                </p>
                <p className="text-2xl font-bold text-orange-900 mt-1">
                  {coordination.delaiMoyenValidation}
                </p>
                <p className="text-xs text-orange-600 mt-1">
                  Jours de traitement
                </p>
              </div>
              <div className="p-3 bg-orange-200 text-orange-700 rounded-xl">
                <Target className="w-6 h-6" />
              </div>
            </div>
          </div>
        </div>

        {/* Indicateurs budgétaires détaillés */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Indicateurs Budgétaires
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {indicateursBudget.map((indicateur, index) => (
              <div
                key={index}
                className="bg-white border border-gray-200 rounded-xl p-4"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="font-medium text-gray-900">
                    {indicateur.label}
                  </span>
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${getStatutColor(
                      indicateur.statut
                    )}`}
                  >
                    {indicateur.statut.replace("_", " ")}
                  </span>
                </div>
                <div className="flex items-end justify-between">
                  <div>
                    <span className="text-2xl font-bold text-gray-900">
                      {indicateur.valeur}
                      {indicateur.label.includes("Délai") ? "j" : "%"}
                    </span>
                    <div
                      className={`flex items-center space-x-1 text-sm ${getVariationColor(
                        indicateur.variation
                      )}`}
                    >
                      <span>{getVariationIcon(indicateur.variation)}</span>
                      <span>{Math.abs(indicateur.variation).toFixed(1)}%</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-gray-500">Objectif</div>
                    <div className="font-medium text-gray-900">
                      {indicateur.objectif}
                      {indicateur.label.includes("Délai") ? "j" : "%"}
                    </div>
                  </div>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2 mt-3">
                  <div
                    className={`h-2 rounded-full ${
                      indicateur.statut === "atteint"
                        ? "bg-green-500"
                        : indicateur.statut === "en_cours"
                        ? "bg-blue-500"
                        : "bg-red-500"
                    }`}
                    style={{
                      width: `${Math.min(
                        100,
                        (indicateur.valeur / indicateur.objectif) * 100
                      )}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Actions rapides pour le ministre */}
        <div className="bg-green-50 rounded-2xl border border-green-200 p-6">
          <div className="flex items-start space-x-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-green-600" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-green-900 mb-2">
                Actions Requises
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button
                  onClick={() =>
                    router.push(
                      "/dashboard/ministre-finances/dossiers-validation"
                    )
                  }
                  className="flex items-center space-x-3 p-3 bg-white rounded-lg border border-green-200 hover:border-green-300 transition-colors text-left"
                >
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  <div>
                    <p className="font-medium text-gray-900">
                      Valider les dossiers
                    </p>
                    <p className="text-sm text-gray-600">
                      {coordination.dossiersEnValidation} dossier(s) en attente
                      de validation
                    </p>
                  </div>
                </button>

                <button
                  onClick={() =>
                    router.push(
                      "/dashboard/ministre-finances/rapports-sectoriels"
                    )
                  }
                  className="flex items-center space-x-3 p-3 bg-white rounded-lg border border-green-200 hover:border-green-300 transition-colors text-left"
                >
                  <BarChart3 className="w-5 h-5 text-green-600" />
                  <div>
                    <p className="font-medium text-gray-900">
                      Rapport financier
                    </p>
                    <p className="text-sm text-gray-600">
                      Examiner le rapport {periodeRapport}ier
                    </p>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
