// src/app/dashboard/ministre-finances/rapports-sectoriels/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  TrendingUp,
  Building,
  Download,
  Target,
  BarChart3,
  Loader2,
  AlertTriangle,
  CheckCircle,
  DollarSign,
  PieChart,
  FileText,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";

interface AnalyseFinanciere {
  statsParCategorie: Array<{
    categorie: string;
    totalDossiers: number;
    budgetTotal: number;
    depensesEngagees: number;
    tauxExecution: number;
  }>;
  indicateursBudget: Array<{
    mois: string;
    budgetAlloue: number;
    depensesReelles: number;
    ecartBudget: number;
  }>;
  alertesFinancieres: Array<{
    type: string;
    gravite: "HAUTE" | "MOYENNE" | "BASSE";
    description: string;
    impactBudget: number;
  }>;
}

interface PerformanceCoordination {
  dossiersTraites: number;
  dossiersEnRetard: number;
  tauxValidation: number;
  delaiMoyenValidation: number;
  efficaciteBudgetaire: number;
  indicateursQualite: {
    tauxRejet: number;
    tauxModification: number;
    satisfactionMoyenne: number;
  };
}

interface ImpactBudgetaire {
  decisionsApprobation: {
    count: number;
    impactBudgetTotal: number;
    moyenneParDecision: number;
  };
  decisionsRejet: {
    count: number;
    economiePotentielle: number;
    moyenneParDecision: number;
  };
  demandesComplements: {
    count: number;
    impactBudgetEstime: number;
  };
  efficaciteDecisionnelle: number;
}

interface RecommandationFinanciere {
  type: "BUDGET" | "PROCESSUS" | "RISQUE" | "OPTIMISATION";
  priorite: "HAUTE" | "MOYENNE" | "BASSE";
  titre: string;
  description: string;
  action: string;
  impactEstime: number;
  delaiRecommandation: string;
}

interface IndicateursFinanciers {
  volumeTotalDossiers: number;
  budgetTotalCoordination: number;
  depensesMois: number;
  tauxExecutionBudget: number;
  economiesRealisees: number;
  dossiersAImpactBudget: number;
}

// Interface de réponse mise à jour pour le ministre
interface RapportSectorielMinistreResponse {
  success: boolean;
  data?: {
    periode: {
      dateDebut: string;
      dateFin: string;
    };
    coordination: string;
    analysesFinancieres: AnalyseFinanciere;
    performanceCoordination: PerformanceCoordination;
    impactBudgetaire: ImpactBudgetaire;
    recommandationsFinancieres: RecommandationFinanciere[];
    indicateursFinanciers: IndicateursFinanciers;
  };
  error?: string;
}

