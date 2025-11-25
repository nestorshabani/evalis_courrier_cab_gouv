//src/app/dashboard/conseiller/mes-dossiers/page.tsx

"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  FileText,
  Clock,
  AlertTriangle,
  CheckCircle,
  Search,
  Eye,
  Edit,
  Filter,
  Calendar,
  Building,
  Users,
  Loader,
} from "lucide-react";
import { toast } from "sonner";
import { StatutDossier, PrioriteDossier, TypeExpediteur } from "@prisma/client";
import { useApi } from "@/hooks/useApi";
import { Dossier } from "@/types/dossier";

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

function formatTypeExpediteur(type: TypeExpediteur): string {
  const typeMap: Record<TypeExpediteur, string> = {
    [TypeExpediteur.CITOYEN]: "Citoyen",
    [TypeExpediteur.ENTREPRISE]: "Entreprise",
    [TypeExpediteur.ONG]: "ONG",
    [TypeExpediteur.COMMERCANT]: "Commerçant",
    [TypeExpediteur.ADMINISTRATION]: "Administration",
    [TypeExpediteur.AUTRE]: "Autre",
  };
  return typeMap[type];
}

export default function MesDossiersPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { apiCall } = useApi();

  const [dossiers, setDossiers] = useState<Dossier[]>([]);
  const [searchTerm, setSearchTerm] = useState(
    searchParams.get("search") || ""
  );
  const [filterStatut, setFilterStatut] = useState<StatutDossier | "TOUS">(
    (searchParams.get("statut") as StatutDossier) || "TOUS"
  );
  const [filterPriorite, setFilterPriorite] = useState<
    PrioriteDossier | "TOUS"
  >((searchParams.get("priorite") as PrioriteDossier) || "TOUS");
  const [isLoading, setIsLoading] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    enRetard: 0,
    enTraitement: 0,
    enValidation: 0,
  });

  const getStatutColor = (statut: StatutDossier) => {
    switch (statut) {
      case StatutDossier.ATTENTE_ATTRIBUTION:
        return "bg-gray-100 text-gray-800";
      case StatutDossier.ATTRIBUE:
        return "bg-yellow-100 text-yellow-800";
      case StatutDossier.EN_TRAITEMENT:
        return "bg-blue-100 text-blue-800";
      case StatutDossier.EN_VALIDATION:
        return "bg-orange-100 text-orange-800";
      case StatutDossier.VALIDE:
        return "bg-green-100 text-green-800";
      case StatutDossier.CLOTURE:
        return "bg-emerald-100 text-emerald-800";
      case StatutDossier.REJETE:
        return "bg-red-100 text-red-800";
      case StatutDossier.ARCHIVE:
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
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
        return "bg-gray-100 text-gray-800";
    }
  };

  const getJoursRestants = (dossier: Dossier) => {
    if (!dossier.datePriseEnCharge || !dossier.delaiTraitementMax) return null;

    const datePriseEnCharge = new Date(dossier.datePriseEnCharge);
    const dateEcheance = new Date(datePriseEnCharge);
    dateEcheance.setDate(
      dateEcheance.getDate() + (dossier.delaiTraitementMax || 0)
    );

    const aujourdhui = new Date();
    const diffTime = dateEcheance.getTime() - aujourdhui.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    return diffDays;
  };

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

        // Calcul des statistiques
        const total = response.data.dossiers.length;
        const enRetard = response.data.dossiers.filter((d) => {
          const joursRestants = getJoursRestants(d);
          return joursRestants !== null && joursRestants < 0;
        }).length;
        const enTraitement = response.data.dossiers.filter(
          (d) => d.statut === StatutDossier.EN_TRAITEMENT
        ).length;
        const enValidation = response.data.dossiers.filter(
          (d) => d.statut === StatutDossier.EN_VALIDATION
        ).length;

        setStats({ total, enRetard, enTraitement, enValidation });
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
  }, [searchTerm, filterStatut, filterPriorite, apiCall]);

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
        await loadDossiers();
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

  useEffect(() => {
    loadDossiers();
  }, [loadDossiers]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadDossiers();
  };

  const clearFilters = () => {
    setSearchTerm("");
    setFilterStatut("TOUS");
    setFilterPriorite("TOUS");
  };

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mes Dossiers</h1>
          <p className="text-gray-600 mt-1">
            Gérez vos dossiers assignés et suivez leur avancement
          </p>
        </div>
      </div>

      {/* Statistiques rapides */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats.total}
              </p>
            </div>
            <div className="p-3 bg-blue-100 rounded-xl">
              <FileText className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">En traitement</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats.enTraitement}
              </p>
            </div>
            <div className="p-3 bg-orange-100 rounded-xl">
              <Clock className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">En validation</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats.enValidation}
              </p>
            </div>
            <div className="p-3 bg-purple-100 rounded-xl">
              <CheckCircle className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">En retard</p>
              <p className="text-2xl font-bold text-red-600 mt-1">
                {stats.enRetard}
              </p>
            </div>
            <div className="p-3 bg-red-100 rounded-xl">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Barre de recherche et filtres */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
        <form onSubmit={handleSearch} className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between space-y-4 lg:space-y-0 lg:space-x-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Recherche
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Rechercher par numéro, objet, expéditeur..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Statut
                </label>
                <select
                  value={filterStatut}
                  onChange={(e) =>
                    setFilterStatut(e.target.value as StatutDossier | "TOUS")
                  }
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="TOUS">Tous les statuts</option>
                  {Object.values(StatutDossier).map((statut) => (
                    <option key={statut} value={statut}>
                      {formatStatut(statut)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Priorité
                </label>
                <select
                  value={filterPriorite}
                  onChange={(e) =>
                    setFilterPriorite(
                      e.target.value as PrioriteDossier | "TOUS"
                    )
                  }
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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

            <div className="flex space-x-3">
              <button
                type="submit"
                disabled={isLoading}
                className="flex items-center space-x-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors"
              >
                <Search className="w-4 h-4" />
                <span>Rechercher</span>
              </button>

              <button
                type="button"
                onClick={clearFilters}
                className="flex items-center space-x-2 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors"
              >
                <Filter className="w-4 h-4" />
                <span>Réinitialiser</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Liste des dossiers */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="border-b border-gray-200 bg-gray-50 px-6 py-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">
              Dossiers ({dossiers.length})
              {isLoading && (
                <Loader className="w-4 h-4 animate-spin inline ml-2" />
              )}
            </h3>
          </div>
        </div>

        <div className="divide-y divide-gray-200">
          {dossiers.length === 0 ? (
            <div className="p-8 text-center">
              <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 font-medium">
                {isLoading ? "Chargement..." : "Aucun dossier trouvé"}
              </p>
              <p className="text-sm text-gray-400 mt-1">
                {searchTerm ||
                filterStatut !== "TOUS" ||
                filterPriorite !== "TOUS"
                  ? "Aucun dossier ne correspond à vos critères de recherche"
                  : "Aucun dossier ne vous est actuellement assigné"}
              </p>
            </div>
          ) : (
            dossiers.map((dossier) => {
              const joursRestants = getJoursRestants(dossier);
              const estEnRetard = joursRestants !== null && joursRestants < 0;

              return (
                <div
                  key={dossier.id}
                  className="p-6 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-3 mb-2">
                        <span className="text-sm font-mono text-blue-600 bg-blue-50 px-2 py-1 rounded">
                          {dossier.numero}
                        </span>
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full ${getPrioriteColor(
                            dossier.priorite
                          )}`}
                        >
                          {formatPriorite(dossier.priorite)}
                        </span>
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full ${getStatutColor(
                            dossier.statut
                          )}`}
                        >
                          {formatStatut(dossier.statut)}
                        </span>
                        {estEnRetard && (
                          <span className="px-2 py-1 text-xs font-medium rounded-full bg-red-100 text-red-800">
                            En retard
                          </span>
                        )}
                      </div>

                      <h4 className="text-lg font-semibold text-gray-900 mb-2">
                        {dossier.objet}
                      </h4>

                      <div className="flex items-center space-x-4 text-sm text-gray-600 mb-3">
                        <div className="flex items-center space-x-1">
                          <Building className="w-4 h-4" />
                          <span>
                            {dossier.coordination?.nom || "Non assigné"}
                          </span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Users className="w-4 h-4" />
                          <span>
                            {formatTypeExpediteur(dossier.typeExpediteur)}:{" "}
                            {dossier.nomExpediteur}
                          </span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Calendar className="w-4 h-4" />
                          <span>
                            {new Date(
                              dossier.dateEnregistrement
                            ).toLocaleDateString("fr-FR")}
                          </span>
                        </div>
                      </div>

                      {dossier.description && (
                        <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                          {dossier.description}
                        </p>
                      )}

                      {joursRestants !== null && (
                        <div
                          className={`flex items-center space-x-2 text-sm ${
                            estEnRetard
                              ? "text-red-600"
                              : joursRestants <= 2
                              ? "text-orange-600"
                              : "text-green-600"
                          }`}
                        >
                          <Clock className="w-4 h-4" />
                          <span className="font-medium">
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
                          router.push(`/dashboard/dossiers/${dossier.id}`)
                        }
                        className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                        title="Voir le dossier"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      {dossier.statut === StatutDossier.ATTRIBUE && (
                        <button
                          onClick={() => prendreEnChargeDossier(dossier.id)}
                          disabled={isLoading}
                          className="flex items-center space-x-1 px-3 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors"
                        >
                          <CheckCircle className="w-4 h-4" />
                          <span>Prendre en charge</span>
                        </button>
                      )}

                      {dossier.statut === StatutDossier.EN_TRAITEMENT && (
                        <button
                          onClick={() =>
                            router.push(
                              `/dashboard/dossiers/${dossier.id}/traiter`
                            )
                          }
                          className="flex items-center space-x-1 px-3 py-2 bg-orange-600 text-white text-sm font-medium rounded-lg hover:bg-orange-700 transition-colors"
                        >
                          <Edit className="w-4 h-4" />
                          <span>Continuer</span>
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
  );
}
