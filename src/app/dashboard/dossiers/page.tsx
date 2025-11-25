//src/app/dashboard/dossiers/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  Download,
  Grid,
  List,
  Settings,
  Loader,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";

import DossiersTable from "./components/dossiers-table";
import DossiersFilters from "./components/dossiers-filters";
import QuickActionsGrid from "../components/quick-actions-grid";
import { Dossier } from "@/types/dossier";
import { useApi } from "@/hooks/useApi";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { StatutDossier } from "@prisma/client";

interface DossierApiResponse {
  adresseExpediteur: string | undefined;
  estEnRetard: boolean;
  motsCles: string[];
  nombreRelances: number;
  estArchive: boolean;
  id: string;
  numero: string;
  objet: string;
  description?: string;
  typeExpediteur:
    | "CITOYEN"
    | "ENTREPRISE"
    | "ONG"
    | "COMMERCANT"
    | "AUTRE"
    | "ADMINISTRATION";
  nomExpediteur: string;
  contactExpediteur?: string;
  priorite: "URGENT" | "ELEVEE" | "NORMAL" | "BASSE";
  statut:
    | "ENREGISTRE"
    | "ATTENTE_ATTRIBUTION"
    | "ATTRIBUE"
    | "EN_TRAITEMENT"
    | "EN_VALIDATION"
    | "VALIDE"
    | "CLOTURE"
    | "REJETE"
    | "ARCHIVE";
  coordinationId: string;
  coordination: {
    id: string;
    nom: string;
    couleur?: string;
  };
  assigneA?: {
    id: string;
    nom: string;
    prenom?: string;
    email?: string;
  };
  traitePar?: {
    email: string | undefined;
    id: string;
    nom: string;
    prenom?: string;
  };
  dateDepot: string;
  dateEnregistrement: string;
  dateAttribution?: string;
  datePriseEnCharge?: string;
  dateSoumission?: string;
  dateValidation?: string;
  dateCloture?: string;
  dateCreation: string;
  dateMiseAJour: string;
}

