// src/app/dashboard/personnel/performance/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  TrendingUp,
  BarChart3,
  Download,
  Calendar,
  Award,
  Clock,
  CheckCircle,
  AlertTriangle,
  Target,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { RoleUtilisateur } from "@prisma/client";

interface PersonnelUser {
  id: string;
  email: string;
  nom: string;
  prenom: string | null;
  telephone: string | null;
  role: RoleUtilisateur;
  coordination: {
    id: string;
    nom: string;
  } | null;
  estActif: boolean;
  derniereConnexion: string | null;
  dateCreation: string;
}

interface PerformanceStats {
  id: string;
  nom: string;
  prenom: string | null;
  role: RoleUtilisateur;
  coordination: {
    id: string;
    nom: string;
  } | null;
  dossiersTraites: number;
  dossiersEnCours: number;
  dossiersEnRetard: number;
  delaiMoyenTraitement: number;
  tauxReussite: number;
  scorePerformance: number;
}

interface Coordination {
  id: string;
  nom: string;
}

export default function PerformancePage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [periode, setPeriode] = useState<"semaine" | "mois" | "trimestre">(
    "mois"
  );
  const [selectedCoordination, setSelectedCoordination] = useState<string>("");
  const [performanceData, setPerformanceData] = useState<PerformanceStats[]>(
    []
  );
  const [coordinations, setCoordinations] = useState<Coordination[]>([]);

  // Charger les données de performance depuis l'API
  useEffect(() => {
    const chargerDonnees = async () => {
      try {
        setIsLoading(true);

        const _token = localStorage.getItem("auth-token");

        // Charger les coordinations
        const responseCoordinations = await fetch("/api/coordinations", {});

        if (responseCoordinations.ok) {
          const data = await responseCoordinations.json();
          setCoordinations(data.data || []);
        }

        // Charger les performances (à créer cet endpoint)
        const responsePerformance = await fetch(
          `/api/statistiques/performance?periode=${periode}`,
          {}
        );

        if (responsePerformance.ok) {
          const result = await responsePerformance.json();
          setPerformanceData(result.data || []);
        } else {
          // Fallback temporaire - utiliser les données des utilisateurs avec stats calculées
          await chargerPerformanceFallback(_token);
        }
      } catch (error) {
        console.error("Erreur chargement performance:", error);
        toast.error("Erreur lors du chargement des données de performance");
      } finally {
        setIsLoading(false);
      }
    };

    const chargerPerformanceFallback = async (_token: string | null) => {
      try {
        const response = await fetch("/api/admin/utilisateurs", {});

        if (response.ok) {
          const result = await response.json();
          const usersWithStats = await Promise.all(
            ((result.data as PersonnelUser[]) || []).map(async (user) => {
              // Charger les statistiques individuelles
              const statsResponse = await fetch(
                `/api/statistiques/utilisateurs/${user.id}`,
                {}
              );

              if (statsResponse.ok) {
                const stats = await statsResponse.json();
                return {
                  ...user,
                  ...stats.data,
                };
              }

              // Fallback si les stats individuelles échouent
              return {
                ...user,
                dossiersTraites: 0,
                dossiersEnCours: 0,
                dossiersEnRetard: 0,
                delaiMoyenTraitement: 0,
                tauxReussite: 0,
                scorePerformance: 0,
              };
            })
          );
          setPerformanceData(usersWithStats);
        }
      } catch (error) {
        console.error("Erreur fallback performance:", error);
      }
    };

    chargerDonnees();
  }, [periode]);

  const filteredData = selectedCoordination
    ? performanceData.filter((p) => p.coordination?.id === selectedCoordination)
    : performanceData;

  // Calcul des métriques globales
  const metrics = {
    totalDossiers: filteredData.reduce((sum, p) => sum + p.dossiersTraites, 0),
    moyennePerformance:
      filteredData.length > 0
        ? Math.round(
            filteredData.reduce((sum, p) => sum + p.scorePerformance, 0) /
              filteredData.length
          )
        : 0,
    tauxRetard:
      filteredData.reduce((sum, p) => sum + p.dossiersTraites, 0) > 0
        ? Math.round(
            (filteredData.reduce((sum, p) => sum + p.dossiersEnRetard, 0) /
              filteredData.reduce((sum, p) => sum + p.dossiersTraites, 0)) *
              100
          )
        : 0,
    meilleurScore:
      filteredData.length > 0
        ? Math.max(...filteredData.map((p) => p.scorePerformance))
        : 0,
  };

  const getPerformanceColor = (score: number) => {
    if (score >= 90) return "text-green-600 bg-green-50";
    if (score >= 75) return "text-blue-600 bg-blue-50";
    if (score >= 60) return "text-yellow-600 bg-yellow-50";
    return "text-red-600 bg-red-50";
  };

  const handleExport = async () => {
    try {
      toast.loading("Exportation du rapport en cours...");

      const _token = localStorage.getItem("auth-token");
      const response = await fetch(
        `/api/statistiques/performance/export?periode=${periode}`,
        {}
      );

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `performance-personnel-${periode}-${
          new Date().toISOString().split("T")[0]
        }.xlsx`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        toast.success("Rapport de performance exporté avec succès");
      } else {
        throw new Error("Erreur lors de l'export");
      }
    } catch (error) {
      console.error("Erreur export:", error);
      toast.error("Erreur lors de l'exportation du rapport");
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête de page */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => router.push("/dashboard/personnel")}
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Performance du Personnel
            </h1>
            <p className="text-gray-600 mt-1">
              Suivi et analyse des indicateurs de performance individuels
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleExport}
            className="flex items-center space-x-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all duration-200"
          >
            <Download className="w-4 h-4" />
            <span className="font-medium">Exporter</span>
          </button>
        </div>
      </div>

      {/* Métriques globales */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Score Moyen</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {metrics.moyennePerformance}/100
              </p>
              <p className="text-xs text-gray-500 mt-1">Performance globale</p>
            </div>
            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
              <TrendingUp className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">
                Dossiers Traités
              </p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {metrics.totalDossiers}
              </p>
              <p className="text-xs text-gray-500 mt-1">Sur la période</p>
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
                Taux de Retard
              </p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {metrics.tauxRetard}%
              </p>
              <p className="text-xs text-gray-500 mt-1">Dossiers en retard</p>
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
                Meilleur Score
              </p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {metrics.meilleurScore}/100
              </p>
              <p className="text-xs text-gray-500 mt-1">Performance max</p>
            </div>
            <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
              <Award className="w-6 h-6" />
            </div>
          </div>
        </div>
      </div>

      {/* Contrôles */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4">
            {/* Période */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Période
              </label>
              <div className="flex space-x-1 bg-gray-100 rounded-lg p-1">
                {["semaine", "mois", "trimestre"].map((p) => (
                  <button
                    key={p}
                    onClick={() => {
                      if (
                        p === "semaine" ||
                        p === "mois" ||
                        p === "trimestre"
                      ) {
                        setPeriode(p);
                      }
                    }}
                    className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${
                      periode === p
                        ? "bg-white text-gray-900 shadow-sm"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {/* Filtre coordination */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Coordination
              </label>
              <select
                value={selectedCoordination}
                onChange={(e) => setSelectedCoordination(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Toutes les coordinations</option>
                {coordinations.map((coord) => (
                  <option key={coord.id} value={coord.id}>
                    {coord.nom}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center space-x-2 text-sm text-gray-500">
            <Calendar className="w-4 h-4" />
            <span>
              Mis à jour aujourd'hui à{" "}
              {new Date().toLocaleTimeString("fr-FR", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>
        </div>

        {/* Tableau des performances */}
        <div className="overflow-hidden rounded-xl border border-gray-200">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                  Utilisateur
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                  Coordination
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                  Dossiers Traités
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                  Délai Moyen
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                  Taux de Réussite
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                  Score Performance
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredData.map((user) => (
                <tr
                  key={user.id}
                  className="hover:bg-gray-50 transition-colors duration-150"
                >
                  {/* Utilisateur */}
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center shadow-sm">
                        <span className="text-sm font-semibold text-white">
                          {user.prenom?.charAt(0) || user.nom.charAt(0)}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">
                          {user.prenom} {user.nom}
                        </p>
                        <p className="text-sm text-gray-500">
                          {formatRole(user.role)}
                        </p>
                      </div>
                    </div>
                  </td>

                  {/* Coordination */}
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {user.coordination?.nom || "Aucune coordination"}
                  </td>

                  {/* Dossiers Traités */}
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <span className="font-medium text-gray-900">
                        {user.dossiersTraites}
                      </span>
                      {user.dossiersEnRetard > 0 && (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                          +{user.dossiersEnRetard} retard
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Délai Moyen */}
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2 text-sm text-gray-600">
                      <Clock className="w-4 h-4" />
                      <span>{user.delaiMoyenTraitement}h</span>
                    </div>
                  </td>

                  {/* Taux de Réussite */}
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <div className="w-16 bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-green-500 h-2 rounded-full"
                          style={{ width: `${user.tauxReussite}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium text-gray-900">
                        {user.tauxReussite}%
                      </span>
                    </div>
                  </td>

                  {/* Score Performance */}
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getPerformanceColor(
                        user.scorePerformance
                      )}`}
                    >
                      <Target className="w-3 h-3 mr-1" />
                      {user.scorePerformance}/100
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* État vide */}
          {filteredData.length === 0 && (
            <div className="text-center py-12">
              <BarChart3 className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">
                Aucune donnée de performance
              </p>
              <p className="text-gray-400 text-sm mt-1">
                Aucun résultat ne correspond aux filtres sélectionnés
              </p>
            </div>
          )}
        </div>

        {/* Légende */}
        <div className="mt-4 flex items-center justify-center space-x-6 text-xs text-gray-500">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-green-100 border border-green-300 rounded"></div>
            <span>Excellent (90-100)</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-blue-100 border border-blue-300 rounded"></div>
            <span>Bon (75-89)</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-yellow-100 border border-yellow-300 rounded"></div>
            <span>Moyen (60-74)</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-red-100 border border-red-300 rounded"></div>
            <span>À améliorer (&lt;60)</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function formatRole(role: RoleUtilisateur): string {
  const roleMap: Record<RoleUtilisateur, string> = {
    [RoleUtilisateur.SUPER_ADMIN]: "Super Admin",
    [RoleUtilisateur.DIRECTEUR_CABINET]: "Directeur Cabinet",
    [RoleUtilisateur.MINISTRE_FINANCES]: "Ministre Finances",
    [RoleUtilisateur.CONSEILLER]: "Conseiller",
    [RoleUtilisateur.CHARGE_ETUDES]: "Chargé d'Études",
    [RoleUtilisateur.AGENT_RECEPTION]: "Agent Réception",
  };
  return roleMap[role];
}
