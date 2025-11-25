"use client";

import { useState, useEffect } from "react";
import {
  AlertTriangle,
  Clock,
  CheckCircle,
  Bell,
  Eye,
  EyeOff,
} from "lucide-react";
import { cn } from "@/lib/utils";

// TYPES CONFORMES À NOTRE SCHÉMA PRISMA
type AlertType =
  | "RETARD_ATTRIBUTION"
  | "RETARD_TRAITEMENT"
  | "URGENCE"
  | "ALERTE_PERFORMANCE"
  | "RELANCE_AUTOMATIQUE";

type AlertPriority = "CRITIQUE" | "ELEVE" | "MOYEN" | "BAS";

interface SystemAlert {
  id: string;
  type: AlertType;
  titre: string;
  message: string;
  urgence: AlertPriority;
  estLue: boolean;
  dossierId?: string;
  courrierId?: string;
  utilisateurId: string;
  dateCreation: Date;
  dateLecture?: Date;
  dossier?: {
    id: string;
    numero: string;
    objet: string;
  } | null;
  courrier?: {
    id: string;
    numero: string;
    objet: string;
  } | null;
  utilisateur?: {
    nom: string;
    prenom?: string;
  };
}

interface SystemAlertsProps {
  initialAlerts?: SystemAlert[];
}

