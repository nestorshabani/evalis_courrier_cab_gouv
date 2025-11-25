// src/app/dashboard/rapports/sectoriel/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  TrendingUp,
  Building,
  Users,
  Download,
  Calendar,
  Target,
  BarChart3,
  Loader2,
  AlertTriangle,
  CheckCircle,
} from "lucide-react";
import { toast } from "sonner";

interface AnalyseSectorielle {
  statsParSecteur: Array<{
    typeExpediteur: string;
    _count: { _all: number };
    _avg: { delaiTraitementMax: number | null };
  }>;
  complexiteParSecteur: Array<{
    secteur: string;
    totalDossiers: number;
    delaiMoyenAttendu: number | null;
    consultationsMoyennes: number;
    complexite: string;
  }>;
  recommandations: Record<string, Record<string, number>>;
}

interface Tendances {
  volumeParSecteur: Array<{
    typeExpediteur: string;
    _count: { _all: number };
  }>;
  evolutionDelais: Array<{
    mois: string;
    delaiMoyen: number;
  }>;
  tendanceGlobale: string;
}

interface ImpactEconomique {
  decisionsApprobation: number;
  decisionsRejet: number;
  demandesComplements: number;
  efficaciteDecisionnelle: number;
}

interface RecommandationStrategique {
  type: string;
  priorite: string;
  titre: string;
  description: string;
  action: string;
}

interface IndicateurMacro {
  volumeTotal: number;
  tauxTraitement: number;
  tauxNumerisation: number;
  productiviteMoyenne: number;
}

// ✅ CORRECTION : Interface mise à jour avec la propriété error
interface RapportSectorielResponse {
  success: boolean;
  data?: {
    periode: {
      dateDebut: string;
      dateFin: string;
    };
    secteur: string;
    analysesSectorielles: AnalyseSectorielle;
    tendances: Tendances;
    impactEconomique: ImpactEconomique;
    recommandationsStrategiques: RecommandationStrategique[];
    indicateursMacro: IndicateurMacro;
  };
  error?: string; // ✅ Ajout de la propriété error optionnelle
}

