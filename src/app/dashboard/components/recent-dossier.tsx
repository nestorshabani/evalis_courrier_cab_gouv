// src/app/dashboard/components/recent-dossiers.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import {
  FileText,
  Clock,
  AlertTriangle,
  CheckCircle,
  User,
  Building,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { cn, formatDateTime, formatPriority } from "@/lib/utils";
import { Dossier } from "@/types/dossier";
import { useApi } from "@/hooks/useApi";

interface DossiersResponse {
  success?: boolean;
  data?: {
    dossiers: Dossier[];
    total?: number;
  };
  dossiers?: Dossier[];
  error?: string;
}

interface RecentDossiersProps {
  limit?: number;
  showAllButton?: boolean;
  userRole?: string;
}

export default function RecentDossiers({
  limit = 10,
  showAllButton = true,
  userRole,
}: RecentDossiersProps) {
  const router = useRouter();
  const [data, setData] = useState<Dossier[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { get } = useApi();

  const loadRecentDossiers = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      // ✅ CORRECTION : Typage correct de la réponse
      const result = (await get(
        `/api/dossiers?limit=${limit}`
      )) as DossiersResponse;

      if (!result) {
        throw new Error("Aucune réponse du serveur");
      }

      if (result.success === false) {
        throw new Error(
          result.error || "Erreur lors du chargement des dossiers"
        );
      }

      let dossiersData: Dossier[] = [];

      // ✅ CORRECTION : Gestion de toutes les structures possibles
      if (result.data?.dossiers) {
        dossiersData = result.data.dossiers;
      } else if (result.dossiers) {
        dossiersData = result.dossiers;
      } else if (Array.isArray(result)) {
        dossiersData = result as Dossier[];
      } else if (result.data && Array.isArray(result.data)) {
        dossiersData = result.data;
      }

      setData(dossiersData);
    } catch (err) {
      console.error("Erreur chargement dossiers récents:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Impossible de charger les dossiers"
      );
    } finally {
      setIsLoading(false);
    }
  }, [limit, get]);

  useEffect(() => {
    if (userRole !== "AGENT_RECEPTION") {
      loadRecentDossiers();
    } else {
      setIsLoading(false);
    }
  }, [loadRecentDossiers, userRole]);

  if (userRole === "AGENT_RECEPTION") {
    return null;
  }

  const getPriorityIcon = (priorite: string) => {
    switch (priorite) {
      case "URGENT":
        return <AlertTriangle className="w-4 h-4 text-red-500" />;
      case "ELEVEE":
        return <Clock className="w-4 h-4 text-orange-500" />;
      case "NORMAL":
        return <FileText className="w-4 h-4 text-blue-500" />;
      case "BASSE":
        return <FileText className="w-4 h-4 text-gray-500" />;
      default:
        return <FileText className="w-4 h-4 text-blue-500" />;
    }
  };

  const getStatusConfig = (statut: string) => {
    const config = {
      ENREGISTRE: {
        color: "bg-gray-100 text-gray-800 border border-gray-200",
        label: "Enregistré",
        icon: FileText,
      },
      ATTENTE_ATTRIBUTION: {
        color: "bg-yellow-100 text-yellow-800 border border-yellow-200",
        label: "Attente attribution",
        icon: Clock,
      },
      ATTRIBUE: {
        color: "bg-blue-100 text-blue-800 border border-blue-200",
        label: "Assigné",
        icon: User,
      },
      EN_TRAITEMENT: {
        color: "bg-purple-100 text-purple-800 border border-purple-200",
        label: "En traitement",
        icon: Clock,
      },
      EN_VALIDATION: {
        color: "bg-orange-100 text-orange-800 border border-orange-200",
        label: "En validation",
        icon: AlertTriangle,
      },
      VALIDE: {
        color: "bg-green-100 text-green-800 border border-green-200",
        label: "Validé",
        icon: CheckCircle,
      },
      CLOTURE: {
        color: "bg-green-50 text-green-700 border border-green-200",
        label: "Clôturé",
        icon: CheckCircle,
      },
      REJETE: {
        color: "bg-red-100 text-red-800 border border-red-200",
        label: "Rejeté",
        icon: AlertTriangle,
      },
      ARCHIVE: {
        color: "bg-gray-100 text-gray-800 border border-gray-200",
        label: "Archivé",
        icon: FileText,
      },
    } as const;
    return config[statut as keyof typeof config] || config.ENREGISTRE;
  };

  const getTypeExpediteurIcon = (type: string) => {
    switch (type) {
      case "CITOYEN":
        return <User className="w-4 h-4 text-blue-500" />;
      case "ENTREPRISE":
        return <Building className="w-4 h-4 text-green-500" />;
      case "ONG":
        return <FileText className="w-4 h-4 text-purple-500" />;
      case "COMMERCANT":
        return <Building className="w-4 h-4 text-orange-500" />;
      case "ADMINISTRATION":
        return <Building className="w-4 h-4 text-red-500" />;
      case "AUTRE":
        return <FileText className="w-4 h-4 text-gray-500" />;
      default:
        return <FileText className="w-4 h-4 text-blue-500" />;
    }
  };

  const handleRowClick = (dossierId: string) => {
    router.push(`/dashboard/dossiers/${dossierId}`);
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
                <FileText className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  Dossiers Récents
                </h3>
                <p className="text-sm text-gray-500">Chargement...</p>
              </div>
            </div>
          </div>
        </div>
        <div className="p-6">
          <div className="animate-pulse space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex space-x-4">
                <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                <div className="h-4 bg-gray-200 rounded w-1/6"></div>
                <div className="h-4 bg-gray-200 rounded w-1/12"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-6 text-center">
          <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <p className="text-red-600 font-medium">{error}</p>
          <button
            onClick={loadRecentDossiers}
            className="mt-3 text-sm text-blue-600 hover:text-blue-700 font-medium"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      {/* En-tête du tableau */}
      <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
              <FileText className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                Dossiers Récents
              </h3>
              <p className="text-sm text-gray-500">
                {data.length} dossier(s) récemment traités
              </p>
            </div>
          </div>
          {showAllButton && (
            <button
              onClick={() => router.push("/dashboard/dossiers")}
              className="text-sm text-blue-600 hover:text-blue-700 font-medium px-4 py-2 bg-white border border-gray-300 rounded-xl hover:border-gray-400 transition-colors"
            >
              Voir tous les dossiers
            </button>
          )}
        </div>
      </div>

      {/* ✅ CORRECTION : Tableau responsive avec défilement horizontal */}
      <div className="overflow-x-auto">
        <div className="min-w-[1200px]">
          {" "}
          {/* Largeur minimale pour éviter le découpage */}
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200 bg-white">
                <th className="text-left py-4 px-6 text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">
                  Dossier
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap min-w-[200px]">
                  Objet & Coordination
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap min-w-[150px]">
                  Expéditeur
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">
                  Priorité
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">
                  Statut
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap min-w-[120px]">
                  Assigné à
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">
                  Date dépôt
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {data.map((dossier) => {
                const statusConfig = getStatusConfig(dossier.statut);
                const priorityConfig = formatPriority(dossier.priorite);
                const StatusIcon = statusConfig.icon;

                return (
                  <tr
                    key={dossier.id}
                    onClick={() => handleRowClick(dossier.id)}
                    className="hover:bg-blue-50 transition-colors cursor-pointer group border-b border-gray-100"
                  >
                    {/* Numéro du dossier */}
                    <td className="py-4 px-6 whitespace-nowrap">
                      <div className="flex items-center space-x-3">
                        {getPriorityIcon(dossier.priorite)}
                        <div>
                          <p className="text-sm font-semibold text-gray-900 group-hover:text-blue-600 transition-colors font-mono">
                            {dossier.numero}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Objet et Coordination */}
                    <td className="py-4 px-6 min-w-[200px]">
                      <div className="max-w-xs">
                        <p className="text-sm text-gray-900 font-medium line-clamp-2 mb-1">
                          {dossier.objet}
                        </p>
                        <div className="flex items-center space-x-1 text-xs text-gray-500">
                          <Building className="w-3 h-3" />
                          <span className="truncate">
                            {dossier.coordination?.nom || "Non assigné"}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Expéditeur */}
                    <td className="py-4 px-6 min-w-[150px]">
                      <div className="flex items-center space-x-2">
                        {getTypeExpediteurIcon(dossier.typeExpediteur)}
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-gray-900 font-medium truncate">
                            {dossier.nomExpediteur}
                          </p>
                          <p className="text-xs text-gray-500 capitalize truncate">
                            {dossier.typeExpediteur.toLowerCase()}
                          </p>
                          {dossier.contactExpediteur && (
                            <p className="text-xs text-gray-400 truncate">
                              {dossier.contactExpediteur}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Priorité */}
                    <td className="py-4 px-6 whitespace-nowrap">
                      <div className="flex items-center space-x-2">
                        {getPriorityIcon(dossier.priorite)}
                        <span
                          className={cn(
                            "inline-flex px-3 py-1 rounded-full text-xs font-semibold",
                            priorityConfig.color
                          )}
                        >
                          {priorityConfig.label}
                        </span>
                      </div>
                    </td>

                    {/* Statut */}
                    <td className="py-4 px-6 whitespace-nowrap">
                      <div className="flex items-center space-x-2">
                        <StatusIcon className="w-4 h-4" />
                        <span
                          className={cn(
                            "inline-flex px-3 py-1 rounded-full text-xs font-semibold border",
                            statusConfig.color
                          )}
                        >
                          {statusConfig.label}
                        </span>
                      </div>
                    </td>

                    {/* Assigné à */}
                    <td className="py-4 px-6 min-w-[120px]">
                      {dossier.assigneA ? (
                        <div className="flex items-center space-x-2">
                          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                            <span className="text-xs font-semibold text-white">
                              {dossier.assigneA.prenom?.charAt(0) || ""}
                              {dossier.assigneA.nom.charAt(0)}
                            </span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {`${dossier.assigneA.prenom || ""} ${
                                dossier.assigneA.nom
                              }`.trim()}
                            </p>
                            <p className="text-xs text-gray-500 truncate">
                              {dossier.coordination?.nom || "Non assigné"}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="text-sm text-gray-500 italic">
                          Non assigné
                        </div>
                      )}
                    </td>

                    {/* Date dépôt */}
                    <td className="py-4 px-6 whitespace-nowrap">
                      <p className="text-sm text-gray-600 font-medium">
                        {formatDateTime(dossier.dateDepot)}
                      </p>
                      <p className="text-xs text-gray-400">
                        {formatDateTime(dossier.dateEnregistrement)}
                      </p>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pied de tableau si vide */}
      {data.length === 0 && (
        <div className="text-center py-12">
          <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 font-medium text-lg">
            Aucun dossier récent
          </p>
          <p className="text-sm text-gray-400 mt-1">
            Les nouveaux dossiers apparaîtront ici après enregistrement
          </p>
        </div>
      )}
    </div>
  );
}
