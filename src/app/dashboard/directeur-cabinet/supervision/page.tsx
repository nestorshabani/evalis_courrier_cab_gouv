// src/app/dashboard/directeur-cabinet/supervision/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Clock,
  FileText,
  Building,
  Eye,
  Download,
  Search,
  BarChart3,
  Target,
  Zap,
} from "lucide-react";

interface PerformanceEquipe {
  id: string;
  nom: string;
  prenom: string;
  role: "CONSEILLER" | "CHARGE_ETUDES";
  coordination: {
    id: string;
    nom: string;
    couleur: string;
  };
  statistiques: {
    totalDossiers: number;
    dossiersEnCours: number;
    dossiersValides: number;
    dossiersEnRetard: number;
    tauxCompletion: number;
    delaiMoyenTraitement: number;
    satisfaction: number;
  };
  chargeTravail: number; // Pourcentage
  dernierDossierTraite?: string;
  statut: "ACTIF" | "ABSENT" | "EN_FORMATION";
}

interface PerformanceCoordination {
  id: string;
  nom: string;
  couleur: string;
  responsable: string;
  statistiques: {
    totalDossiers: number;
    dossiersEnAttente: number;
    dossiersEnCours: number;
    dossiersValides: number;
    dossiersEnRetard: number;
    tauxValidation: number;
    delaiMoyenTraitement: number;
  };
  membres: number;
  performanceMoyenne: number;
}

interface AlertesSupervision {
  id: string;
  type: "RETARD" | "CHARGE_ELEVEE" | "PERFORMANCE_BASSE" | "DOSSIER_BLOQUE";
  severite: "FAIBLE" | "MOYENNE" | "ELEVEE" | "CRITIQUE";
  titre: string;
  description: string;
  cible: string;
  dateDetection: string;
  actionRequise: boolean;
}

