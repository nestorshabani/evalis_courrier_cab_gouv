// src/app/dashboard/rapports/coordination/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building,
  FileText,
  Clock,
  AlertTriangle,
  CheckCircle,
  TrendingUp,
  Download,
  Calendar,
  Target,
  Eye,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

interface StatsCoordination {
  coordinationId: string;
  coordinationNom: string;
  totalDossiers: number;
  dossiersTraites: number;
  dossiersEnRetard: number;
  delaiMoyen: number;
  performance: number;
  tauxRespectDelais?: number;
}

interface CoordinationData {
  id: string;
  nom: string;
  description?: string;
  responsable?: string;
}

interface RapportCoordinationResponse {
  success: boolean;
  data: {
    periode: {
      dateDebut: string;
      dateFin: string;
    };
    coordinations: StatsCoordination[];
  };
}

interface MembrePerformance {
  id: string;
  nom: string;
  prenom: string;
  role: string;
  dossiersTraites: number;
  dossiersAssignes: number;
  derniereConnexion?: string;
  performance: number;
  dossiersEnRetard?: number;
  delaiMoyen?: number;
}

export default function RapportsCoordinationPage() {
  const router = useRouter();
  const [coordinationSelectionnee, setCoordinationSelectionnee] =
    useState<string>("toutes");
  const [periode, setPeriode] = useState<"semaine" | "mois" | "trimestre">(
    "mois"
  );
  const [loading, setLoading] = useState(true);
  const [coordinations, setCoordinations] = useState<CoordinationData[]>([]);
  const [statsCoordination, setStatsCoordination] = useState<
    StatsCoordination[]
  >([]);
  const [performanceMembres, setPerformanceMembres] = useState<
    MembrePerformance[]
  >([]);

  // Calcul des dates selon la période
const getDateRange = useCallback(() => {
  const now = new Date();
  const dateDebut = new Date();

  switch (periode) {
    case "semaine":
      dateDebut.setDate(now.getDate() - 7);
      break;
    case "mois":
      dateDebut.setMonth(now.getMonth() - 1);
      break;
    case "trimestre":
      dateDebut.setMonth(now.getMonth() - 3);
      break;
    default:
      dateDebut.setMonth(now.getMonth() - 1);
  }

  return {
    dateDebut: dateDebut.toISOString().split("T")[0],
    dateFin: now.toISOString().split("T")[0],
  };
}, [periode]);

  // Charger la performance des membres d'une coordination
  const chargerPerformanceMembres = useCallback(
    async (coordinationId: string, dateDebut: string, dateFin: string) => {
      try {
        const response = await fetch(
          `/api/rapports/coordination?coordinationId=${coordinationId}&dateDebut=${dateDebut}&dateFin=${dateFin}`
        );

        if (!response.ok)
          throw new Error("Erreur chargement performance membres");

        const data = await response.json();

        if (data.success && data.data.utilisateurs) {
          setPerformanceMembres(
            (
              data.data.utilisateurs as Array<{
                id: string;
                nom: string;
                prenom: string;
                role: string;
                dossiersTraites: number;
                dossiersAssignes: number;
                derniereConnexion?: string;
                performance: number;
                dossiersEnRetard?: number;
                delaiMoyen?: number;
              }>
            ).map((user) => ({
              ...user,
              dossiersEnRetard: user.dossiersEnRetard || 0,
              delaiMoyen: user.delaiMoyen || 0,
            }))
          );
        }
      } catch (error) {
        console.error("Erreur performance membres:", error);
      }
    },
    []
  );

  // Charger les données
  // Charger les données
  const chargerDonnees = useCallback(async () => {
    try {
      setLoading(true);
      const { dateDebut, dateFin } = getDateRange();

      // Charger le rapport des coordinations
      const response = await fetch(
        `/api/rapports/coordination?dateDebut=${dateDebut}&dateFin=${dateFin}`
      );

      if (!response.ok) {
        throw new Error("Erreur lors du chargement des données");
      }

      const data: RapportCoordinationResponse = await response.json();

      if (data.success && data.data.coordinations) {
        setStatsCoordination(data.data.coordinations);

        // Extraire les informations de coordination
        const coordsData = data.data.coordinations.map((stat) => ({
          id: stat.coordinationId,
          nom: stat.coordinationNom,
        }));
        setCoordinations(coordsData);
      }

      // Si une coordination spécifique est sélectionnée, charger ses membres
      if (coordinationSelectionnee !== "toutes") {
        await chargerPerformanceMembres(
          coordinationSelectionnee,
          dateDebut,
          dateFin
        );
      }
    } catch (error) {
      console.error("Erreur chargement données:", error);
      toast.error("Erreur lors du chargement des données");
    } finally {
      setLoading(false);
    }
  }, [
    coordinationSelectionnee,
    chargerPerformanceMembres,
    getDateRange,
  ]);

  // Puis le useEffect
  useEffect(() => {
    chargerDonnees();
  }, [chargerDonnees]);

  const coordinationsFiltrees =
    coordinationSelectionnee === "toutes"
      ? statsCoordination
      : statsCoordination.filter(
          (coord) => coord.coordinationId === coordinationSelectionnee
        );

  const getPerformanceColor = (performance: number) => {
    if (performance >= 90) return "text-green-600 bg-green-50";
    if (performance >= 75) return "text-blue-600 bg-blue-50";
    if (performance >= 60) return "text-yellow-600 bg-yellow-50";
    return "text-red-600 bg-red-50";
  };

  const getStatutRetard = (retard: number) => {
    if (retard === 0) return "text-green-600 bg-green-50";
    if (retard <= 3) return "text-yellow-600 bg-yellow-50";
    return "text-red-600 bg-red-50";
  };

  const handleExportCoordination = async () => {
    try {
      const { dateDebut, dateFin } = getDateRange();
      const coordinationId =
        coordinationSelectionnee !== "toutes"
          ? coordinationSelectionnee
          : undefined;

      let url = `/api/courriers/export?dateDebut=${dateDebut}&dateFin=${dateFin}&type=coordination`;
      if (coordinationId) {
        url += `&coordinationId=${coordinationId}`;
      }

      const response = await fetch(url);
      if (!response.ok) throw new Error("Erreur export");

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = `rapport-coordination-${
        new Date().toISOString().split("T")[0]
      }.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(downloadUrl);

      toast.success("Rapport exporté avec succès");
    } catch (error) {
      console.error("Erreur export:", error);
      toast.error("Erreur lors de l'export");
    }
  };

  const handleVueDetaillee = (coordinationId: string) => {
    router.push(`/dashboard/rapports/coordination/${coordinationId}`);
  };

  const calculerTotaux = () => {
    return {
      totalMembres: coordinations.length,
      totalDossiersTraites: statsCoordination.reduce(
        (sum, coord) => sum + coord.dossiersTraites,
        0
      ),
      totalDossiersEnRetard: statsCoordination.reduce(
        (sum, coord) => sum + coord.dossiersEnRetard,
        0
      ),
      performanceMoyenne:
        statsCoordination.length > 0
          ? Math.round(
              statsCoordination.reduce(
                (sum, coord) => sum + coord.performance,
                0
              ) / statsCoordination.length
            )
          : 0,
    };
  };

  const totaux = calculerTotaux();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Chargement des rapports...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête de page */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => router.push("/dashboard/rapports")}
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Performance par Coordination
            </h1>
            <p className="text-gray-600 mt-1">
              Analyse managériale et suivi des équipes par coordination
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleExportCoordination}
            className="flex items-center space-x-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all duration-200"
          >
            <Download className="w-4 h-4" />
            <span className="font-medium">Exporter</span>
          </button>
        </div>
      </div>

      {/* Filtres et contrôles */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4">
            {/* Filtre coordination */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Coordination
              </label>
              <select
                value={coordinationSelectionnee}
                onChange={(e) => setCoordinationSelectionnee(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="toutes">Toutes les coordinations</option>
                {coordinations.map((coord) => (
                  <option key={coord.id} value={coord.id}>
                    {coord.nom}
                  </option>
                ))}
              </select>
            </div>

            {/* Période */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Période
              </label>
              <div className="flex space-x-1 bg-gray-100 rounded-lg p-1">
                {["semaine", "mois", "trimestre"].map((p) => (
                  <button
                    key={p}
                    onClick={() =>
                      setPeriode(p as "semaine" | "mois" | "trimestre")
                    }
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
          </div>

          <div className="flex items-center space-x-2 text-sm text-gray-500">
            <Calendar className="w-4 h-4" />
            <span>Données mises à jour en temps réel</span>
          </div>
        </div>

        {/* Totaux globaux */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="text-center p-6 bg-blue-50 rounded-2xl border border-blue-200">
            <div className="text-3xl font-bold text-blue-900">
              {totaux.totalMembres}
            </div>
            <div className="text-sm text-blue-700 mt-2">
              Coordinations Actives
            </div>
          </div>
          <div className="text-center p-6 bg-green-50 rounded-2xl border border-green-200">
            <div className="text-3xl font-bold text-green-900">
              {totaux.totalDossiersTraites}
            </div>
            <div className="text-sm text-green-700 mt-2">Dossiers Traités</div>
          </div>
          <div className="text-center p-6 bg-red-50 rounded-2xl border border-red-200">
            <div className="text-3xl font-bold text-red-900">
              {totaux.totalDossiersEnRetard}
            </div>
            <div className="text-sm text-red-700 mt-2">Dossiers en Retard</div>
          </div>
          <div className="text-center p-6 bg-purple-50 rounded-2xl border border-purple-200">
            <div className="text-3xl font-bold text-purple-900">
              {totaux.performanceMoyenne}%
            </div>
            <div className="text-sm text-purple-700 mt-2">
              Performance Moyenne
            </div>
          </div>
        </div>
      </div>

      {/* Tableau des coordinations */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="border-b border-gray-200 bg-gray-50 px-6 py-4">
          <h2 className="text-lg font-semibold text-gray-900">
            Performance des Coordinations
          </h2>
        </div>
        <div className="p-6">
          {coordinationsFiltrees.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              Aucune donnée disponible pour la période sélectionnée
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-gray-200">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Coordination
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Dossiers Totaux
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Dossiers Traités
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      En Retard
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Délai Moyen
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Performance
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {coordinationsFiltrees.map((coord) => (
                    <tr
                      key={coord.coordinationId}
                      className="hover:bg-gray-50 transition-colors duration-150"
                    >
                      {/* Coordination */}
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-blue-100 rounded-lg">
                            <Building className="w-4 h-4 text-blue-600" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">
                              {coord.coordinationNom}
                            </p>
                            <p className="text-sm text-gray-500">
                              {coord.tauxRespectDelais ||
                                Math.round(
                                  (coord.dossiersTraites /
                                    coord.totalDossiers) *
                                    100
                                )}
                              % traitement
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Dossiers Totaux */}
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-2">
                          <FileText className="w-4 h-4 text-gray-400" />
                          <span className="font-medium text-gray-900">
                            {coord.totalDossiers}
                          </span>
                        </div>
                      </td>

                      {/* Dossiers Traités */}
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-2">
                          <CheckCircle className="w-4 h-4 text-green-400" />
                          <span className="font-medium text-gray-900">
                            {coord.dossiersTraites}
                          </span>
                        </div>
                      </td>

                      {/* Dossiers en Retard */}
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatutRetard(
                            coord.dossiersEnRetard
                          )}`}
                        >
                          {coord.dossiersEnRetard > 0 ? (
                            <AlertTriangle className="w-3 h-3 mr-1" />
                          ) : (
                            <CheckCircle className="w-3 h-3 mr-1" />
                          )}
                          {coord.dossiersEnRetard}
                        </span>
                      </td>

                      {/* Délai Moyen */}
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-2 text-sm text-gray-600">
                          <Clock className="w-4 h-4" />
                          <span>{coord.delaiMoyen.toFixed(1)}h</span>
                        </div>
                      </td>

                      {/* Performance */}
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getPerformanceColor(
                            coord.performance
                          )}`}
                        >
                          <Target className="w-3 h-3 mr-1" />
                          {Math.round(coord.performance)}/100
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4">
                        <button
                          onClick={() =>
                            handleVueDetaillee(coord.coordinationId)
                          }
                          className="flex items-center space-x-2 px-3 py-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                          <span className="text-sm font-medium">Détails</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Performance détaillée des membres */}
      {coordinationSelectionnee !== "toutes" &&
        performanceMembres.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="border-b border-gray-200 bg-gray-50 px-6 py-4">
              <h2 className="text-lg font-semibold text-gray-900">
                Performance des Membres -{" "}
                {
                  coordinations.find((c) => c.id === coordinationSelectionnee)
                    ?.nom
                }
              </h2>
            </div>
            <div className="p-6">
              <div className="overflow-hidden rounded-xl border border-gray-200">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                        Membre
                      </th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                        Rôle
                      </th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                        Dossiers Assignés
                      </th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                        Dossiers Traités
                      </th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                        Performance
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {performanceMembres.map((membre) => (
                      <tr
                        key={membre.id}
                        className="hover:bg-gray-50 transition-colors duration-150"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center">
                              <span className="text-xs font-semibold text-white">
                                {membre.prenom?.charAt(0)}
                                {membre.nom.charAt(0)}
                              </span>
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">
                                {membre.prenom} {membre.nom}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">
                          {membre.role}
                        </td>
                        <td className="px-6 py-4 font-medium text-gray-900">
                          {membre.dossiersAssignes}
                        </td>
                        <td className="px-6 py-4 font-medium text-gray-900">
                          {membre.dossiersTraites}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getPerformanceColor(
                              membre.performance
                            )}`}
                          >
                            {Math.round(membre.performance)}/100
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

      {/* Insights et recommandations */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Insights de Performance
          </h3>
          <div className="space-y-3">
            {statsCoordination.length > 0 && (
              <>
                <div className="flex items-start space-x-3 p-3 bg-blue-50 rounded-lg">
                  <TrendingUp className="w-5 h-5 text-blue-600 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-blue-900">
                      Coordination la plus performante
                    </p>
                    <p className="text-sm text-blue-700">
                      {
                        statsCoordination.reduce((prev, current) =>
                          prev.performance > current.performance
                            ? prev
                            : current
                        ).coordinationNom
                      }{" "}
                      (
                      {Math.round(
                        statsCoordination.reduce((prev, current) =>
                          prev.performance > current.performance
                            ? prev
                            : current
                        ).performance
                      )}
                      %)
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-3 p-3 bg-yellow-50 rounded-lg">
                  <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-yellow-900">
                      Attention requise
                    </p>
                    <p className="text-sm text-yellow-700">
                      {
                        statsCoordination.filter(
                          (coord) => coord.dossiersEnRetard > 0
                        ).length
                      }
                      coordination(s) avec dossiers en retard
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Recommandations Managériales
          </h3>
          <div className="space-y-3">
            <div className="p-3 bg-gray-50 rounded-lg">
              <p className="text-sm font-medium text-gray-900 mb-1">
                Analyse des performances
              </p>
              <p className="text-sm text-gray-600">
                Examiner les facteurs influençant les délais de traitement par
                coordination
              </p>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg">
              <p className="text-sm font-medium text-gray-900 mb-1">
                Partage des bonnes pratiques
              </p>
              <p className="text-sm text-gray-600">
                Identifier et diffuser les méthodes des équipes les plus
                performantes
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
