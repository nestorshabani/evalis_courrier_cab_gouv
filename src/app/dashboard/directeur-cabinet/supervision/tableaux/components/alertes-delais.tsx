//src/app/dashboard/directeur-cabinet/supervision/tableaux/components/alertes-delais.tsx

"use client";

import { AlertTriangle, Clock, TrendingUp, FileText } from "lucide-react";

interface AlerteDelai {
  id: string;
  type: "RETARD" | "CHARGE_ELEVEE" | "PERFORMANCE_BASSE" | "DOSSIER_BLOQUE";
  severite: "FAIBLE" | "MOYENNE" | "ELEVEE" | "CRITIQUE";
  titre: string;
  description: string;
  cible: string;
  dateDetection: string;
  actionRequise: boolean;
}

interface Props {
  alertes: AlerteDelai[];
  onAlerteClick?: (alerte: AlerteDelai) => void;
}

export default function AlertesDelais({ alertes, onAlerteClick }: Props) {
  const getCouleurAlerte = (severite: string) => {
    switch (severite) {
      case "CRITIQUE":
        return "bg-red-50 border-red-200 hover:bg-red-100";
      case "ELEVEE":
        return "bg-orange-50 border-orange-200 hover:bg-orange-100";
      case "MOYENNE":
        return "bg-yellow-50 border-yellow-200 hover:bg-yellow-100";
      case "FAIBLE":
        return "bg-blue-50 border-blue-200 hover:bg-blue-100";
      default:
        return "bg-gray-50 border-gray-200 hover:bg-gray-100";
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

  const getCouleurIcon = (severite: string) => {
    switch (severite) {
      case "CRITIQUE":
        return "text-red-600";
      case "ELEVEE":
        return "text-orange-600";
      case "MOYENNE":
        return "text-yellow-600";
      case "FAIBLE":
        return "text-blue-600";
      default:
        return "text-gray-600";
    }
  };

  const getBadgeSeverite = (severite: string) => {
    const classes = {
      CRITIQUE: "bg-red-100 text-red-800",
      ELEVEE: "bg-orange-100 text-orange-800",
      MOYENNE: "bg-yellow-100 text-yellow-800",
      FAIBLE: "bg-blue-100 text-blue-800",
    };
    return (
      classes[severite as keyof typeof classes] || "bg-gray-100 text-gray-800"
    );
  };

  const getLabelSeverite = (severite: string) => {
    const labels = {
      CRITIQUE: "Critique",
      ELEVEE: "Élevée",
      MOYENNE: "Moyenne",
      FAIBLE: "Faible",
    };
    return labels[severite as keyof typeof labels] || severite;
  };

  const alertesPrioritaires = alertes.filter(
    (a) => a.severite === "CRITIQUE" || a.severite === "ELEVEE"
  );
  const alertesSecondaires = alertes.filter(
    (a) => a.severite === "MOYENNE" || a.severite === "FAIBLE"
  );

  return (
    <div className="space-y-6">
      {/* Alertes prioritaires */}
      {alertesPrioritaires.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Alertes Prioritaires ({alertesPrioritaires.length})
          </h3>
          <div className="space-y-3">
            {alertesPrioritaires.map((alerte) => {
              const Icon = getIconAlerte(alerte.type);
              return (
                <div
                  key={alerte.id}
                  className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${getCouleurAlerte(
                    alerte.severite
                  )}`}
                  onClick={() => onAlerteClick?.(alerte)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-3 flex-1">
                      <div
                        className={`p-2 rounded-lg ${getCouleurIcon(
                          alerte.severite
                        )}`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h4 className="font-semibold text-gray-900">
                            {alerte.titre}
                          </h4>
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-medium ${getBadgeSeverite(
                              alerte.severite
                            )}`}
                          >
                            {getLabelSeverite(alerte.severite)}
                          </span>
                          {alerte.actionRequise && (
                            <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">
                              Action requise
                            </span>
                          )}
                        </div>
                        <p className="text-gray-600 text-sm mb-2">
                          {alerte.description}
                        </p>
                        <div className="flex items-center justify-between text-sm text-gray-500">
                          <span>Cible: {alerte.cible}</span>
                          <span>
                            {new Date(alerte.dateDetection).toLocaleDateString(
                              "fr-FR",
                              {
                                day: "numeric",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                              }
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Alertes secondaires */}
      {alertesSecondaires.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Alertes Informatives ({alertesSecondaires.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {alertesSecondaires.map((alerte) => {
              const Icon = getIconAlerte(alerte.type);
              return (
                <div
                  key={alerte.id}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${getCouleurAlerte(
                    alerte.severite
                  )}`}
                  onClick={() => onAlerteClick?.(alerte)}
                >
                  <div className="flex items-center space-x-3 mb-3">
                    <div
                      className={`p-2 rounded-lg ${getCouleurIcon(
                        alerte.severite
                      )}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-medium text-gray-900 text-sm">
                        {alerte.titre}
                      </h4>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${getBadgeSeverite(
                          alerte.severite
                        )}`}
                      >
                        {getLabelSeverite(alerte.severite)}
                      </span>
                    </div>
                  </div>
                  <p className="text-gray-600 text-xs mb-2">
                    {alerte.description}
                  </p>
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>{alerte.cible}</span>
                    <span>
                      {new Date(alerte.dateDetection).toLocaleDateString(
                        "fr-FR"
                      )}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Aucune alerte */}
      {alertes.length === 0 && (
        <div className="text-center py-12">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-8 h-8 text-green-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Aucune alerte en cours
          </h3>
          <p className="text-gray-600">
            Tous les indicateurs sont dans les normes établies.
          </p>
        </div>
      )}
    </div>
  );
}