export default function SystemAlerts({
  initialAlerts = [],
}: SystemAlertsProps) {
  const [alerts, setAlerts] = useState<SystemAlert[]>(initialAlerts);
  const [filterPriority, setFilterPriority] = useState<AlertPriority | "TOUT">(
    "TOUT"
  );
  const [filterType, setFilterType] = useState<AlertType | "TOUT">("TOUT");
  const [showResolved, setShowResolved] = useState(false);
  const [expandedAlert, setExpandedAlert] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // CHARGEMENT DES ALERTES DEPUIS L'API
  useEffect(() => {
    loadAlerts();
  }, []);

  const loadAlerts = async () => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem("auth-token");

      const response = await fetch("/api/notifications/alerts", {
        headers: {
          "Authorization": "Bearer " + token,
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const data = await response.json();
        setAlerts(data);
      }
    } catch (error) {
      console.error("Erreur chargement alertes:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // FILTRAGE CONFORME AUX EXIGENCES FONCTIONNELLES
  const filteredAlerts = alerts
    .filter(
      (alert) => filterPriority === "TOUT" || alert.urgence === filterPriority
    )
    .filter((alert) => filterType === "TOUT" || alert.type === filterType)
    .filter((alert) => showResolved || !alert.estLue);

  const getPriorityConfig = (priorite: AlertPriority) => {
    switch (priorite) {
      case "CRITIQUE":
        return {
          color: "bg-red-500",
          text: "text-red-700",
          bg: "bg-red-50",
          border: "border-red-200",
        };
      case "ELEVE":
        return {
          color: "bg-orange-500",
          text: "text-orange-700",
          bg: "bg-orange-50",
          border: "border-orange-200",
        };
      case "MOYEN":
        return {
          color: "bg-blue-500",
          text: "text-blue-700",
          bg: "bg-blue-50",
          border: "border-blue-200",
        };
      case "BAS":
        return {
          color: "bg-gray-500",
          text: "text-gray-700",
          bg: "bg-gray-50",
          border: "border-gray-200",
        };
    }
  };

  const getTypeConfig = (type: AlertType) => {
    switch (type) {
      case "RETARD_ATTRIBUTION":
        return {
          icon: Clock,
          label: "Retard Attribution",
          description: "Délai d'attribution dépassé",
        };
      case "RETARD_TRAITEMENT":
        return {
          icon: Clock,
          label: "Retard Traitement",
          description: "Délai de traitement dépassé",
        };
      case "URGENCE":
        return {
          icon: AlertTriangle,
          label: "Urgence",
          description: "Dossier nécessitant attention immédiate",
        };
      case "ALERTE_PERFORMANCE":
        return {
          icon: Bell,
          label: "Performance",
          description: "Alerte sur les performances du système",
        };
      case "RELANCE_AUTOMATIQUE":
        return {
          icon: Bell,
          label: "Relance",
          description: "Relance automatique pour traitement",
        };
    }
  };

  const markAsRead = async (alertId: string) => {
    try {
      const token = localStorage.getItem("auth-token");

      const response = await fetch(`/api/notifications/${alertId}/read`, {
        method: "PATCH",
        headers: {
          "Authorization": "Bearer " + token,
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        // Mettre à jour l'état local
        setAlerts((prev) =>
          prev.map((alert) =>
            alert.id === alertId
              ? { ...alert, estLue: true, dateLecture: new Date() }
              : alert
          )
        );
      }
    } catch (error) {
      console.error("Erreur marquage alerte:", error);
    }
  };

  const resolveAlert = async (alertId: string) => {
    try {
      const token = localStorage.getItem("auth-token");

      const response = await fetch(`/api/notifications/${alertId}/resolve`, {
        method: "PATCH",
        headers: {
          "Authorization": "Bearer " + token,
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        // Supprimer l'alerte résolue
        setAlerts((prev) => prev.filter((alert) => alert.id !== alertId));
      }
    } catch (error) {
      console.error("Erreur résolution alerte:", error);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 bg-gray-100 rounded-xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
      {/* EN-TÊTE CONFORME AU DESIGN EXISTANT */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-red-50 rounded-xl flex items-center justify-center">
            <AlertTriangle className="w-6 h-6 text-red-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">Alertes Système</h2>
            <p className="text-sm text-gray-500">
              Monitoring et notifications critiques
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          {/* FILTRES */}
          <select
            value={filterPriority}
            onChange={(e) =>
              setFilterPriority(e.target.value as AlertPriority | "TOUT")
            }
            className="px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
          >
            <option value="TOUT">Toutes priorités</option>
            <option value="CRITIQUE">Critique</option>
            <option value="ELEVE">Élevée</option>
            <option value="MOYEN">Moyenne</option>
            <option value="BAS">Basse</option>
          </select>

          <select
            value={filterType}
            onChange={(e) =>
              setFilterType(e.target.value as AlertType | "TOUT")
            }
            className="px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
          >
            <option value="TOUT">Tous types</option>
            <option value="RETARD_ATTRIBUTION">Retard attribution</option>
            <option value="RETARD_TRAITEMENT">Retard traitement</option>
            <option value="URGENCE">Urgence</option>
            <option value="ALERTE_PERFORMANCE">Performance</option>
            <option value="RELANCE_AUTOMATIQUE">Relance</option>
          </select>

          <button
            onClick={() => setShowResolved(!showResolved)}
            className={cn(
              "flex items-center space-x-2 px-3 py-2 rounded-xl text-sm font-medium transition-colors",
              showResolved
                ? "bg-green-100 text-green-700 hover:bg-green-200"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            )}
          >
            {showResolved ? (
              <Eye className="w-4 h-4" />
            ) : (
              <EyeOff className="w-4 h-4" />
            )}
            <span>{showResolved ? "Masquer lues" : "Afficher lues"}</span>
          </button>
        </div>
      </div>

      {/* LISTE DES ALERTES */}
      <div className="space-y-3">
        {filteredAlerts.length === 0 ? (
          <div className="text-center py-12">
            <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Aucune alerte
            </h3>
            <p className="text-gray-500">Toutes les alertes sont traitées</p>
          </div>
        ) : (
          filteredAlerts.map((alert) => {
            const priorityConfig = getPriorityConfig(alert.urgence);
            const typeConfig = getTypeConfig(alert.type);
            const TypeIcon = typeConfig.icon;
            const isExpanded = expandedAlert === alert.id;

            return (
              <div
                key={alert.id}
                className={cn(
                  "border rounded-xl transition-all duration-200",
                  priorityConfig.border,
                  priorityConfig.bg,
                  alert.estLue && "opacity-60",
                  isExpanded && "ring-2 ring-offset-2 ring-red-200"
                )}
              >
                <div className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-3 flex-1">
                      {/* INDICATEUR DE PRIORITÉ */}
                      <div
                        className={cn(
                          "w-3 h-3 rounded-full mt-2",
                          priorityConfig.color
                        )}
                      />

                      {/* ICONE TYPE */}
                      <div className="flex-shrink-0">
                        <TypeIcon
                          className={cn("w-5 h-5", priorityConfig.text)}
                        />
                      </div>

                      {/* CONTENU */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2 mb-1">
                          <h3
                            className={cn(
                              "font-semibold text-sm",
                              priorityConfig.text
                            )}
                          >
                            {alert.titre}
                          </h3>
                          <span
                            className={cn(
                              "px-2 py-1 text-xs font-medium rounded-full",
                              !alert.estLue
                                ? "bg-yellow-100 text-yellow-800"
                                : "bg-blue-100 text-blue-800"
                            )}
                          >
                            {!alert.estLue ? "Nouvelle" : "Consultée"}
                          </span>
                        </div>

                        <p className="text-sm text-gray-600 mb-2">
                          {alert.message}
                        </p>

                        {/* MÉTADONNÉES */}
                        <div className="flex items-center space-x-4 text-xs text-gray-500">
                          <span>
                            {new Date(alert.dateCreation).toLocaleDateString(
                              "fr-FR",
                              {
                                day: "numeric",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                              }
                            )}
                          </span>

                          {alert.dossier?.numero && (
                            <span className="font-mono bg-white px-2 py-1 rounded border">
                              #{alert.dossier.numero}
                            </span>
                          )}

                          {alert.courrier?.numero && (
                            <span className="font-mono bg-white px-2 py-1 rounded border">
                              📨 #{alert.courrier.numero}
                            </span>
                          )}

                          {alert.utilisateur && (
                            <span>
                              • {alert.utilisateur.nom}{" "}
                              {alert.utilisateur.prenom}
                            </span>
                          )}
                        </div>

                        {/* DESCRIPTION DÉTAILLÉE */}
                        {isExpanded && (
                          <div className="mt-3 p-3 bg-white rounded-lg border">
                            <p className="text-sm text-gray-700">
                              {typeConfig.description}
                            </p>
                            {(alert.dossierId || alert.courrierId) && (
                              <button className="mt-2 text-sm text-blue-600 hover:text-blue-800 font-medium">
                                Voir les détails →
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* ACTIONS */}
                    <div className="flex items-center space-x-2 ml-4">
                      {!alert.estLue && (
                        <button
                          onClick={() => markAsRead(alert.id)}
                          className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
                          title="Marquer comme lu"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      )}

                      <button
                        onClick={() => resolveAlert(alert.id)}
                        className="p-2 text-green-400 hover:text-green-600 transition-colors"
                        title="Marquer comme résolu"
                      >
                        <CheckCircle className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() =>
                          setExpandedAlert(isExpanded ? null : alert.id)
                        }
                        className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
                      >
                        {isExpanded ? "Réduire" : "Détails"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* STATISTIQUES RAPIDES */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-red-50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-red-900">
                Alertes critiques
              </p>
              <p className="text-2xl font-bold text-red-600">
                {
                  alerts.filter((a) => a.urgence === "CRITIQUE" && !a.estLue)
                    .length
                }
              </p>
            </div>
            <AlertTriangle className="w-8 h-8 text-red-500" />
          </div>
        </div>

        <div className="bg-orange-50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-orange-900">En attente</p>
              <p className="text-2xl font-bold text-orange-600">
                {alerts.filter((a) => !a.estLue).length}
              </p>
            </div>
            <Bell className="w-8 h-8 text-orange-500" />
          </div>
        </div>

        <div className="bg-blue-50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-blue-900">
                Retards traitement
              </p>
              <p className="text-2xl font-bold text-blue-600">
                {
                  alerts.filter(
                    (a) => a.type === "RETARD_TRAITEMENT" && !a.estLue
                  ).length
                }
              </p>
            </div>
            <Clock className="w-8 h-8 text-blue-500" />
          </div>
        </div>

        <div className="bg-green-50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-green-900">
                Traitées aujourd'hui
              </p>
              <p className="text-2xl font-bold text-green-600">
                {alerts.filter((a) => a.estLue).length}
              </p>
            </div>
            <CheckCircle className="w-8 h-8 text-green-500" />
          </div>
        </div>
      </div>
    </div>
  );
}
