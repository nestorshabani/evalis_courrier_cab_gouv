// src/app/dashboard/directeur-cabinet/dossiers/en-traitement/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Loader,
  AlertCircle,
  FileText,
  Clock,
  User,
  Eye,
  Building,
  Users,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";

import { Dossier } from "@/types/dossier";
import { useApi } from "@/hooks/useApi";
import { useRequireAuth } from "@/hooks/useRequireAuth";

export default function DossiersEnTraitementPageDC() {
  const router = useRouter();
  useApi();
  const { isLoading: authLoading, isAuthenticated } = useRequireAuth();

  const [dossiers, setDossiers] = useState<Dossier[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  const loadDossiersEnTraitement = useCallback(async () => {
    if (authLoading || !isAuthenticated) return;

    try {
      setIsLoading(true);
      console.log("🔄 Frontend - Début chargement dossiers en traitement");

      const response = await fetch("/api/dossiers/en-traitement", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("auth-token")}`,
          "Content-Type": "application/json",
        },
      });

      console.log("🔍 Frontend - Status réponse:", response.status);
      console.log("🔍 Frontend - Réponse OK:", response.ok);

      if (response.ok) {
        const data = await response.json();
        console.log("🔍 Frontend - Données reçues:", data);

        if (data.success && data.dossiers) {
          setDossiers(data.dossiers);
        } else {
          throw new Error(data.error || "Structure de réponse API invalide");
        }
      } else {
        const errorText = await response.text();
        console.log("❌ Frontend - Erreur API:", errorText);
        throw new Error(`Erreur ${response.status}: ${errorText}`);
      }
    } catch (error) {
      console.error("❌ Frontend - Erreur chargement dossiers:", error);
      toast.error("Erreur lors du chargement des dossiers");
      setDossiers([]);
    } finally {
      setIsLoading(false);
    }
  }, [authLoading, isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;

    const timeoutId = setTimeout(() => {
      loadDossiersEnTraitement();
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [isAuthenticated, loadDossiersEnTraitement]);

  const getPrioriteColor = (priorite: string) => {
    switch (priorite) {
      case "URGENT":
        return "bg-red-100 text-red-800 border-red-200";
      case "ELEVEE":
        return "bg-orange-100 text-orange-800 border-orange-200";
      case "NORMAL":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "BASSE":
        return "bg-gray-100 text-gray-800 border-gray-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  // CORRECTION : Retourne juste le nom de l'icône au lieu du JSX
  const getTypeExpediteurLabel = (type: string) => {
    switch (type) {
      case "CITOYEN":
        return "Citoyen";
      case "ENTREPRISE":
        return "Entreprise";
      case "ONG":
        return "ONG";
      case "COMMERCANT":
        return "Commerçant";
      case "ADMINISTRATION":
        return "Administration";
      case "AUTRE":
        return "Autre";
      default:
        return type;
    }
  };

  const getJoursDepuisPriseEnCharge = (dossier: Dossier) => {
    if (!dossier.datePriseEnCharge) return null;

    const datePriseEnCharge = new Date(dossier.datePriseEnCharge);
    const aujourdhui = new Date();
    const diffTime = aujourdhui.getTime() - datePriseEnCharge.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    return diffDays;
  };

  const isDossierEnRetard = (dossier: Dossier) => {
    const jours = getJoursDepuisPriseEnCharge(dossier);
    return jours !== null && jours > 7; // Plus de 7 jours = retard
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
      {/* En-tête adapté Directeur de Cabinet */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Dossiers en Cours de Traitement
          </h1>
          <p className="text-gray-600 mt-1">
            Supervision des dossiers en traitement par les équipes - Tableau de
            bord Directeur de Cabinet
          </p>
        </div>
      </div>

      {/* Statistiques rapides */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">
                Total en traitement
              </p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {dossiers.length}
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
                Dossiers en retard
              </p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {dossiers.filter((d) => isDossierEnRetard(d)).length}
              </p>
            </div>
            <div className="p-3 bg-red-50 text-red-600 rounded-xl">
              <AlertTriangle className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">
                Équipes mobilisées
              </p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {new Set(dossiers.map((d) => d.coordination)).size}
              </p>
            </div>
            <div className="p-3 bg-green-50 text-green-600 rounded-xl">
              <Users className="w-6 h-6" />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        {/* Barre de recherche */}
        <div className="mb-6">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <input
              type="text"
              placeholder="Rechercher par objet, numéro, expéditeur..."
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
                `${dossiers.length} dossier(s) en cours de traitement`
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
              <AlertCircle className="w-12 h-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Aucun dossier en traitement
              </h3>
              <p className="text-gray-600 max-w-md">
                {searchTerm
                  ? "Aucun dossier ne correspond à votre recherche."
                  : "Aucun dossier n'est actuellement en cours de traitement."}
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {dossiers.map((dossier) => {
                const joursDepuisPriseEnCharge =
                  getJoursDepuisPriseEnCharge(dossier);
                const estEnRetard = isDossierEnRetard(dossier);

                return (
                  <div
                    key={dossier.id}
                    className="border border-gray-200 rounded-xl p-6 hover:shadow-md transition-shadow bg-white"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-3">
                          <span className="text-sm font-mono text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
                            {dossier.numero}
                          </span>
                          <span
                            className={`px-3 py-1 text-xs font-medium rounded-full border ${getPrioriteColor(
                              dossier.priorite
                            )}`}
                          >
                            {dossier.priorite}
                          </span>

                          {estEnRetard && (
                            <span className="flex items-center space-x-1 px-3 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium border border-red-200">
                              <AlertTriangle className="w-3 h-3" />
                              <span>RETARD +{joursDepuisPriseEnCharge}j</span>
                            </span>
                          )}
                        </div>

                        <h3 className="text-lg font-semibold text-gray-900 mb-3">
                          {dossier.objet}
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm text-gray-600 mb-3">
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
                              {getTypeExpediteurLabel(dossier.typeExpediteur)}
                            </span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Building className="w-4 h-4 text-gray-400" />
                            <span>
                              <span className="font-medium">Coordination:</span>{" "}
                              <span>
                                {dossier.coordination?.nom || "Non assigné"}
                              </span>
                            </span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Clock className="w-4 h-4 text-gray-400" />
                            <span
                              className={
                                estEnRetard
                                  ? "text-red-600 font-semibold"
                                  : "text-gray-600"
                              }
                            >
                              <span className="font-medium">
                                En traitement:
                              </span>{" "}
                              {joursDepuisPriseEnCharge} jour(s)
                            </span>
                          </div>
                        </div>

                        {dossier.assigneA && (
                          <div className="flex items-center space-x-2 text-sm text-gray-600 mb-2">
                            <Users className="w-4 h-4 text-gray-400" />
                            <span>
                              <span className="font-medium">
                                Chargé de traitement:
                              </span>{" "}
                              {dossier.assigneA.prenom} {dossier.assigneA.nom}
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
                              `/dashboard/directeur-cabinet/dossiers/${dossier.id}`
                            )
                          }
                          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
                        >
                          <Eye className="w-4 h-4" />
                          <span>Superviser</span>
                        </button>

                        {estEnRetard && (
                          <button
                            onClick={() => {
                              // Action de relance pour Directeur Cabinet
                              toast.info(
                                `Relance pour le dossier ${dossier.numero}`
                              );
                            }}
                            className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors flex items-center space-x-2"
                          >
                            <AlertTriangle className="w-4 h-4" />
                            <span>Relancer</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
