// src/app/dashboard/charge-etudes/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  Clock,
  AlertTriangle,
  CheckCircle,
  Calendar,
  Search,
  Eye,
  Edit,
  Users,
  Building,
  Loader2,
  Brain,
  BarChart3,
  Target,
} from "lucide-react";
import { toast } from "sonner";
import { StatutDossier, PrioriteDossier } from "@prisma/client";
import { useApi } from "@/hooks/useApi";

// Interface COHÉRENTE avec l'API
interface Dossier {
  id: string;
  numero: string;
  objet: string;
  typeExpediteur:
    | "CITOYEN"
    | "ENTREPRISE"
    | "ONG"
    | "COMMERCANT"
    | "ADMINISTRATION"
    | "AUTRE";
  nomExpediteur: string;
  statut: StatutDossier;
  priorite: PrioriteDossier;
  dateEnregistrement: string;
  dateAttribution?: string;
  datePriseEnCharge?: string;
  dateSoumission?: string;
  delaiTraitementMax: number;
  coordinationId: string;
  coordination: { id: string; nom: string; couleur?: string };
  assigneA?: { id: string; nom: string; prenom?: string };
  documents: Array<{ type: string; estValide: boolean }>;
  estEnRetard?: boolean;
}

interface StatsResponse {
  success: boolean;
  data: {
    dossiersTotal: number;
    dossiersEnCours: number;
    dossiersEnRetard: number;
    dossiersTraitesMois: number;
    tauxRespectDelais: number;
    delaiMoyenTraitement: number;
    etudesEnCours: number;
    rapportsProduits: number;
  };
}

interface MesDossiersResponse {
  success: boolean;
  data: {
    dossiers: Dossier[];
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    stats?: {
      total: number;
      enRetard: number;
      totalRelances: number;
      parStatut: Record<string, number>;
    };
  };
}

// Fonctions de formatage
function formatStatut(statut: StatutDossier): string {
  const statutMap: Record<StatutDossier, string> = {
    [StatutDossier.ATTENTE_ATTRIBUTION]: "En attente d'attribution",
    [StatutDossier.ATTRIBUE]: "Assigné",
    [StatutDossier.EN_TRAITEMENT]: "En traitement",
    [StatutDossier.EN_VALIDATION]: "En validation",
    [StatutDossier.VALIDE]: "Validé",
    [StatutDossier.CLOTURE]: "Clôturé",
    [StatutDossier.REJETE]: "Rejeté",
    [StatutDossier.ARCHIVE]: "Archivé",
  };
  return statutMap[statut];
}

function formatPriorite(priorite: PrioriteDossier): string {
  const prioriteMap: Record<PrioriteDossier, string> = {
    [PrioriteDossier.URGENT]: "Urgent",
    [PrioriteDossier.ELEVEE]: "Élevée",
    [PrioriteDossier.NORMAL]: "Normal",
    [PrioriteDossier.BASSE]: "Basse",
  };
  return prioriteMap[priorite];
}

