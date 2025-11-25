// src/app/dashboard/ministre-finances/page.tsx
"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useApi } from "@/hooks/useApi";
import {
  FileText,
  Clock,
  AlertTriangle,
  CheckCircle,
  BarChart3,
  DollarSign,
  TrendingUp,
  Building,
  ArrowRight,
  Users,
  Calendar,
  Loader2,
} from "lucide-react";

interface StatsMinistre {
  dossiersEnValidation: number;
  dossiersValidesMois: number;
  dossiersRejetesMois: number;
  tauxValidation: number;
  budgetTotal: number;
  depensesMois: number;
  dossiersEnRetard: number;
  delaiMoyenValidation: number;
}

interface DossierValidation {
  id: string;
  numero: string;
  objet: string;
  priorite: "URGENT" | "ELEVEE" | "NORMAL" | "BASSE";
  statut: string;
  dateSoumission: string;
  coordination: {
    id: string;
    nom: string;
    couleur?: string;
  };
  assigneA: {
    id: string;
    nom: string;
    prenom?: string;
  };
  documents: Array<{
    id: string;
    type: string;
    titre: string;
  }>;
  impactBudget?: number;
}

export default function MinistreFinancesDashboard() {
  const router = useRouter();
  const { apiCall } = useApi();
  const [stats, setStats] = useState<StatsMinistre | null>(null);
  const [dossiersValidation, setDossiersValidation] = useState<
    DossierValidation[]
  >([]);
  const [loading, setLoading] = useState(true);

  // Récupération des données avec useApi cohérent
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);

        const [statsResponse, dossiersResponse] = await Promise.all([
          apiCall("/api/dashboard/stats?role=MINISTRE_FINANCES"),
          apiCall("/api/dossiers/en-validation?limit=5"),
        ]);

        if (statsResponse.success && statsResponse.data) {
          setStats(statsResponse.data as StatsMinistre);
        } else {
          throw new Error(statsResponse.error || "Erreur stats");
        }

        if (dossiersResponse.success && dossiersResponse.data) {
          const data = dossiersResponse.data as {
            dossiers?: DossierValidation[];
          };
          setDossiersValidation(data.dossiers || []);
        } else {
          throw new Error(dossiersResponse.error || "Erreur dossiers");
        }
      } catch (error) {
        console.error("Erreur chargement dashboard ministre:", error);
        toast.error("Erreur lors du chargement des données du dashboard");

        // Fallback sur des données par défaut cohérentes
        setStats({
          dossiersEnValidation: 0,
          dossiersValidesMois: 0,
          dossiersRejetesMois: 0,
          tauxValidation: 0,
          budgetTotal: 0,
          depensesMois: 0,
          dossiersEnRetard: 0,
          delaiMoyenValidation: 0,
        });
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [apiCall]);

  const actionsRapides = [
    {
      titre: "Dossiers à Valider",
      description: "Valider les dossiers soumis pour approbation financière",
      icon: CheckCircle,
      action: () =>
        router.push("/dashboard/ministre-finances/dossiers-validation"),
      couleur: "green" as const,
    },
    {
      titre: "Rapports Sectoriels",
      description: "Analyser les indicateurs budgétaires et financiers",
      icon: BarChart3,
      action: () =>
        router.push("/dashboard/ministre-finances/rapports-sectoriels"),
      couleur: "blue" as const,
    },
    {
      titre: "Tableaux de Bord",
      description: "Tableaux de bord financiers et indicateurs de performance",
      icon: TrendingUp,
      action: () => router.push("/dashboard/ministre-finances/tableaux-bord"),
      couleur: "purple" as const,
    },
    {
      titre: "Ma Coordination",
      description: "Gérer la coordination des finances et le budget",
      icon: Building,
      action: () => router.push("/dashboard/ministre-finances/coordination"),
      couleur: "orange" as const,
    },
  ];

  const couleurs = {
    blue: {
      bg: "bg-blue-100",
      hover: "hover:bg-blue-200",
      text: "text-blue-600",
      border: "border-blue-200",
    },
    green: {
      bg: "bg-green-100",
      hover: "hover:bg-green-200",
      text: "text-green-600",
      border: "border-green-200",
    },
    purple: {
      bg: "bg-purple-100",
      hover: "hover:bg-purple-200",
      text: "text-purple-600",
      border: "border-purple-200",
    },
    orange: {
      bg: "bg-orange-100",
      hover: "hover:bg-orange-200",
      text: "text-orange-600",
      border: "border-orange-200",
    },
    red: {
      bg: "bg-red-100",
      hover: "hover:bg-red-200",
      text: "text-red-600",
      border: "border-red-200",
    },
    yellow: {
      bg: "bg-yellow-100",
      hover: "hover:bg-yellow-200",
      text: "text-yellow-600",
      border: "border-yellow-200",
    },
  };

  const getPrioriteColor = (priorite: string) => {
    switch (priorite) {
      case "URGENT":
        return couleurs.red;
      case "ELEVEE":
        return couleurs.orange;
      case "NORMAL":
        return couleurs.blue;
      case "BASSE":
        return couleurs.yellow;
      default:
        return couleurs.blue;
    }
  };

  const handleValiderDossier = async (dossierId: string) => {
    try {
      const response = await apiCall(`/api/dossiers/${dossierId}/valider`, {
        method: "POST",
      });

      if (response.success) {
        toast.success("Dossier validé avec succès");
        // Recharger les données
        const dossiersResponse = await apiCall(
          "/api/dossiers/en-validation?limit=5"
        );
        if (dossiersResponse.success && dossiersResponse.data) {
          const data = dossiersResponse.data as {
            dossiers?: DossierValidation[];
          };
          setDossiersValidation(data.dossiers || []);
        }
      } else {
        throw new Error(response.error || "Erreur validation");
      }
    } catch (error) {
      console.error("Erreur validation dossier:", error);
      toast.error("Erreur lors de la validation du dossier");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50/50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600 text-lg font-medium">
            Chargement du tableau de bord...
          </p>
          <p className="text-gray-400 text-sm mt-1">
            Préparation des indicateurs financiers
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50/50">
      <div className="space-y-6 p-6">
        {/* En-tête */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="p-3 bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg">
                <DollarSign className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Tableau de Bord - Ministre des Finances
                </h1>
                <p className="text-gray-600 mt-1">
                  Supervision financière et validation des dossiers de la
                  coordination
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Statistiques Financières */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  En Validation
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {stats?.dossiersEnValidation || 0}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Dossiers en attente
                </p>
              </div>
              <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                <FileText className="w-6 h-6" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Taux Validation
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {stats?.tauxValidation || 0}%
                </p>
                <p className="text-xs text-gray-500 mt-1">Ce mois</p>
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
                  Budget Total
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {stats?.budgetTotal
                    ? `${(stats.budgetTotal / 1000000).toFixed(1)}M`
                    : "0"}
                </p>
                <p className="text-xs text-gray-500 mt-1">Budget alloué</p>
              </div>
              <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
                <DollarSign className="w-6 h-6" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Dépenses Mois
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {stats?.depensesMois
                    ? `${(stats.depensesMois / 1000).toFixed(0)}K`
                    : "0"}
                </p>
                <p className="text-xs text-gray-500 mt-1">Engagées</p>
              </div>
              <div className="p-3 bg-orange-50 text-orange-600 rounded-xl">
                <TrendingUp className="w-6 h-6" />
              </div>
            </div>
          </div>
        </div>

        {/* Actions Rapides */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {actionsRapides.map((action, index) => {
            const Icon = action.icon;
            const couleur = couleurs[action.couleur];

            return (
              <button
                key={index}
                onClick={action.action}
                className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-all duration-200 text-left group hover:border-gray-300"
              >
                <div className="flex items-center space-x-3 mb-3">
                  <div
                    className={`p-2 rounded-lg ${couleur.bg} ${couleur.hover} transition-colors`}
                  >
                    <Icon className={`w-5 h-5 ${couleur.text}`} />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    {action.titre}
                  </h3>
                </div>
                <p className="text-sm text-gray-600 mb-4">
                  {action.description}
                </p>
                <div className="flex items-center text-sm font-medium text-gray-500 group-hover:text-gray-700">
                  Accéder <ArrowRight className="w-4 h-4 ml-1" />
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Dossiers en Attente de Validation */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm">
            <div className="border-b border-gray-200 bg-gray-50 px-6 py-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900">
                  Dossiers en Attente de Validation
                </h2>
                <button
                  onClick={() =>
                    router.push(
                      "/dashboard/ministre-finances/dossiers-validation"
                    )
                  }
                  className="text-sm font-medium text-blue-600 hover:text-blue-700"
                >
                  Voir tous
                </button>
              </div>
            </div>

            <div className="p-6">
              <div className="space-y-4">
                {dossiersValidation.length > 0 ? (
                  dossiersValidation.map((dossier) => {
                    const prioriteCouleur = getPrioriteColor(dossier.priorite);

                    return (
                      <div
                        key={dossier.id}
                        className="flex items-center justify-between p-4 border border-gray-100 rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        <div className="flex items-center space-x-4 flex-1 min-w-0">
                          <div
                            className={`p-2 rounded-lg ${prioriteCouleur.bg}`}
                          >
                            <FileText
                              className={`w-4 h-4 ${prioriteCouleur.text}`}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center space-x-2 mb-1">
                              <span className="font-medium text-gray-900 text-sm font-mono">
                                {dossier.numero}
                              </span>
                              <span
                                className={`px-2 py-1 text-xs font-medium rounded-full ${couleurs.yellow.bg} ${couleurs.yellow.text}`}
                              >
                                En Validation
                              </span>
                            </div>
                            <p className="text-gray-700 text-sm mb-2 line-clamp-2">
                              {dossier.objet}
                            </p>
                            <div className="flex items-center space-x-3 text-xs text-gray-500">
                              <div className="flex items-center space-x-1">
                                <Building className="w-3 h-3" />
                                <span>{dossier.coordination.nom}</span>
                              </div>
                              <div className="flex items-center space-x-1">
                                <Users className="w-3 h-3" />
                                <span>
                                  {dossier.assigneA.prenom}{" "}
                                  {dossier.assigneA.nom}
                                </span>
                              </div>
                              <div className="flex items-center space-x-1">
                                <Calendar className="w-3 h-3" />
                                <span>
                                  {new Date(
                                    dossier.dateSoumission
                                  ).toLocaleDateString("fr-FR")}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                        <button
                          onClick={() => handleValiderDossier(dossier.id)}
                          className="flex items-center space-x-1 px-3 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors shadow-sm"
                        >
                          <CheckCircle className="w-4 h-4" />
                          <span>Valider</span>
                        </button>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <CheckCircle className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                    <p className="font-medium">
                      Aucun dossier en attente de validation
                    </p>
                    <p className="text-sm text-gray-400 mt-1">
                      Tous les dossiers ont été traités
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Alertes et Indicateurs */}
          <div className="space-y-6">
            {/* Alertes Budget */}
            <div className="bg-red-50 rounded-2xl border border-red-200 p-6">
              <div className="flex items-start space-x-3">
                <div className="p-2 bg-red-100 rounded-lg">
                  <AlertTriangle className="w-5 h-5 text-red-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-red-900 mb-2">
                    Vigilance Budgétaire
                  </h3>
                  <div className="text-sm text-red-700 space-y-1">
                    <p>
                      • {stats?.dossiersEnRetard || 0} dossier(s) avec impact
                      financier en retard
                    </p>
                    <p>
                      • Dépenses du mois :{" "}
                      {stats?.depensesMois
                        ? `${(stats.depensesMois / 1000).toFixed(0)}K`
                        : "0"}{" "}
                      sur budget alloué
                    </p>
                    <p>• Taux d'engagement budgétaire à surveiller</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Indicateurs de Performance */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Indicateurs Clés
              </h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">
                    Dossiers validés ce mois
                  </span>
                  <span className="font-semibold text-gray-900">
                    {stats?.dossiersValidesMois || 0}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">
                    Dossiers rejetés
                  </span>
                  <span className="font-semibold text-red-600">
                    {stats?.dossiersRejetesMois || 0}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">
                    Taux de validation
                  </span>
                  <span className="font-semibold text-green-600">
                    {stats?.tauxValidation || 0}%
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">
                    Délai moyen validation
                  </span>
                  <span className="font-semibold text-gray-900">
                    {stats?.delaiMoyenValidation || 0} jours
                  </span>
                </div>
              </div>
            </div>

            {/* Actions Immédiates */}
            <div className="bg-blue-50 rounded-2xl border border-blue-200 p-6">
              <div className="flex items-start space-x-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Clock className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-blue-900 mb-2">
                    Actions Requises
                  </h3>
                  <div className="text-sm text-blue-700 space-y-2">
                    <button
                      onClick={() =>
                        router.push(
                          "/dashboard/ministre-finances/dossiers-validation"
                        )
                      }
                      className="block text-left hover:underline w-full"
                    >
                      • Valider {stats?.dossiersEnValidation || 0} dossier(s) en
                      attente
                    </button>
                    <button
                      onClick={() =>
                        router.push(
                          "/dashboard/ministre-finances/rapports-sectoriels"
                        )
                      }
                      className="block text-left hover:underline w-full"
                    >
                      • Examiner le rapport financier mensuel
                    </button>
                    <button
                      onClick={() =>
                        router.push("/dashboard/ministre-finances/coordination")
                      }
                      className="block hover:underline w-full text-left"
                    >
                      • Réviser l'exécution budgétaire
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
