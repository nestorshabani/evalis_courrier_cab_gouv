// src/app/dashboard/directeur-cabinet/dossiers/en-attente/page.tsx

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Users,
  Clock,
  AlertTriangle,
  FileText,
  Eye,
  ArrowRight,
  Building,
  User,
} from "lucide-react";

interface DossierEnAttente {
  id: string;
  numero: string;
  objet: string;
  description?: string;
  typeExpediteur: string;
  nomExpediteur: string;
  dateDepot: string;
  priorite: "URGENT" | "ELEVEE" | "NORMAL" | "BASSE";
  coordinationProposee?: {
    id: string;
    nom: string;
    couleur?: string;
  };
  courrierOrigine?: {
    documents: Array<{
      id: string;
      nomFichier: string;
      typeDocument: string;
    }>;
  };
  delaiDepuisReception: number;
}

export default function DossiersEnAttentePage() {
  const router = useRouter();
  const [dossiers, setDossiers] = useState<DossierEnAttente[]>([]);
  const [loading, setLoading] = useState(true);
  const [recherche, setRecherche] = useState("");
  const [filtrePriorite, setFiltrePriorite] = useState<string>("TOUTES");
  const [filtreCoordination, setFiltreCoordination] =
    useState<string>("TOUTES");

  useEffect(() => {
    chargerDossiersEnAttente();
  }, []);

  const chargerDossiersEnAttente = async () => {
    try {
      const token = localStorage.getItem("auth-token");
      console.log("🔍 Frontend - Token:", token ? "PRÉSENT" : "MANQUANT");
      console.log(
        "🔍 Frontend - Token début:",
        token?.substring(0, 20) + "..."
      );

      const response = await fetch("/api/dossiers/en-attente", {
        headers: { Authorization: `Bearer ${token}` },
      });

      console.log("🔍 Frontend - Réponse status:", response.status);
      console.log("🔍 Frontend - Réponse OK:", response.ok);

      if (response.ok) {
        const data = await response.json();
        console.log("🔍 Frontend - Données reçues:", data);
        setDossiers(data.dossiers);
      } else {
        const errorText = await response.text();
        console.log("❌ Frontend - Erreur API status:", response.status);
        console.log("❌ Frontend - Erreur API texte:", errorText);
        throw new Error("Erreur lors du chargement des dossiers");
      }
    } catch (error) {
      console.error("Erreur chargement dossiers:", error);
      setDossiers([]);
    } finally {
      setLoading(false);
    }
  };

  const filtrerDossiers = dossiers.filter((dossier) => {
    const correspondRecherche =
      dossier.objet.toLowerCase().includes(recherche.toLowerCase()) ||
      dossier.numero.toLowerCase().includes(recherche.toLowerCase()) ||
      dossier.nomExpediteur.toLowerCase().includes(recherche.toLowerCase());

    const correspondPriorite =
      filtrePriorite === "TOUTES" || dossier.priorite === filtrePriorite;
    const correspondCoordination =
      filtreCoordination === "TOUTES" ||
      dossier.coordinationProposee?.id === filtreCoordination;

    return correspondRecherche && correspondPriorite && correspondCoordination;
  });

  const getCouleurPriorite = (priorite: string) => {
    switch (priorite) {
      case "URGENT":
        return {
          bg: "bg-red-100",
          text: "text-red-800",
          border: "border-red-200",
        };
      case "ELEVEE":
        return {
          bg: "bg-orange-100",
          text: "text-orange-800",
          border: "border-orange-200",
        };
      case "NORMAL":
        return {
          bg: "bg-blue-100",
          text: "text-blue-800",
          border: "border-blue-200",
        };
      case "BASSE":
        return {
          bg: "bg-gray-100",
          text: "text-gray-800",
          border: "border-gray-200",
        };
      default:
        return {
          bg: "bg-gray-100",
          text: "text-gray-800",
          border: "border-gray-200",
        };
    }
  };

  const getDelaiColor = (delai: number) => {
    if (delai > 7) return "text-red-600";
    if (delai > 3) return "text-orange-600";
    return "text-green-600";
  };

  const getCoordinationsUniques = () => {
    const coordinations = dossiers
      .map((d) => d.coordinationProposee)
      .filter(Boolean)
      .filter(
        (coordination, index, self) =>
          self.findIndex((c) => c?.id === coordination?.id) === index
      );
    return coordinations as Array<{
      id: string;
      nom: string;
      couleur?: string;
    }>;
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Dossiers en Attente d'Attribution
            </h1>
            <p className="text-gray-600 mt-1">
              Chargement des dossiers non attribués...
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="bg-gray-200 rounded-2xl p-6 animate-pulse">
              <div className="h-6 bg-gray-300 rounded mb-2 w-3/4"></div>
              <div className="h-4 bg-gray-300 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Dossiers en Attente d'Attribution
          </h1>
          <p className="text-gray-600 mt-1">
            Dossiers enregistrés nécessitant une attribution aux équipes
          </p>
        </div>
        <div className="text-sm text-gray-500">
          {dossiers.length} dossier(s) en attente
        </div>
      </div>

      {/* Alertes importantes */}
      {dossiers.filter((d) => d.delaiDepuisReception > 3).length > 0 && (
        <div className="bg-orange-50 rounded-2xl border border-orange-200 p-6">
          <div className="flex items-start space-x-3">
            <div className="p-2 bg-orange-100 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-orange-900 mb-2">
                Dossiers en attente depuis plus de 3 jours
              </h3>
              <p className="text-sm text-orange-700">
                {dossiers.filter((d) => d.delaiDepuisReception > 3).length}{" "}
                dossier(s) attendent une attribution depuis plus de 3 jours.
                Veuillez les traiter en priorité.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Filtres et recherche */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Rechercher par objet, numéro ou expéditeur..."
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        <select
          value={filtrePriorite}
          onChange={(e) => setFiltrePriorite(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        >
          <option value="TOUTES">Toutes les priorités</option>
          <option value="URGENT">Urgent</option>
          <option value="ELEVEE">Élevée</option>
          <option value="NORMAL">Normale</option>
          <option value="BASSE">Basse</option>
        </select>

        <select
          value={filtreCoordination}
          onChange={(e) => setFiltreCoordination(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        >
          <option value="TOUTES">Toutes les coordinations</option>
          {getCoordinationsUniques().map((coordination) => (
            <option key={coordination.id} value={coordination.id}>
              {coordination.nom}
            </option>
          ))}
        </select>
      </div>

      {/* Liste des dossiers */}
      <div className="grid grid-cols-1 gap-4">
        {filtrerDossiers.length > 0 ? (
          filtrerDossiers.map((dossier) => {
            const couleurPriorite = getCouleurPriorite(dossier.priorite);

            return (
              <div
                key={dossier.id}
                className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <div
                        className={`px-3 py-1 rounded-full text-sm font-medium ${couleurPriorite.bg} ${couleurPriorite.text}`}
                      >
                        {dossier.priorite}
                      </div>
                      <span className="text-sm font-mono text-gray-500">
                        {dossier.numero}
                      </span>
                      {dossier.delaiDepuisReception > 3 && (
                        <div className="flex items-center space-x-1 px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">
                          <Clock className="w-3 h-3" />
                          <span>+{dossier.delaiDepuisReception}j</span>
                        </div>
                      )}
                    </div>

                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {dossier.objet}
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm text-gray-600 mb-3">
                      <div className="flex items-center space-x-2">
                        <User className="w-4 h-4 text-gray-400" />
                        <span>
                          <span className="font-medium">Expéditeur:</span>{" "}
                          {dossier.nomExpediteur}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <FileText className="w-4 h-4 text-gray-400" />
                        <span>
                          <span className="font-medium">Type:</span>{" "}
                          {dossier.typeExpediteur}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Clock className="w-4 h-4 text-gray-400" />
                        <span
                          className={getDelaiColor(
                            dossier.delaiDepuisReception
                          )}
                        >
                          <span className="font-medium">
                            En attente depuis:
                          </span>{" "}
                          {dossier.delaiDepuisReception} jour(s)
                        </span>
                      </div>
                    </div>

                    {dossier.coordinationProposee && (
                      <div className="flex items-center space-x-2 mb-3">
                        <Building className="w-4 h-4 text-gray-400" />
                        <span className="text-sm text-gray-600">
                          <span className="font-medium">
                            Coordination suggérée:
                          </span>{" "}
                          <span className="text-blue-600">
                            {dossier.coordinationProposee.nom}
                          </span>
                        </span>
                      </div>
                    )}

                    {dossier.description && (
                      <p className="text-sm text-gray-600 line-clamp-2">
                        {dossier.description}
                      </p>
                    )}
                  </div>

                  <div className="ml-6 flex flex-col space-y-2">
                    <button
                      onClick={() =>
                        router.push(
                          `/dashboard/directeur-cabinet/dossiers/attribution?dossier=${dossier.id}`
                        )
                      }
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
                    >
                      <Users className="w-4 h-4" />
                      <span>Attribuer</span>
                    </button>

                    <button
                      onClick={() =>
                        router.push(
                          `/dashboard/directeur-cabinet/dossiers/${dossier.id}`
                        )
                      }
                      className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors flex items-center space-x-2"
                    >
                      <Eye className="w-4 h-4" />
                      <span>Examiner</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center py-12 bg-white rounded-2xl border border-gray-200">
            <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Aucun dossier en attente
            </h3>
            <p className="text-gray-600">
              {recherche ||
              filtrePriorite !== "TOUTES" ||
              filtreCoordination !== "TOUTES"
                ? "Aucun dossier ne correspond aux critères de recherche."
                : "Tous les dossiers ont été attribués. Aucun nouveau dossier n'est en attente."}
            </p>
          </div>
        )}
      </div>

      {/* Actions rapides */}
      <div className="flex justify-center space-x-4">
        <button
          onClick={() =>
            router.push("/dashboard/directeur-cabinet/dossiers/attribution")
          }
          className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors flex items-center space-x-2"
        >
          <Users className="w-5 h-5" />
          <span>Page d'attribution complète</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
