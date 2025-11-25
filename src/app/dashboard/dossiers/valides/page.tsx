//src/app/dashboard/dossiers/valides/page.tsx

"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Loader,
  FileText,
  Clock,
  User,
  CheckCircle,
} from "lucide-react";
import { toast } from "sonner";

import { Dossier } from "@/types/dossier";
import { useApi } from "@/hooks/useApi";
import { useRequireAuth } from "@/hooks/useRequireAuth";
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

export default function DossiersValidesPage() {
  const router = useRouter();
  const { apiCall } = useApi();
  const { isLoading: authLoading, isAuthenticated } = useRequireAuth();

  const [dossiers, setDossiers] = useState<Dossier[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  const loadDossiersValides = useCallback(async () => {
    if (authLoading || !isAuthenticated) return;

    try {
      setIsLoading(true);

      const params = new URLSearchParams();
      params.append("statut", StatutDossier.VALIDE);
      if (searchTerm) params.append("search", searchTerm);

      const queryString = params.toString();
      const url = queryString
        ? `/api/dossiers?${queryString}`
        : "/api/dossiers";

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
  }, [authLoading, isAuthenticated, searchTerm, apiCall]);

  useEffect(() => {
    if (!isAuthenticated) return;

    const timeoutId = setTimeout(() => {
      loadDossiersValides();
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [isAuthenticated, loadDossiersValides]);

  const getTypeExpediteurIcon = (type: string) => {
    switch (type) {
      case "CITOYEN":
        return <User className="w-4 h-4 text-green-500" />;
      case "ENTREPRISE":
        return <FileText className="w-4 h-4 text-green-500" />;
      case "ONG":
        return <FileText className="w-4 h-4 text-green-500" />;
      case "COMMERCANT":
        return <FileText className="w-4 h-4 text-green-500" />;
      case "ADMINISTRATION":
        return <FileText className="w-4 h-4 text-green-500" />;
      case "AUTRE":
        return <FileText className="w-4 h-4 text-green-500" />;
      default:
        return <FileText className="w-4 h-4 text-green-500" />;
    }
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dossiers Validés</h1>
          <p className="text-gray-600 mt-1">
            Dossiers ayant été validés et prêts pour la suite du processus
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        {/* Barre de recherche */}
        <div className="mb-6">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <input
              type="text"
              placeholder="Rechercher un dossier..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Liste des dossiers */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-gray-600">
              {isLoading ? (
                <span className="flex items-center">
                  <Loader className="w-3 h-3 animate-spin mr-2" />
                  Chargement...
                </span>
              ) : (
                `${dossiers.length} dossier(s) validés`
              )}
            </p>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <Loader className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
                <p className="text-gray-600">Chargement des dossiers...</p>
              </div>
            </div>
          ) : dossiers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <CheckCircle className="w-12 h-12 text-green-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Aucun dossier validé
              </h3>
              <p className="text-gray-600 max-w-md">
                {searchTerm
                  ? "Aucun dossier validé ne correspond à votre recherche."
                  : "Aucun dossier n'a été validé pour le moment."}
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
                          <span>{dossier.typeExpediteur.toLowerCase()}</span>
                        </div>
                      </div>

                      <h3 className="text-lg font-semibold text-gray-900 mb-2">
                        {dossier.objet}
                      </h3>

                      <div className="flex items-center space-x-4 text-sm text-gray-600">
                        <div className="flex items-center space-x-1">
                          <FileText className="w-4 h-4" />
                          <span>
                            {dossier.coordination?.nom || "Non assigné"}
                          </span>{" "}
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
                        <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                          {dossier.description}
                        </p>
                      )}

                      {dossier.assigneA && (
                        <div className="flex items-center space-x-2 mt-3 text-sm text-gray-600">
                          <User className="w-4 h-4" />
                          <span>
                            Traité par: {dossier.assigneA.prenom}{" "}
                            {dossier.assigneA.nom}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center space-x-2 ml-4">
                      <button
                        onClick={() =>
                          router.push(`/dashboard/dossiers/${dossier.id}`)
                        }
                        className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors"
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