export default function ChargeEtudesDashboard() {
  const router = useRouter();
  const { apiCall } = useApi();

  const [dossiers, setDossiers] = useState<Dossier[]>([]);
  const [stats, setStats] = useState({
    dossiersTotal: 0,
    dossiersEnCours: 0,
    dossiersEnRetard: 0,
    dossiersTraitesMois: 0,
    tauxRespectDelais: 0,
    delaiMoyenTraitement: 0,
    etudesEnCours: 0,
    rapportsProduits: 0,
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatut, setFilterStatut] = useState<StatutDossier | "TOUS">(
    "TOUS"
  );
  const [filterPriorite, setFilterPriorite] = useState<
    PrioriteDossier | "TOUS"
  >("TOUS");
  const [isLoading, setIsLoading] = useState(true);
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  // Fonctions utilitaires pour les styles
  const getStatutColor = (statut: StatutDossier) => {
    switch (statut) {
      case StatutDossier.ATTENTE_ATTRIBUTION:
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case StatutDossier.ATTRIBUE:
        return "bg-blue-100 text-blue-800 border-blue-200";
      case StatutDossier.EN_TRAITEMENT:
        return "bg-orange-100 text-orange-800 border-orange-200";
      case StatutDossier.EN_VALIDATION:
        return "bg-purple-100 text-purple-800 border-purple-200";
      case StatutDossier.VALIDE:
        return "bg-green-100 text-green-800 border-green-200";
      case StatutDossier.CLOTURE:
        return "bg-emerald-100 text-emerald-800 border-emerald-200";
      case StatutDossier.REJETE:
        return "bg-red-100 text-red-800 border-red-200";
      case StatutDossier.ARCHIVE:
        return "bg-gray-100 text-gray-800 border-gray-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getPrioriteColor = (priorite: PrioriteDossier) => {
    switch (priorite) {
      case PrioriteDossier.URGENT:
        return "bg-red-100 text-red-800 border-red-200";
      case PrioriteDossier.ELEVEE:
        return "bg-orange-100 text-orange-800 border-orange-200";
      case PrioriteDossier.NORMAL:
        return "bg-blue-100 text-blue-800 border-blue-200";
      case PrioriteDossier.BASSE:
        return "bg-gray-100 text-gray-800 border-gray-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getJoursRestants = (dossier: Dossier) => {
    if (!dossier.datePriseEnCharge || !dossier.delaiTraitementMax) return null;

    const datePriseEnCharge = new Date(dossier.datePriseEnCharge);
    const dateEcheance = new Date(datePriseEnCharge);
    dateEcheance.setDate(dateEcheance.getDate() + dossier.delaiTraitementMax);

    const aujourdhui = new Date();
    const diffTime = dateEcheance.getTime() - aujourdhui.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    return diffDays;
  };

  // Charger les statistiques
  const loadStats = useCallback(async () => {
    try {
      const response = (await apiCall(
        "/api/statistiques/charge-etudes"
      )) as StatsResponse;
      if (response.success) {
        setStats(response.data);
      }
    } catch (error) {
      console.error("Erreur chargement stats:", error);
      toast.error("Erreur lors du chargement des statistiques");
    }
  }, [apiCall]);

  // Charger les dossiers assignés
  const loadDossiers = useCallback(async () => {
    try {
      setIsLoading(true);

      const params = new URLSearchParams();
      if (searchTerm) params.append("search", searchTerm);
      if (filterStatut !== "TOUS") params.append("statut", filterStatut);
      if (filterPriorite !== "TOUS") params.append("priorite", filterPriorite);

      const queryString = params.toString();
      const url = queryString
        ? `/api/dossiers/mes-dossiers?${queryString}`
        : "/api/dossiers/mes-dossiers";

      const response = (await apiCall(url)) as MesDossiersResponse;

      if (
        response.success &&
        response.data &&
        Array.isArray(response.data.dossiers)
      ) {
        setDossiers(response.data.dossiers);
        if (isInitialLoad) {
          setIsInitialLoad(false);
        }
      } else {
        throw new Error(
          response.data ? "Format de données invalide" : "Erreur API"
        );
      }
    } catch (error) {
      console.error("Erreur chargement dossiers:", error);
      toast.error("Erreur lors du chargement des dossiers");
      setDossiers([]);
    } finally {
      setIsLoading(false);
    }
  }, [searchTerm, filterStatut, filterPriorite, apiCall, isInitialLoad]);

  // API pour prendre en charge un dossier
  const prendreEnChargeDossier = async (dossierId: string) => {
    try {
      setIsLoading(true);

      const response = await apiCall(
        `/api/dossiers/${dossierId}/prendre-en-charge`,
        {
          method: "POST",
        }
      );

      if (response.success) {
        toast.success("Dossier pris en charge avec succès");
        await Promise.all([loadDossiers(), loadStats()]);
      } else {
        throw new Error(response.error || "Erreur lors de la prise en charge");
      }
    } catch (error) {
      console.error("Erreur prise en charge:", error);
      toast.error("Erreur lors de la prise en charge du dossier");
    } finally {
      setIsLoading(false);
    }
  };

  // Effets pour charger les données
  useEffect(() => {
    const loadData = async () => {
      await Promise.all([loadDossiers(), loadStats()]);
    };

    loadData();
  }, [loadDossiers, loadStats]);

  if (isInitialLoad) {
    return (
      <div className="min-h-screen bg-gray-50/50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600 text-lg font-medium">
            Chargement de votre espace études...
          </p>
          <p className="text-gray-400 text-sm mt-1">
            Préparation des données et indicateurs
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
              <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg">
                <Brain className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Tableau de Bord - Chargé d'Études
                </h1>
                <p className="text-gray-600 mt-1">
                  Centre d'analyse technique et d'études spécialisées
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <button
                onClick={() =>
                  router.push("/dashboard/charge-etudes/mes-dossiers")
                }
                className="flex items-center space-x-2 px-6 py-3 bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all duration-200 shadow-lg hover:shadow-xl"
              >
                <FileText className="w-5 h-5" />
                <span className="font-semibold">Mes Dossiers</span>
              </button>
            </div>
          </div>
        </div>

        {/* Statistiques spécialisées chargé d'études */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-900">
                  Dossiers en cours
                </p>
                <p className="text-2xl font-bold text-blue-600 mt-1">
                  {stats.dossiersEnCours}
                </p>
                <p className="text-xs text-blue-700 mt-1">Assignés à vous</p>
              </div>
              <FileText className="w-8 h-8 text-blue-400" />
            </div>
          </div>

          <div className="bg-gradient-to-br from-orange-50 to-orange-100 border border-orange-200 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-orange-900">
                  Études en cours
                </p>
                <p className="text-2xl font-bold text-orange-600 mt-1">
                  {stats.etudesEnCours}
                </p>
                <p className="text-xs text-orange-700 mt-1">
                  Analyses techniques
                </p>
              </div>
              <Target className="w-8 h-8 text-orange-400" />
            </div>
          </div>

          <div className="bg-gradient-to-br from-red-50 to-red-100 border border-red-200 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-red-900">
                  Dossiers en retard
                </p>
                <p className="text-2xl font-bold text-red-600 mt-1">
                  {stats.dossiersEnRetard}
                </p>
                <p className="text-xs text-red-700 mt-1">Hors délai</p>
              </div>
              <AlertTriangle className="w-8 h-8 text-red-400" />
            </div>
          </div>

          <div className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-green-900">
                  Respect des délais
                </p>
                <p className="text-2xl font-bold text-green-600 mt-1">
                  {stats.tauxRespectDelais}%
                </p>
                <p className="text-xs text-green-700 mt-1">
                  Taux de conformité
                </p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-400" />
            </div>
          </div>
        </div>

        {/* Contenu principal */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Barre de recherche et filtres */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
                <div className="flex-1 max-w-md">
                  <div className="relative">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Rechercher un dossier par numéro, objet..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                    />
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <select
                    value={filterStatut}
                    onChange={(e) =>
                      setFilterStatut(e.target.value as StatutDossier | "TOUS")
                    }
                    className="px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                  >
                    <option value="TOUS">Tous les statuts</option>
                    {Object.values(StatutDossier).map((statut) => (
                      <option key={statut} value={statut}>
                        {formatStatut(statut)}
                      </option>
                    ))}
                  </select>

                  <select
                    value={filterPriorite}
                    onChange={(e) =>
                      setFilterPriorite(
                        e.target.value as PrioriteDossier | "TOUS"
                      )
                    }
                    className="px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                  >
                    <option value="TOUS">Toutes priorités</option>
                    {Object.values(PrioriteDossier).map((priorite) => (
                      <option key={priorite} value={priorite}>
                        {formatPriorite(priorite)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Liste des dossiers */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="border-b border-gray-200 bg-gray-50 px-6 py-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Dossiers Assignés
                    <span className="text-gray-500 font-normal ml-2">
                      ({dossiers.length})
                    </span>
                  </h3>
                  {isLoading && (
                    <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                  )}
                </div>
              </div>

              <div className="divide-y divide-gray-200">
                {dossiers.length === 0 ? (
                  <div className="p-8 text-center">
                    <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500 font-medium text-lg">
                      {searchTerm ||
                      filterStatut !== "TOUS" ||
                      filterPriorite !== "TOUS"
                        ? "Aucun dossier ne correspond à vos critères"
                        : "Aucun dossier ne vous est actuellement assigné"}
                    </p>
                    <p className="text-sm text-gray-400 mt-2">
                      Les dossiers vous seront assignés par le Directeur de
                      Cabinet
                    </p>
                  </div>
                ) : (
                  dossiers.map((dossier) => {
                    const joursRestants = getJoursRestants(dossier);
                    const estEnRetard =
                      joursRestants !== null && joursRestants < 0;

                    return (
                      <div
                        key={dossier.id}
                        className="p-6 hover:bg-gray-50 transition-colors group"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center space-x-3 mb-3">
                              <span className="text-sm font-mono text-blue-600 bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-200 font-semibold">
                                {dossier.numero}
                              </span>
                              <span
                                className={`px-3 py-1.5 text-xs font-semibold rounded-full border ${getPrioriteColor(
                                  dossier.priorite
                                )}`}
                              >
                                {formatPriorite(dossier.priorite)}
                              </span>
                              <span
                                className={`px-3 py-1.5 text-xs font-semibold rounded-full border ${getStatutColor(
                                  dossier.statut
                                )}`}
                              >
                                {formatStatut(dossier.statut)}
                              </span>
                            </div>

                            <h4 className="text-lg font-semibold text-gray-900 mb-3 group-hover:text-blue-600 transition-colors">
                              {dossier.objet}
                            </h4>

                            <div className="flex items-center space-x-6 text-sm text-gray-600 mb-3">
                              <div className="flex items-center space-x-2">
                                <Building className="w-4 h-4" />
                                <span className="font-medium">
                                  {dossier.coordination.nom}
                                </span>
                              </div>
                              <div className="flex items-center space-x-2">
                                <Users className="w-4 h-4" />
                                <span>{dossier.nomExpediteur}</span>
                              </div>
                              <div className="flex items-center space-x-2">
                                <Calendar className="w-4 h-4" />
                                <span>
                                  {new Date(
                                    dossier.dateEnregistrement
                                  ).toLocaleDateString("fr-FR")}
                                </span>
                              </div>
                            </div>

                            {joursRestants !== null && (
                              <div
                                className={`flex items-center space-x-2 text-sm font-medium ${
                                  estEnRetard
                                    ? "text-red-600"
                                    : joursRestants <= 2
                                    ? "text-orange-600"
                                    : "text-green-600"
                                }`}
                              >
                                <Clock className="w-4 h-4" />
                                <span>
                                  {estEnRetard
                                    ? `En retard de ${Math.abs(
                                        joursRestants
                                      )} jour(s)`
                                    : `${joursRestants} jour(s) restant(s)`}
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="flex items-center space-x-2 ml-4">
                            <button
                              onClick={() =>
                                router.push(
                                  `/dashboard/charge-etudes/mes-dossiers/${dossier.id}`
                                )
                              }
                              className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all duration-200"
                              title="Voir le dossier"
                            >
                              <Eye className="w-4 h-4" />
                            </button>

                            {dossier.statut === StatutDossier.ATTRIBUE && (
                              <button
                                onClick={() =>
                                  prendreEnChargeDossier(dossier.id)
                                }
                                disabled={isLoading}
                                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors shadow-sm"
                              >
                                <CheckCircle className="w-4 h-4" />
                                <span>Prendre en charge</span>
                              </button>
                            )}

                            {dossier.statut === StatutDossier.EN_TRAITEMENT && (
                              <button
                                onClick={() =>
                                  router.push(
                                    `/dashboard/charge-etudes/mes-dossiers/${dossier.id}/traiter`
                                  )
                                }
                                className="flex items-center space-x-2 px-4 py-2 bg-orange-600 text-white text-sm font-semibold rounded-lg hover:bg-orange-700 transition-colors shadow-sm"
                              >
                                <Edit className="w-4 h-4" />
                                <span>Continuer le traitement</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Sidebar - Actions et indicateurs */}
          <div className="space-y-6">
            {/* Actions rapides */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center space-x-2">
                <Brain className="w-5 h-5 text-blue-600" />
                <span>Actions Rapides</span>
              </h3>
              <div className="space-y-3">
                <button
                  onClick={() =>
                    router.push("/dashboard/charge-etudes/mes-dossiers")
                  }
                  className="w-full flex items-center space-x-3 p-4 text-left text-gray-700 rounded-xl hover:bg-blue-50 hover:border-blue-200 transition-all duration-200 border border-gray-200 group"
                >
                  <FileText className="w-5 h-5 text-blue-600 group-hover:text-blue-700" />
                  <div>
                    <p className="font-semibold">Mes Dossiers</p>
                    <p className="text-sm text-gray-500">
                      Consulter tous mes dossiers assignés
                    </p>
                  </div>
                </button>

                <button
                  onClick={() =>
                    router.push(
                      "/dashboard/charge-etudes/documents-etudes/nouvelle"
                    )
                  }
                  className="w-full flex items-center space-x-3 p-4 text-left text-gray-700 rounded-xl hover:bg-green-50 hover:border-green-200 transition-all duration-200 border border-gray-200 group"
                >
                  <Edit className="w-5 h-5 text-green-600 group-hover:text-green-700" />
                  <div>
                    <p className="font-semibold">Nouvelle Étude</p>
                    <p className="text-sm text-gray-500">
                      Démarrer une nouvelle analyse technique
                    </p>
                  </div>
                </button>

                <button
                  onClick={() =>
                    router.push("/dashboard/charge-etudes/calendrier")
                  }
                  className="w-full flex items-center space-x-3 p-4 text-left text-gray-700 rounded-xl hover:bg-purple-50 hover:border-purple-200 transition-all duration-200 border border-gray-200 group"
                >
                  <Calendar className="w-5 h-5 text-purple-600 group-hover:text-purple-700" />
                  <div>
                    <p className="font-semibold">Calendrier</p>
                    <p className="text-sm text-gray-500">
                      Voir les échéances et délais
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* Indicateurs de performance */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center space-x-2">
                <BarChart3 className="w-5 h-5 text-green-600" />
                <span>Mes Indicateurs</span>
              </h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">
                    Délai moyen de traitement
                  </span>
                  <span className="text-sm font-semibold text-gray-900">
                    {stats.delaiMoyenTraitement} jours
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">
                    Rapports produits ce mois
                  </span>
                  <span className="text-sm font-semibold text-gray-900">
                    {stats.rapportsProduits}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">
                    Dossiers traités ce mois
                  </span>
                  <span className="text-sm font-semibold text-gray-900">
                    {stats.dossiersTraitesMois}
                  </span>
                </div>
              </div>
            </div>

            {/* Dossiers urgents */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center space-x-2">
                <AlertTriangle className="w-5 h-5 text-red-600" />
                <span>Dossiers Urgents</span>
              </h3>
              <div className="space-y-3">
                {dossiers
                  .filter(
                    (d) =>
                      d.priorite === PrioriteDossier.URGENT || d.estEnRetard
                  )
                  .slice(0, 3)
                  .map((dossier) => (
                    <div
                      key={dossier.id}
                      className="p-3 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors cursor-pointer"
                      onClick={() =>
                        router.push(
                          `/dashboard/charge-etudes/mes-dossiers/${dossier.id}`
                        )
                      }
                    >
                      <div className="flex items-center space-x-2 mb-1">
                        <AlertTriangle className="w-4 h-4 text-red-600" />
                        <span className="text-sm font-semibold text-red-800">
                          {dossier.numero}
                        </span>
                      </div>
                      <p className="text-sm text-red-700 line-clamp-2 mb-1">
                        {dossier.objet}
                      </p>
                      {getJoursRestants(dossier) !== null && (
                        <p className="text-xs text-red-600 font-medium">
                          {getJoursRestants(dossier)! < 0
                            ? `En retard de ${Math.abs(
                                getJoursRestants(dossier)!
                              )} jour(s)`
                            : `${getJoursRestants(dossier)} jour(s) restant(s)`}
                        </p>
                      )}
                    </div>
                  ))}

                {dossiers.filter(
                  (d) => d.priorite === PrioriteDossier.URGENT || d.estEnRetard
                ).length === 0 && (
                  <div className="text-center py-4">
                    <CheckCircle className="w-8 h-8 text-green-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-500 font-medium">
                      Aucun dossier urgent
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      Tout est sous contrôle
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
