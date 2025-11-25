// src/app/dashboard/courriers/envoi/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  Send,
  Clock,
  CheckCircle,
  User,
  Building,
  Archive,
  FileText,
} from "lucide-react";
import QuickActionsGrid from "../../components/quick-actions-grid";
import { cn, formatDateTime } from "@/lib/utils";
import EnvoyerCourrierButton from "./components/envoyer-courrier-button";
import BoutonExport from "../components/bouton-export";
import FiltresAvances, { FiltresCourrier } from "../components/filtres-avances";

// Interface alignée sur le schéma Prisma
interface Courrier {
  id: string;
  numero: string;
  type: "ENTRANT" | "SORTANT";
  objet: string;
  nomExpediteur: string;
  coordination: {
    id: string;
    nom: string;
    couleur?: string;
  };
  dateCreation: string;
  statut: "EN_ATTENTE" | "ENREGISTRE" | "TRAITE" | "ARCHIVE"; // Statuts conformes
  priorite: "URGENT" | "NORMAL" | "FAIBLE";
  documents: Array<{
    id: string;
    nomFichier: string;
    typeDocument: string;
  }>;
  _count?: {
    documents: number;
  };
}

interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

// Interface pour les coordinations
interface Coordination {
  id: string;
  nom: string;
  couleur?: string;
}