interface ApiDossiersResponse {
  success: boolean;
  data?: {
    dossiers: DossierApiResponse[];
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
  error?: string;
}

export default function DossiersPage() {
  const router = useRouter();
  const { apiCall } = useApi();
  const { isLoading: authLoading, isAuthenticated } = useRequireAuth();

  const [dossiers, setDossiers] = useState<Dossier[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedFilters, setSelectedFilters] = useState({
    statut: "",
    priorite: "",
    coordination: "",
    typeExpediteur: "",
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 0,
  });

  const transformDossierApiToFrontend = useCallback(
    (dossierApi: DossierApiResponse): Dossier => {
      const typeExpediteurValide:
        | "CITOYEN"
        | "ENTREPRISE"
        | "ONG"
        | "COMMERCANT"
        | "AUTRE"
        | "ADMINISTRATION" =
        dossierApi.typeExpediteur === "CITOYEN" ||
        dossierApi.typeExpediteur === "ENTREPRISE" ||
        dossierApi.typeExpediteur === "ONG" ||
        dossierApi.typeExpediteur === "COMMERCANT" ||
        dossierApi.typeExpediteur === "AUTRE" ||
        dossierApi.typeExpediteur === "ADMINISTRATION"
          ? dossierApi.typeExpediteur
          : "AUTRE";

      const prioriteValide: "URGENT" | "ELEVEE" | "NORMAL" | "BASSE" =
        dossierApi.priorite === "URGENT" ||
        dossierApi.priorite === "ELEVEE" ||
        dossierApi.priorite === "NORMAL" ||
        dossierApi.priorite === "BASSE"
          ? dossierApi.priorite
          : "NORMAL";

      const statutValide:
        | "ENREGISTRE"
        | "ATTENTE_ATTRIBUTION"
        | "ATTRIBUE"
        | "EN_TRAITEMENT"
        | "EN_VALIDATION"
        | "VALIDE"
        | "CLOTURE"
        | "REJETE"
        | "ARCHIVE" =
        dossierApi.statut === "ENREGISTRE" ||
        dossierApi.statut === "ATTENTE_ATTRIBUTION" ||
        dossierApi.statut === "ATTRIBUE" ||
        dossierApi.statut === "EN_TRAITEMENT" ||
        dossierApi.statut === "EN_VALIDATION" ||
        dossierApi.statut === "VALIDE" ||
        dossierApi.statut === "CLOTURE" ||
        dossierApi.statut === "REJETE" ||
        dossierApi.statut === "ARCHIVE"
          ? dossierApi.statut
          : "ENREGISTRE";

      return {
        id: dossierApi.id,
        numero: dossierApi.numero,
        objet: dossierApi.objet,
        description: dossierApi.description,
        typeExpediteur: typeExpediteurValide,
        nomExpediteur: dossierApi.nomExpediteur,
        contactExpediteur: dossierApi.contactExpediteur,
        adresseExpediteur: dossierApi.adresseExpediteur,
        statut: statutValide as StatutDossier,
        priorite: prioriteValide,
        coordinationId: dossierApi.coordinationId,
        assigneAId: dossierApi.assigneA?.id,
        traiteParId: dossierApi.traitePar?.id,
        dateDepot: dossierApi.dateDepot,
        dateEnregistrement: dossierApi.dateEnregistrement,
        dateAttribution: dossierApi.dateAttribution,
        datePriseEnCharge: dossierApi.datePriseEnCharge,
        dateSoumission: dossierApi.dateSoumission,
        dateValidation: dossierApi.dateValidation,
        dateCloture: dossierApi.dateCloture,
        dateCreation: dossierApi.dateCreation,
        dateMiseAJour: dossierApi.dateMiseAJour,
        estEnRetard: dossierApi.estEnRetard,
        motsCles: dossierApi.motsCles,
        nombreRelances: dossierApi.nombreRelances,
        estArchive: dossierApi.estArchive,
        coordination: {
          id: dossierApi.coordination.id,
          nom: dossierApi.coordination.nom,
          couleur: dossierApi.coordination.couleur,
        },
        assigneA: dossierApi.assigneA
          ? {
              id: dossierApi.assigneA.id,
              nom: dossierApi.assigneA.nom,
              prenom: dossierApi.assigneA.prenom || "",
              email: dossierApi.assigneA.email,
            }
          : undefined,
        traitePar: dossierApi.traitePar
          ? {
              id: dossierApi.traitePar.id,
              nom: dossierApi.traitePar.nom,
              prenom: dossierApi.traitePar.prenom || "",
              email: dossierApi.traitePar.email,
            }
          : undefined,
      };
    },
    []
  );

  const loadDossiers = useCallback(async () => {
    if (authLoading || !isAuthenticated) return;

    try {
      setIsLoading(true);

      const params = new URLSearchParams();
      if (searchTerm) params.append("search", searchTerm);
      if (selectedFilters.statut)
        params.append("statut", selectedFilters.statut);
      if (selectedFilters.priorite)
        params.append("priorite", selectedFilters.priorite);
      if (selectedFilters.coordination)
        params.append("coordination", selectedFilters.coordination);
      if (selectedFilters.typeExpediteur)
        params.append("typeExpediteur", selectedFilters.typeExpediteur);
      params.append("page", pagination.page.toString());
      params.append("limit", pagination.limit.toString());

      const queryString = params.toString();
      const url = queryString
        ? `/api/dossiers?${queryString}`
        : "/api/dossiers";

      const response = (await apiCall(url)) as ApiDossiersResponse;

      if (
        response.success &&
        response.data &&
        Array.isArray(response.data.dossiers)
      ) {
        const dossiersFromApi: DossierApiResponse[] = response.data.dossiers;

        const transformedDossiers: Dossier[] = dossiersFromApi.map(
          transformDossierApiToFrontend
        );

        setDossiers(transformedDossiers);

        if (response.data.pagination) {
          setPagination((prev) => ({
            ...prev,
            ...response.data!.pagination!,
          }));
        }

        if (isInitialLoad) {
          setIsInitialLoad(false);
        }
      } else {
        const errorMessage =
          response.error || "Format de données invalide depuis l'API";
        console.error("Erreur API dossiers:", {
          success: response.success,
          hasData: !!response.data,
          hasDossiers: response.data?.dossiers ? "yes" : "no",
          error: response.error,
        });
        throw new Error(errorMessage);
      }
    } catch (error) {
      console.error("Erreur chargement dossiers:", error);

      if (isInitialLoad) {
        toast.error("Erreur lors du chargement des dossiers");
      } else {
        toast.error("Impossible de charger les dossiers");
      }

      setDossiers([]);
      setPagination((prev) => ({ ...prev, total: 0, totalPages: 0 }));
    } finally {
      setIsLoading(false);
    }
  }, [
    authLoading,
    isAuthenticated,
    searchTerm,
    selectedFilters,
    pagination.page,
    pagination.limit,
    apiCall,
    transformDossierApiToFrontend,
    isInitialLoad,
  ]);

  useEffect(() => {
    if (!isAuthenticated) return;

    const timeoutId = setTimeout(() => {
      loadDossiers();
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [isAuthenticated, loadDossiers]);

  useEffect(() => {
    if (!isInitialLoad) {
      setPagination((prev) => ({ ...prev, page: 1 }));
    }
  }, [searchTerm, selectedFilters, isInitialLoad]);

  const handleRefresh = useCallback(() => {
    loadDossiers();
    toast.success("Liste des dossiers actualisée");
  }, [loadDossiers]);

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
          <h1 className="text-2xl font-bold text-gray-900">
            Gestion des Dossiers
          </h1>
          <p className="text-gray-600 mt-1">
            Consulter, filtrer et gérer l'ensemble des dossiers du cabinet
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleRefresh}
            disabled={isLoading}
            className="flex items-center space-x-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Loader className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
            <span className="font-medium">Actualiser</span>
          </button>

          <button
            onClick={() => router.push("/dashboard/dossiers/nouveau")}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span className="font-medium">Nouveau Dossier</span>
          </button>

          <button
            onClick={() => toast.info("Fonctionnalité d'export à venir")}
            className="flex items-center space-x-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span className="font-medium">Exporter</span>
          </button>
        </div>
      </div>

      <QuickActionsGrid
        user={{
          id: "1",
          nom: "User",
          prenom: "Current",
          email: "user@example.com",
          role: "SUPER_ADMIN",
        }}
      />

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="text"
                placeholder="Rechercher un dossier par numéro, objet ou expéditeur..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <DossiersFilters
              filters={selectedFilters}
              onFiltersChange={setSelectedFilters}
            />

            <div className="flex items-center bg-gray-100 rounded-xl p-1">
              <button
                onClick={() => setViewMode("table")}
                className={`p-2 rounded-lg transition-colors ${
                  viewMode === "table"
                    ? "bg-white text-blue-600 shadow-sm"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                <List className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode("grid")}
                className={`p-2 rounded-lg transition-colors ${
                  viewMode === "grid"
                    ? "bg-white text-blue-600 shadow-sm"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                <Grid className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={() => toast.info("Paramètres à venir")}
              className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="mt-6">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-gray-600">
              {isLoading ? (
                <span className="flex items-center">
                  <Loader className="w-3 h-3 animate-spin mr-2" />
                  Chargement...
                </span>
              ) : (
                `${dossiers.length} dossier(s) sur ${pagination.total}`
              )}
            </p>

            {pagination.totalPages > 1 && (
              <div className="flex items-center space-x-2">
                <button
                  onClick={() =>
                    setPagination((prev) => ({ ...prev, page: prev.page - 1 }))
                  }
                  disabled={pagination.page === 1}
                  className="px-3 py-1 text-sm border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                >
                  Précédent
                </button>
                <span className="text-sm text-gray-600">
                  Page {pagination.page} sur {pagination.totalPages}
                </span>
                <button
                  onClick={() =>
                    setPagination((prev) => ({ ...prev, page: prev.page + 1 }))
                  }
                  disabled={pagination.page >= pagination.totalPages}
                  className="px-3 py-1 text-sm border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                >
                  Suivant
                </button>
              </div>
            )}
          </div>

          {isLoading && isInitialLoad ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <Loader className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
                <p className="text-gray-600">Chargement des dossiers...</p>
              </div>
            </div>
          ) : dossiers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <AlertCircle className="w-12 h-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Aucun dossier trouvé
              </h3>
              <p className="text-gray-600 max-w-md">
                {searchTerm || Object.values(selectedFilters).some((f) => f)
                  ? "Aucun dossier ne correspond à vos critères de recherche. Essayez de modifier vos filtres."
                  : "Aucun dossier n'a été créé pour le moment. Commencez par créer votre premier dossier."}
              </p>
              {(searchTerm ||
                Object.values(selectedFilters).some((f) => f)) && (
                <button
                  onClick={() => {
                    setSearchTerm("");
                    setSelectedFilters({
                      statut: "",
                      priorite: "",
                      coordination: "",
                      typeExpediteur: "",
                    });
                  }}
                  className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Réinitialiser les filtres
                </button>
              )}
            </div>
          ) : (
            <DossiersTable dossiers={dossiers} viewMode={viewMode} />
          )}
        </div>
      </div>
    </div>
  );
}
