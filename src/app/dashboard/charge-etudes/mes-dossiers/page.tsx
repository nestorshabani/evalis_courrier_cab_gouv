// src/app/dashboard/charge-etudes/mes-dossiers/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  FileText,
  Search,
  Filter,
  Eye,
  Play,
  CheckCircle,
  Clock,
  AlertTriangle,
  Building,
  Calendar,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { StatutDossier, PrioriteDossier } from "@prisma/client";
import { useApi } from "@/hooks/useApi";

interface Dossier {
  id: string;
  numero: string;
  objet: string;
  statut: StatutDossier;
  priorite: PrioriteDossier;
  dateEnregistrement: string;
  datePriseEnCharge?: string;
  delaiTraitementMax: number;
  coordination: { id: string; nom: string; couleur?: string };
  estEnRetard: boolean;
  joursRestants?: number;
}

export default function MesDossiersPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { apiCall } = useApi();

  const [dossiers, setDossiers] = useState<Dossier[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState(
    searchParams.get("search") || ""
  );
  const [filterStatut, setFilterStatut] = useState<StatutDossier | "TOUS">(
    (searchParams.get("statut") as StatutDossier) || "TOUS"
  );
  const [filterPriorite, setFilterPriorite] = useState<
    PrioriteDossier | "TOUS"
  >("TOUS");

  const loadDossiers = useCallback(async () => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams();
      if (searchTerm) params.append("search", searchTerm);
      if (filterStatut !== "TOUS") params.append("statut", filterStatut);
      if (filterPriorite !== "TOUS") params.append("priorite", filterPriorite);

      const response = (await apiCall(
        `/api/dossiers/mes-dossiers?${params}`
      )) as {
        success: boolean;
        data: { dossiers: Dossier[] };
        error?: string;
      };

      if (response.success) {
        setDossiers(response.data.dossiers || []);
      } else {
        throw new Error(response.error);
      }
    } catch (error) {
      console.error("Erreur:", error);
      toast.error("Erreur lors du chargement des dossiers");
      setDossiers([]);
    } finally {
      setIsLoading(false);
    }
  }, [searchTerm, filterStatut, filterPriorite, apiCall]);

  useEffect(() => {
    loadDossiers();
  }, [loadDossiers]);

  const prendreEnCharge = async (dossierId: string) => {
    try {
      const response = await apiCall(
        `/api/dossiers/${dossierId}/prendre-en-charge`,
        {
          method: "POST",
        }
      );

      if (response.success) {
        toast.success("Dossier pris en charge");
        loadDossiers();
      } else {
        throw new Error(response.error);
      }
    } catch (_error) {
      toast.error("Erreur lors de la prise en charge");
    }
  };

  const getStatutConfig = (statut: StatutDossier) => {
    switch (statut) {
      case StatutDossier.ATTENTE_ATTRIBUTION:
        return {
          color: "bg-yellow-100 text-yellow-800",
          icon: Clock,
          label: "En attente",
        };
      case StatutDossier.ATTRIBUE:
        return {
          color: "bg-blue-100 text-blue-800",
          icon: Clock,
          label: "Assigné",
        };
      case StatutDossier.EN_TRAITEMENT:
        return {
          color: "bg-orange-100 text-orange-800",
          icon: Play,
          label: "En traitement",
        };
      case StatutDossier.EN_VALIDATION:
        return {
          color: "bg-purple-100 text-purple-800",
          icon: Clock,
          label: "En validation",
        };
      case StatutDossier.VALIDE:
        return {
          color: "bg-green-100 text-green-800",
          icon: CheckCircle,
          label: "Validé",
        };
      case StatutDossier.CLOTURE:
        return {
          color: "bg-emerald-100 text-emerald-800",
          icon: CheckCircle,
          label: "Clôturé",
        };
      default:
        return {
          color: "bg-gray-100 text-gray-800",
          icon: FileText,
          label: statut,
        };
    }
  };

  const getPrioriteConfig = (priorite: PrioriteDossier) => {
    switch (priorite) {
      case PrioriteDossier.URGENT:
        return {
          color: "bg-red-100 text-red-800 border-red-200",
          label: "Urgent",
        };
      case PrioriteDossier.ELEVEE:
        return {
          color: "bg-orange-100 text-orange-800 border-orange-200",
          label: "Élevée",
        };
      case PrioriteDossier.NORMAL:
        return {
          color: "bg-blue-100 text-blue-800 border-blue-200",
          label: "Normal",
        };
      case PrioriteDossier.BASSE:
        return {
          color: "bg-gray-100 text-gray-800 border-gray-200",
          label: "Basse",
        };
      default:
        return {
          color: "bg-gray-100 text-gray-800 border-gray-200",
          label: priorite,
        };
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mes Dossiers</h1>
          <p className="text-gray-600 mt-1">
            Dossiers qui vous sont assignés pour traitement
          </p>
        </div>
      </div>

      {/* Filtres */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="text"
                placeholder="Rechercher un dossier..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2">
              <Filter className="w-4 h-4 text-gray-400" />
              <select
                value={filterStatut}
                onChange={(e) =>
                  setFilterStatut(e.target.value as StatutDossier | "TOUS")
                }
                className="px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="TOUS">Tous les statuts</option>
                {Object.values(StatutDossier).map((statut) => (
                  <option key={statut} value={statut}>
                    {statut}
                  </option>
                ))}
              </select>
            </div>

            <select
              value={filterPriorite}
              onChange={(e) =>
                setFilterPriorite(e.target.value as PrioriteDossier | "TOUS")
              }
              className="px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="TOUS">Toutes priorités</option>
              {Object.values(PrioriteDossier).map((priorite) => (
                <option key={priorite} value={priorite}>
                  {priorite}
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
              {dossiers.length} dossier(s) trouvé(s)
              {isLoading && (
                <Loader2 className="w-4 h-4 animate-spin inline ml-2" />
              )}
            </h3>
          </div>
        </div>

        <div className="divide-y divide-gray-200">
          {dossiers.length === 0 ? (
            <div className="p-8 text-center">
              <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 font-medium">
                {searchTerm ||
                filterStatut !== "TOUS" ||
                filterPriorite !== "TOUS"
                  ? "Aucun dossier ne correspond à vos critères"
                  : "Aucun dossier ne vous est actuellement assigné"}
              </p>
            </div>
          ) : (
            dossiers.map((dossier) => {
              const statutConfig = getStatutConfig(dossier.statut);
              const prioriteConfig = getPrioriteConfig(dossier.priorite);
              const StatutIcon = statutConfig.icon;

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
                          className={`px-2 py-1 text-xs font-medium rounded-full border ${prioriteConfig.color}`}
                        >
                          {prioriteConfig.label}
                        </span>
                        <span
                          className={`flex items-center space-x-1 px-2 py-1 text-xs font-medium rounded-full ${statutConfig.color}`}
                        >
                          <StatutIcon className="w-3 h-3" />
                          <span>{statutConfig.label}</span>
                        </span>
                        {dossier.estEnRetard && (
                          <span className="flex items-center space-x-1 px-2 py-1 text-xs font-medium rounded-full bg-red-100 text-red-800">
                            <AlertTriangle className="w-3 h-3" />
                            <span>En retard</span>
                          </span>
                        )}
                      </div>

                      <h4 className="text-lg font-semibold text-gray-900 mb-2">
                        {dossier.objet}
                      </h4>

                      <div className="flex items-center space-x-4 text-sm text-gray-600">
                        <div className="flex items-center space-x-1">
                          <Building className="w-4 h-4" />
                          <span>{dossier.coordination.nom}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Calendar className="w-4 h-4" />
                          <span>
                            {new Date(
                              dossier.dateEnregistrement
                            ).toLocaleDateString("fr-FR")}
                          </span>
                        </div>
                        {dossier.joursRestants !== undefined && (
                          <div
                            className={`flex items-center space-x-1 ${
                              dossier.joursRestants < 0
                                ? "text-red-600"
                                : dossier.joursRestants <= 2
                                ? "text-orange-600"
                                : "text-green-600"
                            }`}
                          >
                            <Clock className="w-4 h-4" />
                            <span className="font-medium">
                              {dossier.joursRestants < 0
                                ? `Retard de ${Math.abs(
                                    dossier.joursRestants
                                  )}j`
                                : `${dossier.joursRestants}j restant(s)`}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 ml-4">
                      <button
                        onClick={() =>
                          router.push(
                            `/dashboard/charge-etudes/mes-dossiers/${dossier.id}`
                          )
                        }
                        className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Voir le dossier"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      {dossier.statut === StatutDossier.ATTRIBUE && (
                        <button
                          onClick={() => prendreEnCharge(dossier.id)}
                          className="flex items-center space-x-1 px-3 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
                        >
                          <Play className="w-4 h-4" />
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
                          className="flex items-center space-x-1 px-3 py-2 bg-orange-600 text-white text-sm font-medium rounded-lg hover:bg-orange-700 transition-colors"
                        >
                          <Play className="w-4 h-4" />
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