export default function RapportsSectorielsMinistrePage() {
  const router = useRouter();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [rapport, setRapport] = useState<
    RapportSectorielMinistreResponse["data"] | null
  >(null);
  const [periode, setPeriode] = useState<"30j" | "90j" | "annee">("90j");
  const [categorieSelectionnee, setCategorieSelectionnee] =
    useState<string>("toutes");

  // Charger les données du rapport sectoriel financier
  const chargerRapport = useCallback(async () => {
    try {
      setLoading(true);

      if (!user?.coordinationId) {
        throw new Error("Coordination non définie");
      }

      // Calcul des dates selon la période
      const now = new Date();
      const dateDebut = new Date();

      switch (periode) {
        case "30j":
          dateDebut.setDate(now.getDate() - 30);
          break;
        case "90j":
          dateDebut.setDate(now.getDate() - 90);
          break;
        case "annee":
          dateDebut.setFullYear(now.getFullYear() - 1);
          break;
      }

      const params = new URLSearchParams({
        dateDebut: dateDebut.toISOString().split("T")[0],
        dateFin: now.toISOString().split("T")[0],
        coordinationId: user.coordinationId,
        ...(categorieSelectionnee !== "toutes" && {
          categorie: categorieSelectionnee,
        }),
      });

      const token = localStorage.getItem("auth-token");
      const response = await fetch(`/api/rapports/sectoriel?${params}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Erreur HTTP: ${response.status}`);
      }

      const data: RapportSectorielMinistreResponse = await response.json();

      if (data.success && data.data) {
        setRapport(data.data);
      } else {
        const errorMessage =
          data.error || "Erreur lors du chargement du rapport financier";
        throw new Error(errorMessage);
      }
    } catch (error) {
      console.error("Erreur chargement rapport sectoriel financier:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Erreur lors du chargement du rapport financier"
      );
    } finally {
      setLoading(false);
    }
  }, [user?.coordinationId, periode, categorieSelectionnee]);

  const telechargerRapport = async () => {
    try {
      const token = localStorage.getItem("auth-token");
      const response = await fetch("/api/rapports/sectoriel", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error("Erreur téléchargement");

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = `rapport-financier-${
        new Date().toISOString().split("T")[0]
      }.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(downloadUrl);

      toast.success("Rapport financier téléchargé avec succès");
    } catch (error) {
      console.error("Erreur téléchargement:", error);
      toast.error("Erreur lors du téléchargement du rapport");
    }
  };

  const getPrioriteColor = (priorite: string) => {
    switch (priorite) {
      case "HAUTE":
        return "text-red-600 bg-red-50 border-red-200";
      case "MOYENNE":
        return "text-yellow-600 bg-yellow-50 border-yellow-200";
      case "BASSE":
        return "text-green-600 bg-green-50 border-green-200";
      default:
        return "text-gray-600 bg-gray-50 border-gray-200";
    }
  };

  const getGraviteColor = (gravite: string) => {
    switch (gravite) {
      case "HAUTE":
        return "text-red-600 bg-red-50";
      case "MOYENNE":
        return "text-yellow-600 bg-yellow-50";
      case "BASSE":
        return "text-green-600 bg-green-50";
      default:
        return "text-gray-600 bg-gray-50";
    }
  };

  const formatMontant = (montant: number): string => {
    if (montant >= 1000000) {
      return `${(montant / 1000000).toFixed(1)}M`;
    } else if (montant >= 1000) {
      return `${(montant / 1000).toFixed(0)}K`;
    }
    return montant.toString();
  };

  const formatTaux = (taux: number): string => {
    return `${Math.round(taux)}%`;
  };

  const formatDelai = (delai: number): string => {
    return `${Math.round(delai)}j`;
  };

  useEffect(() => {
    chargerRapport();
  }, [chargerRapport]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-green-600 mx-auto mb-4" />
          <p className="text-gray-600 text-lg font-medium">
            Chargement du rapport financier...
          </p>
          <p className="text-gray-400 text-sm mt-1">
            Analyse des indicateurs budgétaires
          </p>
        </div>
      </div>
    );
  }

  if (!rapport) {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          Aucune donnée financière disponible
        </h3>
        <p className="text-gray-600 mb-4">
          Aucun rapport financier n'est disponible pour la période sélectionnée
        </p>
        <button
          onClick={chargerRapport}
          className="px-6 py-2 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-colors font-medium"
        >
          Réessayer le chargement
        </button>
      </div>
    );
  }

  const categories =
    rapport.analysesFinancieres?.statsParCategorie?.map((c) => c.categorie) ||
    [];

  return (
    <div className="space-y-6">
      {/* En-tête de page ADAPTÉ ministre */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => router.push("/dashboard/ministre-finances")}
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors p-2 rounded-lg hover:bg-gray-100"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="font-medium">Retour</span>
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Rapports Financiers Sectoriels
            </h1>
            <p className="text-gray-600 mt-1">
              Analyse budgétaire et indicateurs financiers de la coordination
            </p>
            <p className="text-sm text-gray-500 mt-1">
              Période:{" "}
              {new Date(rapport.periode.dateDebut).toLocaleDateString("fr-FR")}{" "}
              - {new Date(rapport.periode.dateFin).toLocaleDateString("fr-FR")}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={telechargerRapport}
            className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-all duration-200 shadow-sm hover:shadow-md font-medium"
          >
            <Download className="w-4 h-4" />
            <span>Exporter PDF</span>
          </button>
        </div>
      </div>

      {/* Indicateurs financiers principaux */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900">
            Indicateurs Financiers Clés
          </h2>
          <div className="flex items-center space-x-2 text-sm text-gray-500">
            <DollarSign className="w-4 h-4" />
            <span>Coordination des Finances</span>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-6 bg-green-50 rounded-2xl border border-green-200">
            <DollarSign className="w-8 h-8 text-green-600 mx-auto mb-3" />
            <div className="text-2xl font-bold text-green-900">
              {formatMontant(
                rapport.indicateursFinanciers.budgetTotalCoordination
              )}
            </div>
            <div className="text-sm text-green-700 mt-2">Budget Total</div>
          </div>

          <div className="text-center p-6 bg-blue-50 rounded-2xl border border-blue-200">
            <PieChart className="w-8 h-8 text-blue-600 mx-auto mb-3" />
            <div className="text-2xl font-bold text-blue-900">
              {formatTaux(rapport.indicateursFinanciers.tauxExecutionBudget)}
            </div>
            <div className="text-sm text-blue-700 mt-2">Taux d'Exécution</div>
          </div>

          <div className="text-center p-6 bg-purple-50 rounded-2xl border border-purple-200">
            <TrendingUp className="w-8 h-8 text-purple-600 mx-auto mb-3" />
            <div className="text-2xl font-bold text-purple-900">
              {formatMontant(rapport.indicateursFinanciers.economiesRealisees)}
            </div>
            <div className="text-sm text-purple-700 mt-2">
              Économies Réalisées
            </div>
          </div>

          <div className="text-center p-6 bg-orange-50 rounded-2xl border border-orange-200">
            <FileText className="w-8 h-8 text-orange-600 mx-auto mb-3" />
            <div className="text-2xl font-bold text-orange-900">
              {rapport.indicateursFinanciers.dossiersAImpactBudget}
            </div>
            <div className="text-sm text-orange-700 mt-2">
              Dossiers à Impact
            </div>
          </div>
        </div>
      </div>

      {/* Filtres et contrôles financiers */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4">
            {/* Filtre catégorie budgétaire */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Catégorie Budgétaire
              </label>
              <select
                value={categorieSelectionnee}
                onChange={(e) => setCategorieSelectionnee(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
              >
                <option value="toutes">Toutes les catégories</option>
                {categories.map((categorie) => (
                  <option key={categorie} value={categorie}>
                    {categorie}
                  </option>
                ))}
              </select>
            </div>

            {/* Période */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Période d'analyse
              </label>
              <div className="flex space-x-1 bg-gray-100 rounded-lg p-1">
                {["30j", "90j", "annee"].map((p) => (
                  <button
                    key={p}
                    onClick={() => setPeriode(p as "30j" | "90j" | "annee")}
                    className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${
                      periode === p
                        ? "bg-white text-gray-900 shadow-sm"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    {p === "30j"
                      ? "30 jours"
                      : p === "90j"
                      ? "Trimestre"
                      : "Année"}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Impact budgétaire des décisions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="text-center p-4 bg-green-50 rounded-xl border border-green-200">
            <CheckCircle className="w-6 h-6 text-green-600 mx-auto mb-2" />
            <div className="text-lg font-bold text-green-900">
              {rapport.impactBudgetaire.decisionsApprobation.count}
            </div>
            <div className="text-xs text-green-700 mb-1">Approbations</div>
            <div className="text-sm font-semibold text-green-800">
              {formatMontant(
                rapport.impactBudgetaire.decisionsApprobation.impactBudgetTotal
              )}
            </div>
          </div>

          <div className="text-center p-4 bg-red-50 rounded-xl border border-red-200">
            <AlertTriangle className="w-6 h-6 text-red-600 mx-auto mb-2" />
            <div className="text-lg font-bold text-red-900">
              {rapport.impactBudgetaire.decisionsRejet.count}
            </div>
            <div className="text-xs text-red-700 mb-1">Rejets</div>
            <div className="text-sm font-semibold text-red-800">
              {formatMontant(
                rapport.impactBudgetaire.decisionsRejet.economiePotentielle
              )}
            </div>
          </div>

          <div className="text-center p-4 bg-blue-50 rounded-xl border border-blue-200">
            <Target className="w-6 h-6 text-blue-600 mx-auto mb-2" />
            <div className="text-lg font-bold text-blue-900">
              {formatTaux(rapport.impactBudgetaire.efficaciteDecisionnelle)}
            </div>
            <div className="text-xs text-blue-700">
              Efficacité Décisionnelle
            </div>
          </div>
        </div>
      </div>

      {/* Analyses financières détaillées */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="border-b border-gray-200 bg-gradient-to-r from-green-50 to-emerald-50 px-6 py-4">
          <h2 className="text-lg font-semibold text-gray-900">
            Analyses Financières par Catégorie
          </h2>
        </div>
        <div className="p-6">
          {!rapport.analysesFinancieres?.statsParCategorie?.length ? (
            <div className="text-center py-8 text-gray-500">
              <p>Aucune donnée financière disponible par catégorie</p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-gray-200">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Catégorie
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Dossiers
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Budget Alloué
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Dépenses Engagées
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Taux d'Exécution
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {rapport.analysesFinancieres.statsParCategorie.map(
                    (categorie) => (
                      <tr
                        key={categorie.categorie}
                        className="hover:bg-gray-50 transition-colors duration-150"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-3">
                            <div className="p-2 bg-green-100 rounded-lg">
                              <Building className="w-4 h-4 text-green-600" />
                            </div>
                            <span className="font-medium text-gray-900">
                              {categorie.categorie}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 font-medium text-gray-900">
                          {categorie.totalDossiers}
                        </td>
                        <td className="px-6 py-4 font-semibold text-gray-900">
                          {formatMontant(categorie.budgetTotal)}
                        </td>
                        <td className="px-6 py-4 font-semibold text-gray-900">
                          {formatMontant(categorie.depensesEngagees)}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                              categorie.tauxExecution >= 80
                                ? "text-green-600 bg-green-50"
                                : categorie.tauxExecution >= 60
                                ? "text-yellow-600 bg-yellow-50"
                                : "text-red-600 bg-red-50"
                            }`}
                          >
                            {formatTaux(categorie.tauxExecution)}
                          </span>
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Performance de la coordination et alertes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Performance coordination */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center space-x-2">
            <BarChart3 className="w-5 h-5 text-blue-500" />
            <span>Performance de la Coordination</span>
          </h3>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-3 bg-blue-50 rounded-lg">
                <div className="text-lg font-bold text-blue-900">
                  {rapport.performanceCoordination.dossiersTraites}
                </div>
                <div className="text-xs text-blue-700">Dossiers Traités</div>
              </div>
              <div className="text-center p-3 bg-red-50 rounded-lg">
                <div className="text-lg font-bold text-red-900">
                  {rapport.performanceCoordination.dossiersEnRetard}
                </div>
                <div className="text-xs text-red-700">En Retard</div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Taux de validation:</span>
                <span className="font-medium text-gray-900">
                  {formatTaux(rapport.performanceCoordination.tauxValidation)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Délai moyen validation:</span>
                <span className="font-medium text-gray-900">
                  {formatDelai(
                    rapport.performanceCoordination.delaiMoyenValidation
                  )}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Efficacité budgétaire:</span>
                <span className="font-medium text-gray-900">
                  {formatTaux(
                    rapport.performanceCoordination.efficaciteBudgetaire
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Alertes financières */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center space-x-2">
            <AlertTriangle className="w-5 h-5 text-red-500" />
            <span>Alertes Financières</span>
          </h3>

          {!rapport.analysesFinancieres?.alertesFinancieres?.length ? (
            <div className="text-center py-4 text-gray-500">
              <CheckCircle className="w-8 h-8 text-green-400 mx-auto mb-2" />
              <p className="text-sm">Aucune alerte financière active</p>
            </div>
          ) : (
            <div className="space-y-3">
              {rapport.analysesFinancieres.alertesFinancieres.map(
                (alerte, index) => (
                  <div
                    key={index}
                    className={`p-3 rounded-lg border ${getGraviteColor(
                      alerte.gravite
                    )}`}
                  >
                    <div className="flex items-start justify-between mb-1">
                      <span className="font-medium text-gray-900">
                        {alerte.type}
                      </span>
                      <span className="text-xs font-medium px-2 py-1 bg-white rounded-full">
                        {alerte.gravite}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">
                      {alerte.description}
                    </p>
                    <p className="text-xs font-semibold text-gray-900">
                      Impact: {formatMontant(alerte.impactBudget)}
                    </p>
                  </div>
                )
              )}
            </div>
          )}
        </div>
      </div>

      {/* Recommandations financières */}
      {rapport.recommandationsFinancieres?.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center space-x-2">
            <Target className="w-5 h-5 text-orange-500" />
            <span>Recommandations Financières Stratégiques</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {rapport.recommandationsFinancieres.map((recommandation, index) => (
              <div
                key={index}
                className={`p-4 rounded-xl border ${getPrioriteColor(
                  recommandation.priorite
                )}`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h4 className="font-medium text-gray-900 mb-1">
                      {recommandation.titre}
                    </h4>
                    <span className="text-xs font-medium px-2 py-1 bg-white rounded-full capitalize">
                      {recommandation.type.toLowerCase()}
                    </span>
                  </div>
                  <span className="text-xs font-medium px-2 py-1 bg-white rounded-full">
                    {recommandation.priorite}
                  </span>
                </div>
                <p className="text-sm text-gray-600 mb-2">
                  {recommandation.description}
                </p>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-gray-900">
                    Action: {recommandation.action}
                  </span>
                  <span className="text-gray-500">
                    {recommandation.delaiRecommandation}
                  </span>
                </div>
                {recommandation.impactEstime > 0 && (
                  <div className="mt-2 text-xs font-semibold text-green-600">
                    Impact estimé: {formatMontant(recommandation.impactEstime)}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Évolution budgétaire */}
      {rapport.analysesFinancieres?.indicateursBudget?.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Évolution Budgétaire Mensuelle
          </h3>

          <div className="space-y-3">
            {rapport.analysesFinancieres.indicateursBudget
              .slice(-6)
              .map((budget, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <span className="text-sm text-gray-600 capitalize">
                    {budget.mois}
                  </span>
                  <div className="flex items-center space-x-4">
                    <div className="text-right">
                      <div className="text-sm font-medium text-gray-900">
                        {formatMontant(budget.budgetAlloue)}
                      </div>
                      <div className="text-xs text-gray-500">Budget</div>
                    </div>
                    <div className="text-right">
                      <div
                        className={`text-sm font-medium ${
                          budget.depensesReelles > budget.budgetAlloue
                            ? "text-red-600"
                            : "text-green-600"
                        }`}
                      >
                        {formatMontant(budget.depensesReelles)}
                      </div>
                      <div className="text-xs text-gray-500">Dépenses</div>
                    </div>
                    <div className="text-right">
                      <div
                        className={`text-sm font-medium ${
                          budget.ecartBudget > 0
                            ? "text-red-600"
                            : "text-green-600"
                        }`}
                      >
                        {formatMontant(Math.abs(budget.ecartBudget))}
                      </div>
                      <div className="text-xs text-gray-500">Écart</div>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
