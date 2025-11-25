"use client";

import { useState, useEffect } from "react";
import {
  AlertTriangle,
  Clock,
  User,
  Building,
  CheckCircle,
  Mail,
  Phone,
  MessageCircle,
  Search,
  RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface PriorityAlert {
  id: string;
  dossierId: string;
  dossierNumero: string;
  objet: string;
  typeExpediteur: "CITOYEN" | "ENTREPRISE" | "ONG" | "COMMERCANT" | "AUTRE";
  nomExpediteur: string;
  coordination: string;
  priorite: "URGENT" | "ELEVEE" | "NORMAL" | "BASSE";
  statut: string;
  delaiDepasse: boolean;
  heuresRetard: number;
  assigneA?: {
    id: string;
    nom: string;
    prenom: string;
    role: string;
  };
  dateDepot: string;
  dateEcheance: string;
  canauxContact: string[];
}

export default function PriorityAlerts() {
  const [alerts, setAlerts] = useState<PriorityAlert[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterPriority, setFilterPriority] = useState<string>("TOUT");
  const [filterCoordination, setFilterCoordination] = useState<string>("TOUT");
  const [selectedAlert, setSelectedAlert] = useState<string | null>(null);

  // CHARGEMENT DYNAMIQUE DES ALERTES
  useEffect(() => {
    loadPriorityAlerts();
  }, []);

  const loadPriorityAlerts = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const _token = localStorage.getItem("auth-token");

      const response = await fetch("/api/alerts/priority", {
        headers: {
          "Authorization": "Bearer " + _token,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Erreur ${response.status}`);
      }

      const data = await response.json();
      setAlerts(data);
    } catch (err) {
      console.error("Erreur chargement alertes prioritaires:", err);
      setError("Impossible de charger les alertes");
    } finally {
      setIsLoading(false);
    }
  };

  // FILTRAGE DES ALERTES PRIORITAIRES
  const filteredAlerts = alerts
    .filter(
      (alert) =>
        searchTerm === "" ||
        alert.dossierNumero.toLowerCase().includes(searchTerm.toLowerCase()) ||
        alert.objet.toLowerCase().includes(searchTerm.toLowerCase()) ||
        alert.nomExpediteur.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .filter(
      (alert) => filterPriority === "TOUT" || alert.priorite === filterPriority
    )
    .filter(
      (alert) =>
        filterCoordination === "TOUT" ||
        alert.coordination === filterCoordination
    )
    .sort((a, b) => {
      const priorityOrder = { URGENT: 4, ELEVEE: 3, NORMAL: 2, BASSE: 1 };
      if (priorityOrder[b.priorite] !== priorityOrder[a.priorite]) {
        return priorityOrder[b.priorite] - priorityOrder[a.priorite];
      }
      return b.heuresRetard - a.heuresRetard;
    });

  const getPriorityConfig = (priorite: PriorityAlert["priorite"]) => {
    switch (priorite) {
      case "URGENT":
        return {
          color: "bg-red-500",
          text: "text-red-700",
          bg: "bg-red-50",
          border: "border-red-200",
          label: "Urgent",
        };
      case "ELEVEE":
        return {
          color: "bg-orange-500",
          text: "text-orange-700",
          bg: "bg-orange-50",
          border: "border-orange-200",
          label: "Élevée",
        };
      case "NORMAL":
        return {
          color: "bg-blue-500",
          text: "text-blue-700",
          bg: "bg-blue-50",
          border: "border-blue-200",
          label: "Normal",
        };
      case "BASSE":
        return {
          color: "bg-gray-500",
          text: "text-gray-700",
          bg: "bg-gray-50",
          border: "border-gray-200",
          label: "Basse",
        };
    }
  };

  const getExpediteurConfig = (type: PriorityAlert["typeExpediteur"]) => {
    switch (type) {
      case "CITOYEN":
        return { color: "bg-blue-100 text-blue-800", label: "Citoyen" };
      case "ENTREPRISE":
        return { color: "bg-green-100 text-green-800", label: "Entreprise" };
      case "ONG":
        return { color: "bg-purple-100 text-purple-800", label: "ONG" };
      case "COMMERCANT":
        return { color: "bg-orange-100 text-orange-800", label: "Commerçant" };
      case "AUTRE":
        return { color: "bg-gray-100 text-gray-800", label: "Autre" };
    }
  };

  const getCanalIcon = (canal: string) => {
    switch (canal) {
      case "EMAIL":
        return <Mail className="w-3 h-3" />;
      case "TELEPHONE":
        return <Phone className="w-3 h-3" />;
      case "SMS":
        return <MessageCircle className="w-3 h-3" />;
      default:
        return <Mail className="w-3 h-3" />;
    }
  };

  const handleQuickAction = async (
    alertId: string,
    action: "CONTACTER" | "REAFFECTER" | "ESCALADER"
  ) => {
    try {
      const _token = localStorage.getItem("auth-token");
      const response = await fetch(
        `/api/alerts/${alertId}/${action.toLowerCase()}`,
        {
          method: "POST",
        }
      );

      if (response.ok) {
        // Recharger les alertes après action
        loadPriorityAlerts();
      }
    } catch (error) {
      console.error(`Erreur action ${action}:`, error);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-24 bg-gray-100 rounded-xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="text-center py-8">
          <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <p className="text-red-600 font-medium mb-4">{error}</p>
          <button
            onClick={loadPriorityAlerts}
            className="flex items-center space-x-2 mx-auto px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Réessayer</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
      {/* EN-TÊTE */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-red-50 rounded-xl flex items-center justify-center">
            <AlertTriangle className="w-6 h-6 text-red-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              Alertes Prioritaires
            </h2>
            <p className="text-sm text-gray-500">
              {filteredAlerts.length} alerte(s) prioritaire(s) -{" "}
              {alerts.filter((a) => a.delaiDepasse).length} en retard
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          {/* RECHERCHE */}
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <input
              type="text"
              placeholder="Rechercher dossier..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
            />
          </div>

          {/* FILTRES */}
          <select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
          >
            <option value="TOUT">Toutes priorités</option>
            <option value="URGENT">Urgent</option>
            <option value="ELEVEE">Élevée</option>
            <option value="NORMAL">Normale</option>
          </select>

          <select
            value={filterCoordination}
            onChange={(e) => setFilterCoordination(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
          >
            <option value="TOUT">Toutes coordinations</option>
            <option value="Développement Économique">
              Développement Économique
            </option>
            <option value="Politique & Administrative">
              Politique & Administrative
            </option>
            <option value="Mobilisation des Ressources">
              Mobilisation des Ressources
            </option>
          </select>
        </div>
      </div>

      {/* LISTE DES ALERTES */}
      <div className="space-y-4">
        {filteredAlerts.length === 0 ? (
          <div className="text-center py-12">
            <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Aucune alerte prioritaire
            </h3>
            <p className="text-gray-500">
              Tous les dossiers respectent les délais
            </p>
          </div>
        ) : (
          filteredAlerts.map((alert) => {
            const priorityConfig = getPriorityConfig(alert.priorite);
            const expediteurConfig = getExpediteurConfig(alert.typeExpediteur);
            const isSelected = selectedAlert === alert.id;

            return (
              <div
                key={alert.id}
                className={cn(
                  "border rounded-xl transition-all duration-200 cursor-pointer",
                  priorityConfig.border,
                  priorityConfig.bg,
                  isSelected && "ring-2 ring-offset-2 ring-red-200"
                )}
                onClick={() => setSelectedAlert(isSelected ? null : alert.id)}
              >
                <div className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-4 flex-1">
                      {/* INDICATEUR PRIORITÉ */}
                      <div
                        className={cn(
                          "w-3 h-3 rounded-full mt-2 flex-shrink-0",
                          priorityConfig.color
                        )}
                      />

                      {/* INFORMATIONS DOSSIER */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-3 mb-2">
                          <h3 className="font-semibold text-gray-900 text-sm">
                            {alert.dossierNumero}
                          </h3>

                          <span
                            className={cn(
                              "px-2 py-1 text-xs font-medium rounded-full",
                              priorityConfig.text,
                              priorityConfig.bg
                            )}
                          >
                            {priorityConfig.label}
                          </span>

                          {alert.delaiDepasse && (
                            <span className="flex items-center space-x-1 px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium">
                              <Clock className="w-3 h-3" />
                              <span>+{alert.heuresRetard}h</span>
                            </span>
                          )}

                          <span
                            className={cn(
                              "px-2 py-1 text-xs font-medium rounded-full",
                              expediteurConfig.color
                            )}
                          >
                            {expediteurConfig.label}
                          </span>
                        </div>

                        <p className="text-sm text-gray-700 mb-2">
                          {alert.objet}
                        </p>

                        {/* MÉTADONNÉES */}
                        <div className="flex items-center space-x-4 text-xs text-gray-500">
                          <div className="flex items-center space-x-1">
                            <User className="w-3 h-3" />
                            <span>{alert.nomExpediteur}</span>
                          </div>

                          <div className="flex items-center space-x-1">
                            <Building className="w-3 h-3" />
                            <span>{alert.coordination}</span>
                          </div>

                          <div className="flex items-center space-x-1">
                            <Clock className="w-3 h-3" />
                            <span>
                              Déposé le{" "}
                              {new Date(alert.dateDepot).toLocaleDateString(
                                "fr-FR"
                              )}
                            </span>
                          </div>

                          {alert.assigneA && (
                            <div className="flex items-center space-x-1">
                              <span className="font-medium">Assigné à:</span>
                              <span>
                                {alert.assigneA.prenom} {alert.assigneA.nom}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* CANAUX DE CONTACT */}
                        {alert.canauxContact.length > 0 && (
                          <div className="flex items-center space-x-2 mt-2">
                            <span className="text-xs text-gray-500">
                              Contact:
                            </span>
                            <div className="flex items-center space-x-1">
                              {alert.canauxContact.map((canal) => (
                                <div
                                  key={canal}
                                  className="w-6 h-6 bg-white rounded border flex items-center justify-center text-gray-400"
                                  title={canal}
                                >
                                  {getCanalIcon(canal)}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* ACTIONS RAPIDES (si sélectionné) */}
                        {isSelected && (
                          <div className="flex items-center space-x-3 mt-4 pt-3 border-t border-gray-200">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleQuickAction(alert.id, "CONTACTER");
                              }}
                              className="flex items-center space-x-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-lg text-sm font-medium hover:bg-blue-100 transition-colors"
                            >
                              <Mail className="w-3 h-3" />
                              <span>Contacter</span>
                            </button>

                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleQuickAction(alert.id, "REAFFECTER");
                              }}
                              className="flex items-center space-x-2 px-3 py-1 bg-orange-50 text-orange-700 rounded-lg text-sm font-medium hover:bg-orange-100 transition-colors"
                            >
                              <User className="w-3 h-3" />
                              <span>Réaffecter</span>
                            </button>

                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleQuickAction(alert.id, "ESCALADER");
                              }}
                              className="flex items-center space-x-2 px-3 py-1 bg-red-50 text-red-700 rounded-lg text-sm font-medium hover:bg-red-100 transition-colors"
                            >
                              <AlertTriangle className="w-3 h-3" />
                              <span>Escalader</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* STATUT */}
                    <div className="text-right">
                      <span
                        className={cn(
                          "inline-block px-2 py-1 text-xs font-medium rounded-full mb-2",
                          alert.statut === "EN_TRAITEMENT"
                            ? "bg-green-100 text-green-800"
                            : alert.statut === "ATTENTE_ATTRIBUTION"
                            ? "bg-yellow-100 text-yellow-800"
                            : alert.statut === "EN_VALIDATION"
                            ? "bg-blue-100 text-blue-800"
                            : "bg-gray-100 text-gray-800"
                        )}
                      >
                        {alert.statut.replace("_", " ")}
                      </span>

                      <p className="text-xs text-gray-500">
                        Échéance:{" "}
                        {new Date(alert.dateEcheance).toLocaleDateString(
                          "fr-FR"
                        )}
                      </p>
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
                Dossiers urgents
              </p>
              <p className="text-2xl font-bold text-red-600">
                {alerts.filter((a) => a.priorite === "URGENT").length}
              </p>
            </div>
            <AlertTriangle className="w-8 h-8 text-red-500" />
          </div>
        </div>

        <div className="bg-orange-50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-orange-900">En retard</p>
              <p className="text-2xl font-bold text-orange-600">
                {alerts.filter((a) => a.delaiDepasse).length}
              </p>
            </div>
            <Clock className="w-8 h-8 text-orange-500" />
          </div>
        </div>

        <div className="bg-blue-50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-blue-900">En attente</p>
              <p className="text-2xl font-bold text-blue-600">
                {
                  alerts.filter((a) => a.statut === "ATTENTE_ATTRIBUTION")
                    .length
                }
              </p>
            </div>
            <User className="w-8 h-8 text-blue-500" />
          </div>
        </div>

        <div className="bg-green-50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-green-900">
                Traités aujourd'hui
              </p>
              <p className="text-2xl font-bold text-green-600">
                {alerts.filter((a) => a.statut === "CLOTURE").length}
              </p>
            </div>
            <CheckCircle className="w-8 h-8 text-green-500" />
          </div>
        </div>
      </div>
    </div>
  );
}