export default function EnvoiCourriersPage() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [courriers, setCourriers] = useState<Courrier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0,
  });
  const [filtres, setFiltres] = useState<FiltresCourrier>({});
  const [coordinations, setCoordinations] = useState<Coordination[]>([]);

  // Chargement des coordinations
  const fetchCoordinations = async () => {
    try {
      const token = localStorage.getItem("auth-token");
      const response = await fetch("/api/coordinations", {
        headers: {
          Authorization: `Bearer ${token}`, // ✅ CORRECTION
          "Content-Type": "application/json",
        },
      });
      if (response.ok) {
        const data = await response.json();
        setCoordinations(data.coordinations || []);
      }
    } catch (error) {
      console.error("Erreur chargement coordinations:", error);
    }
  };

  // Chargement des courriers sortants - CORRIGÉ : Structure de données unifiée
  const fetchCourriersEnvoi = async (page: number = 1, search: string = "") => {
    try {
      setLoading(true);
      setError(null);

      // RÉCUPÉRER LE TOKEN
      const token = localStorage.getItem("auth-token");

      let url: string;
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "10",
      });

      if (search) {
        // Utiliser l'API de recherche
        url = `/api/courriers/search?${params}&q=${encodeURIComponent(
          search
        )}&type=SORTANT`;
      } else {
        // Utiliser l'API normale d'envoi
        url = `/api/courriers/envoi?${params}`;
      }

      // AJOUTER LES HEADERS AVEC LE TOKEN
      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Erreur HTTP: ${response.status}`);
      }

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || "Erreur inconnue");
      }

      // ✅ CORRECTION : Structure de données unifiée
      setCourriers(result.data?.courriers || result.courriers || []);
      setPagination(
        result.data?.pagination ||
          result.pagination || {
            page: page,
            limit: 10,
            total: 0,
            pages: 1,
          }
      );
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Une erreur est survenue";
      setError(errorMessage);
      console.error("Erreur fetch courriers envoi:", err);

      // Réinitialiser les données en cas d'erreur
      setCourriers([]);
      setPagination({
        page: 1,
        limit: 10,
        total: 0,
        pages: 0,
      });
    } finally {
      setLoading(false);
    }
  };

  // Recherche en temps réel
  const handleSearch = (term: string) => {
    setSearchTerm(term);
    fetchCourriersEnvoi(1, term);
  };

  // Chargement initial
  useEffect(() => {
    fetchCourriersEnvoi();
    fetchCoordinations();
  }, []);

  const getStatutConfig = (statut: string) => {
    const config = {
      EN_ATTENTE: {
        color: "bg-yellow-100 text-yellow-800 border-yellow-200",
        label: "En attente",
        icon: Clock,
      },
      ENREGISTRE: {
        color: "bg-blue-100 text-blue-800 border-blue-200",
        label: "Enregistré",
        icon: FileText,
      },
      TRAITE: {
        color: "bg-green-100 text-green-800 border-green-200",
        label: "Traité",
        icon: CheckCircle,
      },
      ARCHIVE: {
        color: "bg-gray-100 text-gray-800 border-gray-200",
        label: "Archivé",
        icon: Archive,
      },
    };
    return config[statut as keyof typeof config] || config.EN_ATTENTE;
  };

  const getPrioriteConfig = (priorite: string) => {
    const config = {
      URGENT: {
        color: "bg-red-100 text-red-800 border-red-200",
        label: "Urgent",
      },
      NORMAL: {
        color: "bg-blue-100 text-blue-800 border-blue-200",
        label: "Normal",
      },
      FAIBLE: {
        color: "bg-gray-100 text-gray-800 border-gray-200",
        label: "Faible",
      },
    };
    return config[priorite as keyof typeof config] || config.NORMAL;
  };

  const handleSuccessEnvoi = () => {
    // Recharger la liste après envoi réussi
    fetchCourriersEnvoi(pagination.page, searchTerm);
  };

  if (loading && courriers.length === 0) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center">
              <Send className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Envoi des Courriers
              </h1>
              <p className="text-gray-600 mt-1">
                Chargement des courriers sortants...
              </p>
            </div>
          </div>
        </div>
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête de page */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center">
            <Send className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Envoi des Courriers
            </h1>
            <p className="text-gray-600 mt-1">
              {pagination.total} courrier(s) sortant(s) trouvé(s)
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <BoutonExport filtres={filtres} typeListe="envoi" />
          <button
            onClick={() => router.push("/dashboard/courriers/envoi/nouveau")}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span className="font-medium">Nouveau Courrier</span>
          </button>
        </div>
      </div>

      {/* Actions rapides */}
      <QuickActionsGrid
        user={{
          id: "1",
          nom: "User",
          prenom: "Current",
          email: "user@example.com",
          role: "SUPER_ADMIN",
        }}
      />

      {/* Barre de contrôle */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          {/* Recherche */}
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="text"
                placeholder="Rechercher un courrier par numéro, objet ou expéditeur..."
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Filtres */}
          <div className="flex items-center space-x-3">
            <FiltresAvances
              coordinations={coordinations}
              onFiltresChange={setFiltres}
            />
          </div>
        </div>

        {/* Erreur */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl">
            <p className="text-red-800">{error}</p>
            <button
              onClick={() => fetchCourriersEnvoi(1, searchTerm)}
              className="mt-2 px-3 py-1 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700"
            >
              Réessayer
            </button>
          </div>
        )}

        {/* Résultats */}
        <div className="space-y-4">
          {courriers.map((courrier) => {
            const statutConfig = getStatutConfig(courrier.statut);
            const prioriteConfig = getPrioriteConfig(courrier.priorite);
            const StatutIcon = statutConfig.icon;
            const documentsCount =
              courrier._count?.documents || courrier.documents.length;

            return (
              <div
                key={courrier.id}
                className="bg-white border border-gray-200 rounded-xl p-6 hover:border-blue-300 hover:shadow-md transition-all cursor-pointer"
                onClick={() =>
                  router.push(`/dashboard/courriers/${courrier.id}`)
                }
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-3">
                      <span
                        className={cn(
                          "inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-semibold border",
                          statutConfig.color
                        )}
                      >
                        <StatutIcon className="w-3 h-3" />
                        <span>{statutConfig.label}</span>
                      </span>
                      <span
                        className={cn(
                          "px-3 py-1 rounded-full text-xs font-semibold border",
                          prioriteConfig.color
                        )}
                      >
                        {prioriteConfig.label}
                      </span>
                      <span className="font-mono text-sm text-gray-600">
                        {courrier.numero}
                      </span>
                    </div>

                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {courrier.objet}
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
                      <div className="flex items-center space-x-2">
                        <User className="w-4 h-4 text-gray-400" />
                        <span>
                          <strong>Expéditeur:</strong> {courrier.nomExpediteur}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Building className="w-4 h-4 text-gray-400" />
                        <span>
                          <strong>Coordination:</strong>{" "}
                          {courrier.coordination.nom}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Clock className="w-4 h-4 text-gray-400" />
                        <span>
                          <strong>Créé le:</strong>{" "}
                          {formatDateTime(courrier.dateCreation)}
                        </span>
                      </div>
                    </div>

                    {documentsCount > 0 && (
                      <div className="flex items-center space-x-2 mt-3">
                        <span className="text-xs text-gray-500">
                          {documentsCount} document(s) joint(s)
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center space-x-2 ml-4">
                    <EnvoyerCourrierButton
                      courrierId={courrier.id}
                      courrierNumero={courrier.numero}
                      currentStatut={courrier.statut}
                      onSuccess={handleSuccessEnvoi}
                    />
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        router.push(
                          `/dashboard/courriers/${courrier.id}/editer`
                        );
                      }}
                      className="px-3 py-1 bg-gray-600 text-white text-sm rounded-lg hover:bg-gray-700 transition-colors"
                    >
                      Modifier
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Aucun résultat */}
        {courriers.length === 0 && !loading && (
          <div className="text-center py-12">
            <Send className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 font-medium text-lg">
              {searchTerm ? "Aucun courrier trouvé" : "Aucun courrier sortant"}
            </p>
            <p className="text-sm text-gray-400 mt-1">
              {searchTerm
                ? "Aucun courrier ne correspond à vos critères de recherche"
                : "Commencez par créer un nouveau courrier sortant"}
            </p>
          </div>
        )}

        {/* Pagination - Fonctionne maintenant pour les deux modes */}
        {pagination.pages > 1 && (
          <div className="flex justify-center items-center space-x-4 mt-6">
            <button
              onClick={() =>
                fetchCourriersEnvoi(pagination.page - 1, searchTerm)
              }
              disabled={pagination.page === 1}
              className="px-4 py-2 bg-gray-100 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-200"
            >
              Précédent
            </button>
            <span className="text-sm text-gray-600">
              Page {pagination.page} sur {pagination.pages}
            </span>
            <button
              onClick={() =>
                fetchCourriersEnvoi(pagination.page + 1, searchTerm)
              }
              disabled={pagination.page === pagination.pages}
              className="px-4 py-2 bg-gray-100 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-200"
            >
              Suivant
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
