// src/app/dashboard/directeur-cabinet/coordonnations/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Building,
  Users,
  FileText,
  Eye,
  Search,
  Mail,
  Phone,
  UserCheck,
  BarChart3,
  Target,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/hooks/useApi";
import { useRequireAuth } from "@/hooks/useRequireAuth";

interface Coordination {
  id: string;
  nom: string;
  description: string;
  responsable: string;
  email?: string;
  telephone?: string;
  nombreMembres: number;
  dossiersActifs: number;
  performance: number;
  dateCreation: string;
  estActive: boolean;
  couleur?: string;
}

export default function CoordinationsPageDC() {
  const router = useRouter();
  const { apiCall } = useApi();
  const { isLoading: authLoading, isAuthenticated, user } = useRequireAuth();

  const [coordinations, setCoordinations] = useState<Coordination[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filtreActif, setFiltreActif] = useState<string>("tous");

  // Chargement des données
  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (!isAuthenticated) {
      return;
    }

    const loadCoordinations = async () => {
      try {
        setIsLoading(true);
        console.log(
          "🔄 Chargement des coordinations pour Directeur Cabinet:",
          user?.email
        );

        const response = await apiCall("/api/coordinations");

        if (response.success && Array.isArray(response.data)) {
          setCoordinations(response.data as Coordination[]);
        } else {
          throw new Error(response.error || "Format de données invalide");
        }
      } catch (error) {
        console.error("Erreur chargement coordinations:", error);
        toast.error("Erreur lors du chargement des coordinations");
        setCoordinations(getCoordinationsMock());
      } finally {
        setIsLoading(false);
      }
    };

    loadCoordinations();
  }, [apiCall, authLoading, isAuthenticated, user]);

  const coordinationsFiltrees = coordinations.filter((coordination) => {
    const matchesSearch =
      coordination.nom.toLowerCase().includes(searchTerm.toLowerCase()) ||
      coordination.responsable
        ?.toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      coordination.description.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesFiltre =
      filtreActif === "tous" ||
      (filtreActif === "actifs" && coordination.estActive) ||
      (filtreActif === "inactifs" && !coordination.estActive);

    return matchesSearch && matchesFiltre;
  });

  const getPerformanceColor = (performance: number) => {
    if (performance >= 90) return "text-green-600 bg-green-50";
    if (performance >= 75) return "text-blue-600 bg-blue-50";
    if (performance >= 60) return "text-yellow-600 bg-yellow-50";
    return "text-red-600 bg-red-50";
  };

  const statsGlobales = {
    totalCoords: coordinations.length,
    totalMembres: coordinations.reduce(
      (sum, coord) => sum + coord.nombreMembres,
      0
    ),
    totalDossiers: coordinations.reduce(
      (sum, coord) => sum + coord.dossiersActifs,
      0
    ),
    performanceMoyenne:
      coordinations.length > 0
        ? Math.round(
            coordinations.reduce((sum, coord) => sum + coord.performance, 0) /
              coordinations.length
          )
        : 0,
  };

  // Actions limitées pour Directeur de Cabinet
  const handleVoirDetails = (coordination: Coordination) => {
    router.push(
      `/dashboard/directeur-cabinet/coordonnations/${coordination.id}`
    );
  };

  const handleVoirPerformance = (coordination: Coordination) => {
    toast.info(`Analyse des performances de ${coordination.nom}`);
    router.push(
      `/dashboard/directeur-cabinet/coordonnations/${coordination.id}/performance`
    );
  };

  // Données mockées de fallback
  const getCoordinationsMock = (): Coordination[] => [
    {
      id: "coord_1",
      nom: "Cabinet du Gouverneur",
      description: "Direction générale et supervision du cabinet provincial",
      responsable: "Gouverneur Province",
      email: "gouverneur@maniema.cd",
      telephone: "+243 97 000 0001",
      nombreMembres: 1,
      dossiersActifs: 3,
      performance: 92,
      dateCreation: "2024-01-01",
      estActive: true,
    },
    {
      id: "coord_2",
      nom: "Coordination Finances",
      description: "Gestion des ressources financières et budgétaires",
      responsable: "Ministre des Finances",
      email: "finances@maniema.cd",
      telephone: "+243 97 000 0002",
      nombreMembres: 8,
      dossiersActifs: 15,
      performance: 85,
      dateCreation: "2024-01-01",
      estActive: true,
      couleur: "#10B981",
    },
    {
      id: "coord_3",
      nom: "Coordination Administrative",
      description: "Gestion administrative et ressources humaines",
      responsable: "Directeur Administratif",
      email: "admin@maniema.cd",
      telephone: "+243 97 000 0003",
      nombreMembres: 12,
      dossiersActifs: 24,
      performance: 78,
      dateCreation: "2024-01-01",
      estActive: true,
      couleur: "#F59E0B",
    },
    {
      id: "coord_4",
      nom: "Coordination Développement Économique",
      description: "Promotion du développement économique provincial",
      responsable: "Conseiller Économique",
      email: "developpement@maniema.cd",
      telephone: "+243 97 000 0004",
      nombreMembres: 6,
      dossiersActifs: 18,
      performance: 88,
      dateCreation: "2024-01-01",
      estActive: true,
      couleur: "#8B5CF6",
    },
  ];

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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement des coordinations...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête adapté Directeur de Cabinet */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Supervision des Coordinations
          </h1>
          <p className="text-gray-600 mt-1">
            Supervision et suivi des départements administratifs du cabinet
          </p>
        </div>

        {/* Actions de supervision plutôt que création */}
        <div className="flex items-center space-x-3">
          <button
            onClick={() => router.push("/dashboard/directeur-cabinet/rapports")}
            className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-all duration-200 shadow-sm hover:shadow-md"
          >
            <TrendingUp className="w-4 h-4" />
            <span className="font-medium">Rapports Performance</span>
          </button>
        </div>
      </div>

      {/* Statistiques globales de supervision */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium">
                Coordonnations
              </p>
              <p className="text-3xl font-bold mt-1">
                {statsGlobales.totalCoords}
              </p>
              <p className="text-blue-100 text-xs mt-2">Départements actifs</p>
            </div>
            <div className="p-3 bg-blue-400 rounded-xl">
              <Building className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm font-medium">Équipes</p>
              <p className="text-3xl font-bold mt-1">
                {statsGlobales.totalMembres}
              </p>
              <p className="text-green-100 text-xs mt-2">Collaborateurs</p>
            </div>
            <div className="p-3 bg-green-400 rounded-xl">
              <Users className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm font-medium">
                Dossiers Actifs
              </p>
              <p className="text-3xl font-bold mt-1">
                {statsGlobales.totalDossiers}
              </p>
              <p className="text-purple-100 text-xs mt-2">En traitement</p>
            </div>
            <div className="p-3 bg-purple-400 rounded-xl">
              <FileText className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-orange-100 text-sm font-medium">Performance</p>
              <p className="text-3xl font-bold mt-1">
                {statsGlobales.performanceMoyenne}%
              </p>
              <p className="text-orange-100 text-xs mt-2">Moyenne générale</p>
            </div>
            <div className="p-3 bg-orange-400 rounded-xl">
              <Target className="w-6 h-6" />
            </div>
          </div>
        </div>
      </div>

      {/* Barre de contrôle */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          {/* Recherche */}
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="text"
                placeholder="Rechercher une coordination..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Filtres */}
          <div className="flex items-center space-x-4">
            <select
              value={filtreActif}
              onChange={(e) => setFiltreActif(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="tous">Toutes les coordinations</option>
              <option value="actifs">Coordonnations actives</option>
              <option value="inactifs">Coordonnations inactives</option>
            </select>
          </div>
        </div>

        {/* Grille des coordinations */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {coordinationsFiltrees.map((coordination) => (
            <div
              key={coordination.id}
              className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow duration-200 group"
            >
              {/* En-tête de la coordination */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div
                    className="p-2 rounded-lg"
                    style={{
                      backgroundColor: coordination.couleur
                        ? `${coordination.couleur}20`
                        : "#EFF6FF",
                      color: coordination.couleur || "#3B82F6",
                    }}
                  >
                    <Building className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">
                      {coordination.nom}
                    </h3>
                    {coordination.estActive ? (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        <UserCheck className="w-3 h-3 mr-1" />
                        Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                        Inactive
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Description */}
              <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                {coordination.description}
              </p>

              {/* Responsable et contact */}
              <div className="space-y-2 mb-4">
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                  <Users className="w-4 h-4" />
                  <span className="font-medium">
                    {coordination.responsable || "Non assigné"}
                  </span>
                </div>
                {coordination.email && (
                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                    <Mail className="w-4 h-4" />
                    <span>{coordination.email}</span>
                  </div>
                )}
                {coordination.telephone && (
                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                    <Phone className="w-4 h-4" />
                    <span>{coordination.telephone}</span>
                  </div>
                )}
              </div>

              {/* Métriques */}
              <div className="grid grid-cols-3 gap-2 mb-4">
                <div className="text-center p-2 bg-gray-50 rounded-lg">
                  <div className="text-sm font-semibold text-gray-900">
                    {coordination.nombreMembres}
                  </div>
                  <div className="text-xs text-gray-500">Membres</div>
                </div>
                <div className="text-center p-2 bg-gray-50 rounded-lg">
                  <div className="text-sm font-semibold text-gray-900">
                    {coordination.dossiersActifs}
                  </div>
                  <div className="text-xs text-gray-500">Dossiers</div>
                </div>
                <div className="text-center p-2 bg-gray-50 rounded-lg">
                  <div className="text-sm font-semibold text-gray-900">
                    {coordination.performance}%
                  </div>
                  <div className="text-xs text-gray-500">Perf.</div>
                </div>
              </div>

              {/* Performance */}
              <div className="mb-4">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-gray-600">Performance</span>
                  <span
                    className={`text-xs font-medium ${
                      getPerformanceColor(coordination.performance).split(
                        " "
                      )[0]
                    }`}
                  >
                    {coordination.performance >= 90
                      ? "Excellent"
                      : coordination.performance >= 75
                      ? "Bon"
                      : coordination.performance >= 60
                      ? "Moyen"
                      : "À améliorer"}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${
                      coordination.performance >= 90
                        ? "bg-green-500"
                        : coordination.performance >= 75
                        ? "bg-blue-500"
                        : coordination.performance >= 60
                        ? "bg-yellow-500"
                        : "bg-red-500"
                    }`}
                    style={{ width: `${coordination.performance}%` }}
                  />
                </div>
              </div>

              {/* Actions - Limitées pour DC */}
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handleVoirDetails(coordination)}
                  className="flex-1 bg-blue-600 text-white py-2 px-3 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors flex items-center justify-center space-x-2"
                >
                  <Eye className="w-4 h-4" />
                  <span>Superviser</span>
                </button>
                <button
                  onClick={() => handleVoirPerformance(coordination)}
                  className="flex items-center justify-center w-10 h-10 border border-gray-300 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors"
                  title="Analyser les performances"
                >
                  <BarChart3 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* État vide */}
        {coordinationsFiltrees.length === 0 && (
          <div className="text-center py-12">
            <Building className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">Aucune coordination trouvée</p>
            <p className="text-gray-400 text-sm mt-1">
              Aucun résultat ne correspond à vos critères de recherche
            </p>
          </div>
        )}
      </div>

      {/* Informations de supervision */}
      <div className="bg-blue-50 rounded-2xl border border-blue-200 p-6">
        <div className="flex items-start space-x-3">
          <div className="p-2 bg-blue-100 rounded-lg">
            <Target className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-blue-900 mb-2">
              Supervision des Départements
            </h3>
            <div className="text-sm text-blue-700 space-y-1">
              <p>• Suivi des performances par coordination</p>
              <p>• Analyse de la charge de travail des équipes</p>
              <p>• Optimisation des ressources humaines</p>
              <p>• Rapports de performance mensuels</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