export default function RapportsSectorielPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [rapport, setRapport] = useState<
    RapportSectorielResponse["data"] | null
  >(null);
  const [secteurSelectionne, setSecteurSelectionne] = useState<string>("tous");
  const [periode, setPeriode] = useState<"30j" | "90j" | "annee">("90j");

  // Charger les données du rapport sectoriel
  const chargerRapport = useCallback(async () => {
    try {
      setLoading(true);

      // Calcul des dates selon la période
      const now = new Date();
      const dateDebut = new Date();

      switch (periode) {
        case "30j":
          dateDebut.setDate(now.getDate() - 30);
          break;
        case "90j":
          dateDebut.setDate(now.getDate() - 90);
          break;
        case "annee":
          dateDebut.setFullYear(now.getFullYear() - 1);
          break;
      }

      const params = new URLSearchParams({
        dateDebut: dateDebut.toISOString().split("T")[0],
        dateFin: now.toISOString().split("T")[0],
        ...(secteurSelectionne !== "tous" && { secteur: secteurSelectionne }),
      });

      const response = await fetch(`/api/rapports/sectoriel?${params}`);

      if (!response.ok) {
        throw new Error(`Erreur HTTP: ${response.status}`);
      }

      const data: RapportSectorielResponse = await response.json();

      // ✅ CORRECTION : Gestion améliorée de la réponse
      if (data.success && data.data) {
        setRapport(data.data);
      } else {
        // ✅ Utilisation sécurisée de data.error
        const errorMessage =
          data.error || "Erreur inconnue lors du chargement du rapport";
        throw new Error(errorMessage);
      }
    } catch (error) {
      console.error("Erreur chargement rapport sectoriel:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Erreur lors du chargement du rapport sectoriel"
      );
    } finally {
      setLoading(false);
    }
  }, [secteurSelectionne, periode]);

  const telechargerRapport = async () => {
    try {
      const response = await fetch("/api/rapports/sectoriel");
      if (!response.ok) throw new Error("Erreur téléchargement");

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = `rapport-sectoriel-${
        new Date().toISOString().split("T")[0]
      }.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(downloadUrl);

      toast.success("Rapport sectoriel téléchargé avec succès");
    } catch (error) {
      console.error("Erreur téléchargement:", error);
      toast.error("Erreur lors du téléchargement");
    }
  };

  const getSecteursDisponibles = () => {
    if (!rapport?.analysesSectorielles?.statsParSecteur) {
      return [];
    }
    return rapport.analysesSectorielles.statsParSecteur.map(
      (s) => s.typeExpediteur
    );
  };

  const getPrioriteColor = (priorite: string) => {
    switch (priorite) {
      case "HAUTE":
        return "text-red-600 bg-red-50 border-red-200";
      case "MOYENNE":
        return "text-yellow-600 bg-yellow-50 border-yellow-200";
      case "BASSE":
        return "text-blue-600 bg-blue-50 border-blue-200";
      default:
        return "text-gray-600 bg-gray-50 border-gray-200";
    }
  };

  const getComplexiteColor = (complexite: string) => {
    switch (complexite) {
      case "Élevée":
        return "text-red-600 bg-red-50";
      case "Moyenne":
        return "text-yellow-600 bg-yellow-50";
      case "Faible":
        return "text-green-600 bg-green-50";
      default:
        return "text-gray-600 bg-gray-50";
    }
  };

  const getTendanceColor = (tendance: string) => {
    switch (tendance) {
      case "POSITIVE":
        return "text-green-600 bg-green-50";
      case "NEGATIVE":
        return "text-red-600 bg-red-50";
      default:
        return "text-gray-600 bg-gray-50";
    }
  };

  const formatTaux = (taux: number): string => {
    return `${Math.round(taux)}%`;
  };

  const formatDelai = (delai: number | null): string => {
    if (!delai) return "N/A";
    return `${Math.round(delai)}j`;
  };

  useEffect(() => {
    chargerRapport();
  }, [chargerRapport]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Chargement du rapport sectoriel...</p>
        </div>
      </div>
    );
  }

  if (!rapport) {
    return (
      <div className="text-center py-8">
        <AlertTriangle className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
        <p className="text-gray-600">
          Aucune donnée disponible pour la période sélectionnée
        </p>
        <button
          onClick={chargerRapport}
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Réessayer
        </button>
      </div>
    );
  }

  const secteurs = getSecteursDisponibles();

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
              Rapports Sectoriels Économiques
            </h1>
            <p className="text-gray-600 mt-1">
              Analyse économique et impact des décisions par secteur
            </p>
            <p className="text-sm text-gray-500 mt-1">
              Période:{" "}
              {new Date(rapport.periode.dateDebut).toLocaleDateString("fr-FR")}{" "}
              - {new Date(rapport.periode.dateFin).toLocaleDateString("fr-FR")}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={telechargerRapport}
            className="flex items-center space-x-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all duration-200"
          >
            <Download className="w-4 h-4" />
            <span className="font-medium">Exporter</span>
          </button>
        </div>
      </div>

      {/* Indicateurs macroéconomiques */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900">
            Indicateurs Macroéconomiques
          </h2>
          <div className="flex items-center space-x-2 text-sm text-gray-500">
            <Calendar className="w-4 h-4" />
            <span>Données consolidées</span>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-6 bg-blue-50 rounded-2xl border border-blue-200">
            <BarChart3 className="w-8 h-8 text-blue-600 mx-auto mb-3" />
            <div className="text-2xl font-bold text-blue-900">
              {rapport.indicateursMacro.volumeTotal}
            </div>
            <div className="text-sm text-blue-700 mt-2">Dossiers Totaux</div>
          </div>

          <div className="text-center p-6 bg-green-50 rounded-2xl border border-green-200">
            <CheckCircle className="w-8 h-8 text-green-600 mx-auto mb-3" />
            <div className="text-2xl font-bold text-green-900">
              {formatTaux(rapport.indicateursMacro.tauxTraitement)}
            </div>
            <div className="text-sm text-green-700 mt-2">
              Taux de Traitement
            </div>
          </div>

          <div className="text-center p-6 bg-purple-50 rounded-2xl border border-purple-200">
            <TrendingUp className="w-8 h-8 text-purple-600 mx-auto mb-3" />
            <div className="text-2xl font-bold text-purple-900">
              {formatTaux(rapport.indicateursMacro.tauxNumerisation)}
            </div>
            <div className="text-sm text-purple-700 mt-2">
              Taux Numérisation
            </div>
          </div>

          <div className="text-center p-6 bg-orange-50 rounded-2xl border border-orange-200">
            <Users className="w-8 h-8 text-orange-600 mx-auto mb-3" />
            <div className="text-2xl font-bold text-orange-900">
              {Math.round(rapport.indicateursMacro.productiviteMoyenne)}
            </div>
            <div className="text-sm text-orange-700 mt-2">
              Productivité Moyenne
            </div>
          </div>
        </div>
      </div>

      {/* Filtres et contrôles */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4">
            {/* Filtre secteur */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Secteur Économique
              </label>
              <select
                value={secteurSelectionne}
                onChange={(e) => setSecteurSelectionne(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="tous">Tous les secteurs</option>
                {secteurs.map((secteur) => (
                  <option key={secteur} value={secteur}>
                    {secteur}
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
                {["30j", "90j", "annee"].map((p) => (
                  <button
                    key={p}
                    onClick={() => setPeriode(p as "30j" | "90j" | "annee")}
                    className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${
                      periode === p
                        ? "bg-white text-gray-900 shadow-sm"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    {p === "30j"
                      ? "30 jours"
                      : p === "90j"
                      ? "90 jours"
                      : "Année"}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Impact économique des décisions */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="text-center p-4 bg-green-50 rounded-xl border border-green-200">
            <CheckCircle className="w-6 h-6 text-green-600 mx-auto mb-2" />
            <div className="text-lg font-bold text-green-900">
              {rapport.impactEconomique.decisionsApprobation}
            </div>
            <div className="text-xs text-green-700">
              Décisions d'Approbation
            </div>
          </div>
          <div className="text-center p-4 bg-red-50 rounded-xl border border-red-200">
            <AlertTriangle className="w-6 h-6 text-red-600 mx-auto mb-2" />
            <div className="text-lg font-bold text-red-900">
              {rapport.impactEconomique.decisionsRejet}
            </div>
            <div className="text-xs text-red-700">Décisions de Rejet</div>
          </div>
          <div className="text-center p-4 bg-yellow-50 rounded-xl border border-yellow-200">
            <Target className="w-6 h-6 text-yellow-600 mx-auto mb-2" />
            <div className="text-lg font-bold text-yellow-900">
              {rapport.impactEconomique.demandesComplements}
            </div>
            <div className="text-xs text-yellow-700">Demandes Compléments</div>
          </div>
          <div className="text-center p-4 bg-blue-50 rounded-xl border border-blue-200">
            <TrendingUp className="w-6 h-6 text-blue-600 mx-auto mb-2" />
            <div className="text-lg font-bold text-blue-900">
              {formatTaux(rapport.impactEconomique.efficaciteDecisionnelle)}
            </div>
            <div className="text-xs text-blue-700">
              Efficacité Décisionnelle
            </div>
          </div>
        </div>
      </div>

      {/* Le reste du code reste identique... */}
      {/* Analyses sectorielles */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="border-b border-gray-200 bg-gray-50 px-6 py-4">
          <h2 className="text-lg font-semibold text-gray-900">
            Analyses par Secteur Économique
          </h2>
        </div>
        <div className="p-6">
          {!rapport.analysesSectorielles?.complexiteParSecteur?.length ? (
            <div className="text-center py-8 text-gray-500">
              <p>Aucune donnée sectorielle disponible</p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-gray-200">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Secteur
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Dossiers
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Délai Moyen Attendu
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Consultations Moyennes
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Complexité
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {rapport.analysesSectorielles.complexiteParSecteur.map(
                    (secteur) => (
                      <tr
                        key={secteur.secteur}
                        className="hover:bg-gray-50 transition-colors duration-150"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-3">
                            <div className="p-2 bg-blue-100 rounded-lg">
                              <Building className="w-4 h-4 text-blue-600" />
                            </div>
                            <span className="font-medium text-gray-900">
                              {secteur.secteur}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 font-medium text-gray-900">
                          {secteur.totalDossiers}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">
                          {formatDelai(secteur.delaiMoyenAttendu)}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">
                          {secteur.consultationsMoyennes.toFixed(1)}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getComplexiteColor(
                              secteur.complexite
                            )}`}
                          >
                            {secteur.complexite}
                          </span>
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Tendances et évolutions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center space-x-2">
            <TrendingUp className="w-5 h-5 text-blue-500" />
            <span>Tendances Globales</span>
          </h3>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <span className="text-sm font-medium text-gray-900">
                Tendance globale
              </span>
              <span
                className={`px-3 py-1 rounded-full text-sm font-medium ${getTendanceColor(
                  rapport.tendances.tendanceGlobale
                )}`}
              >
                {rapport.tendances.tendanceGlobale === "POSITIVE"
                  ? "Positive ↗"
                  : rapport.tendances.tendanceGlobale === "NEGATIVE"
                  ? "Négative ↘"
                  : "Stable →"}
              </span>
            </div>

            <div>
              <h4 className="text-sm font-medium text-gray-900 mb-2">
                Volume par secteur
              </h4>
              <div className="space-y-2">
                {rapport.tendances.volumeParSecteur?.map((secteur) => (
                  <div
                    key={secteur.typeExpediteur}
                    className="flex items-center justify-between"
                  >
                    <span className="text-sm text-gray-600">
                      {secteur.typeExpediteur}
                    </span>
                    <span className="font-medium text-gray-900">
                      {secteur._count._all}
                    </span>
                  </div>
                )) || <p className="text-gray-500 text-sm">Aucune donnée</p>}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center space-x-2">
            <BarChart3 className="w-5 h-5 text-green-500" />
            <span>Évolution des Délais</span>
          </h3>

          {!rapport.tendances.evolutionDelais?.length ? (
            <div className="text-center py-8 text-gray-500">
              <p>Aucune donnée d'évolution disponible</p>
            </div>
          ) : (
            <div className="space-y-3">
              {rapport.tendances.evolutionDelais.slice(-5).map((delai) => (
                <div
                  key={delai.mois}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <span className="text-sm text-gray-600">
                    {new Date(delai.mois + "-01").toLocaleDateString("fr-FR", {
                      month: "long",
                      year: "numeric",
                    })}
                  </span>
                  <span className="font-medium text-gray-900">
                    {delai.delaiMoyen}j
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recommandations stratégiques */}
      {rapport.recommandationsStrategiques?.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center space-x-2">
            <Target className="w-5 h-5 text-orange-500" />
            <span>Recommandations Stratégiques</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {rapport.recommandationsStrategiques.map(
              (recommandation, index) => (
                <div
                  key={index}
                  className={`p-4 rounded-xl border ${getPrioriteColor(
                    recommandation.priorite
                  )}`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <h4 className="font-medium text-gray-900">
                      {recommandation.titre}
                    </h4>
                    <span className="text-xs font-medium px-2 py-1 bg-white rounded-full">
                      {recommandation.priorite}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">
                    {recommandation.description}
                  </p>
                  <p className="text-sm font-medium text-gray-900">
                    Action: {recommandation.action}
                  </p>
                </div>
              )
            )}
          </div>
        </div>
      )}

      {/* Répartition des recommandations par secteur */}
      {rapport.analysesSectorielles?.recommandations && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Répartition des Recommandations par Secteur
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(rapport.analysesSectorielles.recommandations).map(
              ([secteur, recommandations]) => (
                <div key={secteur} className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-3">{secteur}</h4>
                  <div className="space-y-2">
                    {Object.entries(recommandations).map(([type, count]) => (
                      <div
                        key={type}
                        className="flex items-center justify-between text-sm"
                      >
                        <span className="text-gray-600 capitalize">
                          {type.toLowerCase().replace(/_/g, " ")}
                        </span>
                        <span className="font-medium text-gray-900">
                          {count}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}