export default function SupervisionEquipesPage() {
  const router = useRouter();
  const [equipes, setEquipes] = useState<PerformanceEquipe[]>([]);
  const [coordinations, setCoordinations] = useState<PerformanceCoordination[]>(
    []
  );
  const [alertes, setAlertes] = useState<AlertesSupervision[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtreCoordination, setFiltreCoordination] =
    useState<string>("TOUTES");
  const [filtreRole, setFiltreRole] = useState<string>("TOUS");
  const [recherche, setRecherche] = useState("");

  useEffect(() => {
    chargerDonneesSupervision();
  }, []);

  const chargerDonneesSupervision = async () => {
    try {
      const token = localStorage.getItem("auth-token");
      const [equipesResponse, coordinationsResponse, alertesResponse] =
        await Promise.all([
          fetch("/api/supervision/equipes", {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch("/api/supervision/coordinations", {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch("/api/supervision/alertes", {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

      if (equipesResponse.ok) {
        const data = await equipesResponse.json();
        setEquipes(data.equipes || []);
      }

      if (coordinationsResponse.ok) {
        const data = await coordinationsResponse.json();
        setCoordinations(data.coordinations || []);
      }

      if (alertesResponse.ok) {
        const data = await alertesResponse.json();
        setAlertes(data.alertes || []);
      }
    } catch (error) {
      console.error("Erreur chargement supervision:", error);
      // Fallback sur des données de démonstration cohérentes
      setEquipes([]);
      setCoordinations([]);
      setAlertes([]);
    } finally {
      setLoading(false);
    }
  };

  const filtrerEquipes = (equipes || []).filter((membre) => {
    const correspondCoordination =
      filtreCoordination === "TOUTES" ||
      membre.coordination.id === filtreCoordination;
    const correspondRole = filtreRole === "TOUS" || membre.role === filtreRole;
    const correspondRecherche =
      membre.nom.toLowerCase().includes(recherche.toLowerCase()) ||
      membre.prenom.toLowerCase().includes(recherche.toLowerCase()) ||
      membre.coordination.nom.toLowerCase().includes(recherche.toLowerCase());

    return correspondCoordination && correspondRole && correspondRecherche;
  });

  const getCouleurPerformance = (performance: number) => {
    if (performance >= 80) return "text-green-600 bg-green-100";
    if (performance >= 60) return "text-yellow-600 bg-yellow-100";
    if (performance >= 40) return "text-orange-600 bg-orange-100";
    return "text-red-600 bg-red-100";
  };

  const getCouleurCharge = (charge: number) => {
    if (charge >= 90) return "text-red-600 bg-red-100";
    if (charge >= 70) return "text-orange-600 bg-orange-100";
    if (charge >= 50) return "text-yellow-600 bg-yellow-100";
    return "text-green-600 bg-green-100";
  };

  const getIconStatut = (statut: string) => {
    switch (statut) {
      case "ACTIF":
        return { icon: CheckCircle, color: "text-green-600 bg-green-100" };
      case "ABSENT":
        return { icon: Clock, color: "text-gray-600 bg-gray-100" };
      case "EN_FORMATION":
        return { icon: Zap, color: "text-blue-600 bg-blue-100" };
      default:
        return { icon: CheckCircle, color: "text-green-600 bg-green-100" };
    }
  };

  const getCouleurAlerte = (severite: string) => {
    switch (severite) {
      case "CRITIQUE":
        return "bg-red-50 border-red-200 text-red-800";
      case "ELEVEE":
        return "bg-orange-50 border-orange-200 text-orange-800";
      case "MOYENNE":
        return "bg-yellow-50 border-yellow-200 text-yellow-800";
      case "FAIBLE":
        return "bg-blue-50 border-blue-200 text-blue-800";
      default:
        return "bg-gray-50 border-gray-200 text-gray-800";
    }
  };

  const getIconAlerte = (type: string) => {
    switch (type) {
      case "RETARD":
        return Clock;
      case "CHARGE_ELEVEE":
        return TrendingUp;
      case "PERFORMANCE_BASSE":
        return AlertTriangle;
      case "DOSSIER_BLOQUE":
        return FileText;
      default:
        return AlertTriangle;
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Supervision des Équipes
            </h1>
            <p className="text-gray-600 mt-1">
              Chargement des données de performance...
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-gray-200 rounded-2xl p-6 animate-pulse">
              <div className="h-6 bg-gray-300 rounded mb-4 w-3/4"></div>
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
            Supervision des Équipes
          </h1>
          <p className="text-gray-600 mt-1">
            Tableaux de bord et indicateurs de performance des équipes
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <button className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors flex items-center space-x-2">
            <Download className="w-4 h-4" />
            <span>Exporter</span>
          </button>
          <button
            onClick={() =>
              router.push("/dashboard/directeur-cabinet/supervision/tableaux")
            }
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
          >
            <BarChart3 className="w-4 h-4" />
            <span>Tableaux détaillés</span>
          </button>
        </div>
      </div>

      {/* Alertes critiques */}
      {(alertes || []).filter(
        (a) => a.severite === "CRITIQUE" || a.severite === "ELEVEE"
      ).length > 0 && (
        <div className="bg-red-50 rounded-2xl border border-red-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-red-100 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-red-900">
                  Alertes prioritaires
                </h3>
                <p className="text-sm text-red-700">
                  {
                    (alertes || []).filter(
                      (a) =>
                        a.severite === "CRITIQUE" || a.severite === "ELEVEE"
                    ).length
                  }{" "}
                  alerte(s) nécessitent votre attention immédiate
                </p>
              </div>
            </div>
          </div>
          <div className="space-y-3">
            {(alertes || [])
              .filter(
                (a) => a.severite === "CRITIQUE" || a.severite === "ELEVEE"
              )
              .map((alerte) => {
                const Icon = getIconAlerte(alerte.type);
                return (
                  <div
                    key={alerte.id}
                    className={`p-4 rounded-lg border ${getCouleurAlerte(
                      alerte.severite
                    )}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <Icon className="w-4 h-4" />
                        <div>
                          <p className="font-semibold">{alerte.titre}</p>
                          <p className="text-sm opacity-90">
                            {alerte.description}
                          </p>
                        </div>
                      </div>
                      <div className="text-sm opacity-75">
                        {new Date(alerte.dateDetection).toLocaleDateString(
                          "fr-FR"
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* Vue d'ensemble des coordinations */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {(coordinations || []).map((coordination) => (
          <div
            key={coordination.id}
            className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: coordination.couleur || "#3B82F6" }}
                ></div>
                <h3 className="font-semibold text-gray-900">
                  {coordination.nom}
                </h3>
              </div>
              <span
                className={`px-2 py-1 rounded-full text-xs font-medium ${getCouleurPerformance(
                  coordination.performanceMoyenne
                )}`}
              >
                {coordination.performanceMoyenne}%
              </span>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Dossiers</span>
                <span className="font-medium">
                  {coordination.statistiques.totalDossiers}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">En cours</span>
                <span className="font-medium text-blue-600">
                  {coordination.statistiques.dossiersEnCours}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Validés</span>
                <span className="font-medium text-green-600">
                  {coordination.statistiques.dossiersValides}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">En retard</span>
                <span className="font-medium text-red-600">
                  {coordination.statistiques.dossiersEnRetard}
                </span>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-gray-100">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">
                  {coordination.membres} membre(s)
                </span>
                <button
                  onClick={() => setFiltreCoordination(coordination.id)}
                  className="text-blue-600 hover:text-blue-700 font-medium"
                >
                  Voir équipe
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Filtres et recherche équipes */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Rechercher un collaborateur..."
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          <select
            value={filtreCoordination}
            onChange={(e) => setFiltreCoordination(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="TOUTES">Toutes les coordinations</option>
            {(coordinations || []).map((coordination) => (
              <option key={coordination.id} value={coordination.id}>
                {coordination.nom}
              </option>
            ))}
          </select>

          <select
            value={filtreRole}
            onChange={(e) => setFiltreRole(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="TOUS">Tous les rôles</option>
            <option value="CONSEILLER">Conseillers</option>
            <option value="CHARGE_ETUDES">Chargés d&apos;études</option>
          </select>
        </div>

        {/* Liste des équipes */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {filtrerEquipes.length > 0 ? (
            filtrerEquipes.map((membre) => {
              const { icon: IconStatut, color: couleurStatut } = getIconStatut(
                membre.statut
              );

              return (
                <div
                  key={membre.id}
                  className="bg-white rounded-2xl border border-gray-200 p-6 hover:shadow-md transition-shadow"
                >
                  {/* En-tête membre */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-blue-800 rounded-full flex items-center justify-center shadow-md">
                        <span className="text-sm font-semibold text-white">
                          {membre.prenom.charAt(0)}
                          {membre.nom.charAt(0)}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900">
                          {membre.prenom} {membre.nom}
                        </h3>
                        <p className="text-sm text-gray-600 capitalize">
                          {membre.role.toLowerCase().replace("_", " ")}
                        </p>
                      </div>
                    </div>
                    <div className={`p-2 rounded-lg ${couleurStatut}`}>
                      <IconStatut className="w-4 h-4" />
                    </div>
                  </div>

                  {/* Coordination */}
                  <div className="flex items-center space-x-2 mb-4">
                    <Building className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-gray-600">
                      {membre.coordination.nom}
                    </span>
                  </div>

                  {/* Indicateurs de performance */}
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="text-center">
                      <div
                        className={`text-2xl font-bold ${getCouleurPerformance(
                          membre.statistiques.tauxCompletion
                        )}`}
                      >
                        {membre.statistiques.tauxCompletion}%
                      </div>
                      <div className="text-xs text-gray-600 mt-1">
                        Completion
                      </div>
                    </div>
                    <div className="text-center">
                      <div
                        className={`text-2xl font-bold ${getCouleurCharge(
                          membre.chargeTravail
                        )}`}
                      >
                        {membre.chargeTravail}%
                      </div>
                      <div className="text-xs text-gray-600 mt-1">Charge</div>
                    </div>
                  </div>

                  {/* Statistiques détaillées */}
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Dossiers traités</span>
                      <span className="font-medium">
                        {membre.statistiques.totalDossiers}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">En cours</span>
                      <span className="font-medium text-blue-600">
                        {membre.statistiques.dossiersEnCours}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Validés</span>
                      <span className="font-medium text-green-600">
                        {membre.statistiques.dossiersValides}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">En retard</span>
                      <span className="font-medium text-red-600">
                        {membre.statistiques.dossiersEnRetard}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Délai moyen</span>
                      <span className="font-medium">
                        {membre.statistiques.delaiMoyenTraitement}j
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <div className="flex space-x-2">
                      <button
                        onClick={() =>
                          router.push(
                            `/dashboard/directeur-cabinet/personnel/${membre.id}`
                          )
                        }
                        className="flex-1 px-3 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center space-x-1"
                      >
                        <Eye className="w-3 h-3" />
                        <span>Détails</span>
                      </button>
                      <button
                        onClick={() =>
                          router.push(
                            `/dashboard/directeur-cabinet/dossiers?assigneA=${membre.id}`
                          )
                        }
                        className="flex-1 px-3 py-2 border border-gray-300 text-gray-700 text-sm rounded-lg hover:bg-gray-50 transition-colors flex items-center justify-center space-x-1"
                      >
                        <FileText className="w-3 h-3" />
                        <span>Dossiers</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="col-span-full text-center py-12">
              <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Aucun collaborateur trouvé
              </h3>
              <p className="text-gray-600">
                Aucun membre d&apos;équipe ne correspond aux critères de
                recherche.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Résumé global */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-2xl border border-gray-200 p-6 text-center">
          <Users className="w-8 h-8 text-blue-600 mx-auto mb-2" />
          <div className="text-2xl font-bold text-gray-900">
            {(equipes || []).length}
          </div>
          <div className="text-sm text-gray-600">Collaborateurs actifs</div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 text-center">
          <FileText className="w-8 h-8 text-green-600 mx-auto mb-2" />
          <div className="text-2xl font-bold text-gray-900">
            {(equipes || []).reduce(
              (sum, membre) =>
                sum + (membre.statistiques?.dossiersValides || 0),
              0
            )}
          </div>
          <div className="text-sm text-gray-600">Dossiers validés</div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 text-center">
          <Clock className="w-8 h-8 text-red-600 mx-auto mb-2" />
          <div className="text-2xl font-bold text-gray-900">
            {(equipes || []).reduce(
              (sum, membre) =>
                sum + (membre.statistiques?.dossiersEnRetard || 0),
              0
            )}
          </div>
          <div className="text-sm text-gray-600">Dossiers en retard</div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 text-center">
          <Target className="w-8 h-8 text-purple-600 mx-auto mb-2" />
          <div className="text-2xl font-bold text-gray-900">
            {(equipes || []).length > 0
              ? Math.round(
                  (equipes || []).reduce(
                    (sum, membre) =>
                      sum + (membre.statistiques?.tauxCompletion || 0),
                    0
                  ) / (equipes || []).length
                )
              : 0}
            %
          </div>
          <div className="text-sm text-gray-600">Performance moyenne</div>
        </div>
      </div>
    </div>
  );
}
