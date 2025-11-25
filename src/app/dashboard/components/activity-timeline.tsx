// src/app/dashboard/components/activity-timeline.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import {
  User,
  FileText,
  CheckCircle,
  XCircle,
  Edit,
  Shield,
  Search,
  Calendar,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";

// TYPES CONFORMES AU MODÈLE JournalAudit DE NOTRE SCHÉMA PRISMA
interface AuditEntry {
  id: string;
  action: string;
  entite: string;
  entiteId?: string;
  details: {
    utilisateur?: string;
    dossierNumero?: string;
    documentType?: string;
    ancienneValeur?: string;
    nouvelleValeur?: string;
    ipAddress?: string;
    userAgent?: string;
  };
  utilisateur: {
    id: string;
    nom: string;
    prenom: string | null;
    role: string;
  };
  dateCreation: string;
  adresseIP?: string;
}

interface AuditStats {
  totalActivites: number;
  totalConnexions: number;
  totalModifications: number;
  utilisateursActifs: number;
}

interface ActivityTimelineProps {
  className?: string;
}

export default function ActivityTimeline({ className }: ActivityTimelineProps) {
  const [activities, setActivities] = useState<AuditEntry[]>([]);
  const [statistiques, setStatistiques] = useState<AuditStats>({
    totalActivites: 0,
    totalConnexions: 0,
    totalModifications: 0,
    utilisateursActifs: 0,
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [filterAction, setFilterAction] = useState<string>("TOUT");
  const [filterEntite] = useState<string>("TOUT");
  const [dateRange, setDateRange] = useState<"24h" | "7j" | "30j" | "90j">(
    "7j"
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchActivities = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        periode: dateRange,
        ...(filterAction !== "TOUT" && { action: filterAction }),
        ...(filterEntite !== "TOUT" && { entite: filterEntite }),
        ...(searchTerm && { search: searchTerm }),
      });

      const response = await fetch(`/api/audit/activites?${params}`);

      if (!response.ok) {
        throw new Error(`Erreur ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      setActivities(data.activites);
      setStatistiques(data.statistiques);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setLoading(false);
    }
  }, [dateRange, filterAction, filterEntite, searchTerm]);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  // FILTRAGE CLIENT SUPPLEMENTAIRE
  const filteredActivities = activities.filter((activity) => {
    const matchesSearch =
      searchTerm === "" ||
      activity.utilisateur.nom
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      (activity.utilisateur.prenom &&
        activity.utilisateur.prenom
          .toLowerCase()
          .includes(searchTerm.toLowerCase())) ||
      activity.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (activity.details.dossierNumero &&
        activity.details.dossierNumero
          .toLowerCase()
          .includes(searchTerm.toLowerCase()));

    const matchesAction =
      filterAction === "TOUT" || activity.action === filterAction;
    const matchesEntite =
      filterEntite === "TOUT" || activity.entite === filterEntite;

    return matchesSearch && matchesAction && matchesEntite;
  });

  const getActionConfig = (action: string) => {
    const configs: Record<
      string,
      {
        icon: React.ComponentType<{ className?: string }>;
        color: string;
        label: string;
      }
    > = {
      CONNEXION: {
        icon: User,
        color: "text-green-600 bg-green-50",
        label: "Connexion",
      },
      CONNEXION_REUSSIE: {
        icon: User,
        color: "text-green-600 bg-green-50",
        label: "Connexion",
      },
      DECONNEXION: {
        icon: User,
        color: "text-gray-600 bg-gray-50",
        label: "Déconnexion",
      },
      CREATION_DOSSIER: {
        icon: FileText,
        color: "text-blue-600 bg-blue-50",
        label: "Création dossier",
      },
      MODIFICATION_DOSSIER: {
        icon: Edit,
        color: "text-yellow-600 bg-yellow-50",
        label: "Modification dossier",
      },
      ATTRIBUTION_DOSSIER: {
        icon: User,
        color: "text-purple-600 bg-purple-50",
        label: "Attribution dossier",
      },
      VALIDATION_DOSSIER: {
        icon: CheckCircle,
        color: "text-green-600 bg-green-50",
        label: "Validation dossier",
      },
      REJET_DOSSIER: {
        icon: XCircle,
        color: "text-red-600 bg-red-50",
        label: "Rejet dossier",
      },
      UPLOAD_DOCUMENT: {
        icon: FileText,
        color: "text-indigo-600 bg-indigo-50",
        label: "Upload document",
      },
      SUPPRESSION: {
        icon: XCircle,
        color: "text-red-600 bg-red-50",
        label: "Suppression",
      },
      MODIFICATION_PARAMETRES: {
        icon: Shield,
        color: "text-orange-600 bg-orange-50",
        label: "Modification paramètres",
      },
    };

    return (
      configs[action] || {
        icon: Shield,
        color: "text-gray-600 bg-gray-50",
        label: action,
      }
    );
  };

  const getEntiteConfig = (entite: string) => {
    const configs: Record<string, { color: string; label: string }> = {
      UTILISATEUR: { color: "bg-blue-100 text-blue-800", label: "Utilisateur" },
      DOSSIER: { color: "bg-green-100 text-green-800", label: "Dossier" },
      DOCUMENT: { color: "bg-purple-100 text-purple-800", label: "Document" },
      SYSTEME: { color: "bg-gray-100 text-gray-800", label: "Système" },
      COURRIER: { color: "bg-orange-100 text-orange-800", label: "Courrier" },
      COORDINATION: {
        color: "bg-cyan-100 text-cyan-800",
        label: "Coordination",
      },
    };

    return (
      configs[entite] || {
        color: "bg-gray-100 text-gray-800",
        label: entite,
      }
    );
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return "À l'instant";
    if (diffMins < 60) return `Il y a ${diffMins} min`;
    if (diffHours < 24) return `Il y a ${diffHours} h`;
    if (diffDays === 1) return "Hier";
    if (diffDays < 7) return `Il y a ${diffDays} j`;

    return date.toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (error) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="text-center text-red-600 py-8">
          <AlertTriangle className="w-12 h-12 mx-auto mb-4" />
          <p>Erreur lors du chargement des activités</p>
          <p className="text-sm text-gray-600 mb-4">{error}</p>
          <button
            onClick={fetchActivities}
            className="mt-4 px-4 py-2 bg-red-100 text-red-700 rounded-xl hover:bg-red-200 transition-colors"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "bg-white rounded-2xl border border-gray-200 shadow-sm p-6",
        className
      )}
    >
      {/* EN-TÊTE */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center">
            <Shield className="w-6 h-6 text-indigo-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              Timeline des Activités
            </h2>
            <p className="text-sm text-gray-500">
              Audit complet conformément à NF07
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          {/* RECHERCHE */}
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <input
              type="text"
              placeholder="Rechercher..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              disabled={loading}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent disabled:opacity-50"
            />
          </div>

          {/* FILTRES */}
          <select
            value={filterAction}
            onChange={(e) => setFilterAction(e.target.value)}
            disabled={loading}
            className="px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent disabled:opacity-50"
          >
            <option value="TOUT">Toutes actions</option>
            <option value="CONNEXION">Connexions</option>
            <option value="CREATION_DOSSIER">Créations dossier</option>
            <option value="MODIFICATION_DOSSIER">Modifications</option>
            <option value="ATTRIBUTION_DOSSIER">Attributions</option>
            <option value="VALIDATION_DOSSIER">Validations</option>
            <option value="UPLOAD_DOCUMENT">Documents</option>
          </select>

          <select
            value={dateRange}
            onChange={(e) =>
              setDateRange(e.target.value as "24h" | "7j" | "30j" | "90j")
            }
            disabled={loading}
            className="px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent disabled:opacity-50"
          >
            <option value="24h">24 heures</option>
            <option value="7j">7 jours</option>
            <option value="30j">30 jours</option>
            <option value="90j">90 jours</option>
          </select>

          <button
            onClick={fetchActivities}
            disabled={loading}
            className="p-2 text-gray-500 hover:text-gray-700 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
          </button>
        </div>
      </div>

      {/* TIMELINE */}
      <div className="space-y-4">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <RefreshCw className="w-8 h-8 animate-spin text-indigo-600" />
          </div>
        ) : filteredActivities.length === 0 ? (
          <div className="text-center py-12">
            <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Aucune activité
            </h3>
            <p className="text-gray-500">
              Aucune activité trouvée pour les filtres sélectionnés
            </p>
          </div>
        ) : (
          <div className="relative">
            {/* LIGNE VERTICALE */}
            <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-gray-200" />

            {filteredActivities.map((activity) => {
              const actionConfig = getActionConfig(activity.action);
              const entiteConfig = getEntiteConfig(activity.entite);
              const ActionIcon = actionConfig.icon;

              return (
                <div key={activity.id} className="relative flex space-x-4">
                  {/* POINT DE TIMELINE */}
                  <div
                    className={cn(
                      "flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center relative z-10 border-4 border-white",
                      actionConfig.color
                    )}
                  >
                    <ActionIcon className="w-4 h-4" />
                  </div>

                  {/* CARTE ACTIVITÉ */}
                  <div className="flex-1 bg-gray-50 rounded-xl p-4 mb-4 border border-gray-200 hover:border-gray-300 transition-colors">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center space-x-3">
                        <div className="flex items-center space-x-2">
                          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center">
                            <span className="text-xs font-semibold text-white">
                              {activity.utilisateur.prenom?.charAt(0) || ""}
                              {activity.utilisateur.nom.charAt(0)}
                            </span>
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">
                              {activity.utilisateur.prenom}{" "}
                              {activity.utilisateur.nom}
                            </p>
                            <p className="text-xs text-gray-500">
                              {activity.utilisateur.role}
                            </p>
                          </div>
                        </div>

                        <span
                          className={cn(
                            "px-2 py-1 text-xs font-medium rounded-full",
                            entiteConfig.color
                          )}
                        >
                          {entiteConfig.label}
                        </span>
                      </div>

                      <div className="text-right">
                        <p className="text-sm text-gray-500 font-medium">
                          {formatDate(activity.dateCreation)}
                        </p>
                        {activity.adresseIP && (
                          <p className="text-xs text-gray-400 font-mono">
                            {activity.adresseIP}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* DESCRIPTION ACTION */}
                    <div className="mb-3">
                      <p className="text-sm text-gray-700">
                        <span className="font-semibold">
                          {actionConfig.label}
                        </span>
                        {activity.details.dossierNumero && (
                          <span className="text-blue-600 font-mono ml-1">
                            #{activity.details.dossierNumero}
                          </span>
                        )}
                      </p>

                      {/* DÉTAILS SUPPLEMENTAIRES */}
                      {activity.details.documentType && (
                        <p className="text-xs text-gray-600 mt-1">
                          Type de document: {activity.details.documentType}
                        </p>
                      )}

                      {activity.details.ancienneValeur &&
                        activity.details.nouvelleValeur && (
                          <div className="mt-2 text-xs bg-white rounded-lg p-2 border">
                            <div className="flex space-x-4">
                              <div>
                                <span className="font-medium text-red-600">
                                  Avant:
                                </span>
                                <p className="text-gray-600">
                                  {activity.details.ancienneValeur}
                                </p>
                              </div>
                              <div>
                                <span className="font-medium text-green-600">
                                  Après:
                                </span>
                                <p className="text-gray-600">
                                  {activity.details.nouvelleValeur}
                                </p>
                              </div>
                            </div>
                          </div>
                        )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* STATISTIQUES AUDIT */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-blue-50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-blue-900">
                Activités totales
              </p>
              <p className="text-2xl font-bold text-blue-600">
                {statistiques.totalActivites}
              </p>
            </div>
            <Shield className="w-8 h-8 text-blue-500" />
          </div>
        </div>

        <div className="bg-green-50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-green-900">Connexions</p>
              <p className="text-2xl font-bold text-green-600">
                {statistiques.totalConnexions}
              </p>
            </div>
            <User className="w-8 h-8 text-green-500" />
          </div>
        </div>

        <div className="bg-purple-50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-purple-900">
                Modifications
              </p>
              <p className="text-2xl font-bold text-purple-600">
                {statistiques.totalModifications}
              </p>
            </div>
            <Edit className="w-8 h-8 text-purple-500" />
          </div>
        </div>

        <div className="bg-orange-50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-orange-900">
                Utilisateurs actifs
              </p>
              <p className="text-2xl font-bold text-orange-600">
                {statistiques.utilisateursActifs}
              </p>
            </div>
            <User className="w-8 h-8 text-orange-500" />
          </div>
        </div>
      </div>
    </div>
  );
}
