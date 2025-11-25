// src/app/dashboard/ministre-finances/dossiers-valides/page.tsx

"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Loader2,
  FileText,
  Clock,
  User,
  CheckCircle,
  Building,
  BarChart3,
} from "lucide-react";
import { toast } from "sonner";

import { Dossier } from "@/types/dossier";
import { useApi } from "@/hooks/useApi";
import { useAuth } from "@/hooks/useAuth";
import { StatutDossier } from "@prisma/client";

interface DossiersResponse {
  success: boolean;
  data?: {
    dossiers: Dossier[];
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
  error?: string;
}

interface StatsCoordination {
  totalDossiersValides: number;
  dossiersValidesMois: number;
  tauxValidation: number;
  delaiMoyenValidation: number;
  budgetUtilise: number;
}

export default function MinistreDossiersValidesPage() {
  const router = useRouter();
  const { apiCall } = useApi();
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();

  const [dossiers, setDossiers] = useState<Dossier[]>([]);
  const [stats, setStats] = useState<StatsCoordination | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  const loadDossiersValides = useCallback(async () => {
    if (authLoading || !isAuthenticated || !user?.coordinationId) return;

    try {
      setIsLoading(true);

      const params = new URLSearchParams();
      params.append("statut", StatutDossier.VALIDE);
      params.append("coordinationId", user.coordinationId);
      if (searchTerm) params.append("search", searchTerm);

      const queryString = params.toString();
      const url = queryString
        ? `/api/dossiers?${queryString}`
        : `/api/dossiers?statut=${StatutDossier.VALIDE}&coordinationId=${user.coordinationId}`;

      const response = (await apiCall(url)) as DossiersResponse;

      if (
        response.success &&
        response.data &&
        Array.isArray(response.data.dossiers)
      ) {
        setDossiers(response.data.dossiers);
      } else {
        throw new Error(
          response.error || "Erreur lors du chargement des dossiers"
        );
      }
    } catch (error) {
      console.error("Erreur chargement dossiers validés:", error);
      toast.error("Erreur lors du chargement des dossiers");
      setDossiers([]);
    } finally {
      setIsLoading(false);
    }
  }, [authLoading, isAuthenticated, user?.coordinationId, searchTerm, apiCall]);

  const loadStatsCoordination = useCallback(async () => {
    if (!user?.coordinationId) return;

    try {
      const response = await apiCall(
        `/api/statistiques/coordination?coordinationId=${user.coordinationId}`
      );

      if (response.success && response.data) {
        setStats(response.data as StatsCoordination);
      }
    } catch (error) {
      console.error("Erreur chargement stats coordination:", error);
      // Ne pas afficher d'erreur toast pour les stats (non bloquant)
    }
  }, [user?.coordinationId, apiCall]);

  useEffect(() => {
    if (!isAuthenticated) return;

    const timeoutId = setTimeout(() => {
      loadDossiersValides();
      loadStatsCoordination();
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [isAuthenticated, loadDossiersValides, loadStatsCoordination]);

  const getTypeExpediteurIcon = (type: string) => {
    switch (type) {
      case "CITOYEN":
        return <User className="w-4 h-4 text-green-500" />;
      case "ENTREPRISE":
        return <Building className="w-4 h-4 text-green-500" />;
      case "ONG":
        return <FileText className="w-4 h-4 text-green-500" />;
      case "COMMERCANT":
        return <Building className="w-4 h-4 text-green-500" />;
      case "ADMINISTRATION":
        return <Building className="w-4 h-4 text-green-500" />;
      case "AUTRE":
        return <FileText className="w-4 h-4 text-green-500" />;
      default:
        return <FileText className="w-4 h-4 text-green-500" />;
    }
  };

  const getTypeExpediteurLabel = (type: string) => {
    const labels: Record<string, string> = {
      CITOYEN: "Citoyen",
      ENTREPRISE: "Entreprise",
      ONG: "ONG",
      COMMERCANT: "Commerçant",
      ADMINISTRATION: "Administration",
      AUTRE: "Autre",
    };
    return labels[type] || type.toLowerCase();
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Vérification de l'authentification...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* En-tête avec titre et stats */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Dossiers Validés - Coordination Finances
          </h1>
          <p className="text-gray-600 mt-1">
            Dossiers validés de la coordination des finances, prêts pour la
            suite du processus
          </p>
        </div>
      </div>

      {/* Statistiques de la coordination */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Total Validés
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {stats.totalDossiersValides}
                </p>
                <p className="text-xs text-gray-500 mt-1">Dossiers validés</p>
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
                  Validés ce mois
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {stats.dossiersValidesMois}
                </p>
                <p className="text-xs text-gray-500 mt-1">Ce mois</p>
              </div>
              <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                <BarChart3 className="w-6 h-6" />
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
                  {stats.tauxValidation}%
                </p>
                <p className="text-xs text-gray-500 mt-1">Taux moyen</p>
              </div>
              <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
                <FileText className="w-6 h-6" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Délai Moyen</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {stats.delaiMoyenValidation}j
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Jours de traitement
                </p>
              </div>
              <div className="p-3 bg-orange-50 text-orange-600 rounded-xl">
                <Clock className="w-6 h-6" />
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        {/* Barre de recherche */}
        <div className="mb-6">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <input
              type="text"
              placeholder="Rechercher un dossier validé..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Liste des dossiers */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-gray-600">
              {isLoading ? (
                <span className="flex items-center">
                  <Loader2 className="w-3 h-3 animate-spin mr-2" />
                  Chargement...
                </span>
              ) : (
                `${dossiers.length} dossier(s) validé(s) dans la coordination finances`
              )}
            </p>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <Loader2 className="w-8 h-8 animate-spin text-green-600 mx-auto mb-4" />
                <p className="text-gray-600">
                  Chargement des dossiers validés...
                </p>
              </div>
            </div>
          ) : dossiers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <CheckCircle className="w-16 h-16 text-green-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {searchTerm ? "Aucun résultat" : "Aucun dossier validé"}
              </h3>
              <p className="text-gray-600 max-w-md">
                {searchTerm
                  ? "Aucun dossier validé ne correspond à votre recherche dans la coordination finances."
                  : "Aucun dossier n'a été validé dans la coordination finances pour le moment."}
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {dossiers.map((dossier) => (
                <div
                  key={dossier.id}
                  className="border border-green-200 rounded-xl p-4 hover:shadow-md transition-shadow bg-green-50"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <span className="text-sm font-mono text-green-600 bg-green-100 px-2 py-1 rounded">
                          {dossier.numero}
                        </span>
                        <div className="flex items-center space-x-1 text-sm text-green-600">
                          <CheckCircle className="w-4 h-4" />
                          <span className="font-medium">Validé</span>
                        </div>
                        <div className="flex items-center space-x-1 text-sm text-gray-600">
                          {getTypeExpediteurIcon(dossier.typeExpediteur)}
                          <span>
                            {getTypeExpediteurLabel(dossier.typeExpediteur)}
                          </span>
                        </div>
                        {dossier.recommandation && (
                          <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-700 rounded-full">
                            {dossier.recommandation.replace("_", " ")}
                          </span>
                        )}
                      </div>

                      <h3 className="text-lg font-semibold text-gray-900 mb-2">
                        {dossier.objet}
                      </h3>

                      <div className="flex items-center space-x-4 text-sm text-gray-600 mb-2">
                        <div className="flex items-center space-x-1">
                          <Building className="w-4 h-4" />
                          <span className="font-medium">
                            {dossier.coordination?.nom}
                          </span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <User className="w-4 h-4" />
                          <span>{dossier.nomExpediteur}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Clock className="w-4 h-4" />
                          <span>
                            Validé le{" "}
                            {dossier.dateValidation
                              ? new Date(
                                  dossier.dateValidation
                                ).toLocaleDateString("fr-FR")
                              : "Date inconnue"}
                          </span>
                        </div>
                      </div>

                      {dossier.description && (
                        <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                          {dossier.description}
                        </p>
                      )}

                      <div className="flex items-center space-x-4 text-xs text-gray-500">
                        {dossier.assigneA && (
                          <div className="flex items-center space-x-1">
                            <User className="w-3 h-3" />
                            <span>
                              Traité par: {dossier.assigneA.prenom}{" "}
                              {dossier.assigneA.nom}
                            </span>
                          </div>
                        )}
                        {dossier.decisionFinale && (
                          <div className="flex items-center space-x-1">
                            <FileText className="w-3 h-3" />
                            <span className="max-w-xs truncate">
                              Décision: {dossier.decisionFinale}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 ml-4">
                      <button
                        onClick={() =>
                          router.push(`/dashboard/dossiers/${dossier.id}`)
                        }
                        className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors shadow-sm"
                      >
                        Consulter
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
