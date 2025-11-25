// src/app/dashboard/directeur-cabinet/dossiers/components/dossiers-grid-view.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Eye,
  MoreVertical,
  User,
  Clock,
  CheckCircle,
  AlertTriangle,
  FileText,
  Building,
  Mail,
  Calendar,
  Shield,
} from "lucide-react";
import { Dossier } from "@/types/dossier";
import { cn, formatDateTime, formatPriority } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";

interface DossiersGridViewProps {
  dossiers: Dossier[];
}

export default function DossiersGridView({ dossiers }: DossiersGridViewProps) {
  const router = useRouter();
  const { user: currentUser } = useAuth();
  const [actionMenu, setActionMenu] = useState<string | null>(null);

  const getPriorityIcon = (priorite: string) => {
    switch (priorite) {
      case "URGENT":
        return <AlertTriangle className="w-4 h-4 text-red-500" />;
      case "ELEVEE":
        return <Clock className="w-4 h-4 text-orange-500" />;
      case "NORMAL":
        return <FileText className="w-4 h-4 text-blue-500" />;
      case "BASSE":
        return <FileText className="w-4 h-4 text-gray-400" />;
      default:
        return <FileText className="w-4 h-4 text-blue-500" />;
    }
  };

  const getStatusConfig = (statut: string) => {
    const config = {
      ENREGISTRE: {
        color: "bg-gray-100 text-gray-800",
        label: "Enregistré",
        icon: FileText,
      },
      ATTENTE_ATTRIBUTION: {
        color: "bg-yellow-100 text-yellow-800",
        label: "Attente attribution",
        icon: Clock,
      },
      ATTRIBUE: {
        color: "bg-blue-100 text-blue-800",
        label: "Assigné",
        icon: User,
      },
      EN_TRAITEMENT: {
        color: "bg-purple-100 text-purple-800",
        label: "En traitement",
        icon: Clock,
      },
      EN_VALIDATION: {
        color: "bg-orange-100 text-orange-800",
        label: "En validation",
        icon: AlertTriangle,
      },
      VALIDE: {
        color: "bg-green-100 text-green-800",
        label: "Validé",
        icon: CheckCircle,
      },
      CLOTURE: {
        color: "bg-green-50 text-green-700",
        label: "Clôturé",
        icon: CheckCircle,
      },
    };
    return config[statut as keyof typeof config] || config.ENREGISTRE;
  };

  // PERMISSIONS SPÉCIFIQUES DIRECTEUR CABINET
  const canAssign = (_dossier: Dossier) => {
    return currentUser?.role === "DIRECTEUR_CABINET";
  };

  const canValidate = (_dossier: Dossier) => {
    return currentUser?.role === "DIRECTEUR_CABINET";
  };

  // ACTIONS WORKFLOW ADAPTÉES
  const handleView = (dossierId: string) => {
    router.push(`/dashboard/directeur-cabinet/dossiers/${dossierId}`);
    setActionMenu(null);
  };

  const handleAssign = (dossierId: string) => {
    router.push(
      `/dashboard/directeur-cabinet/dossiers/attribution?dossier=${dossierId}`
    );
    setActionMenu(null);
  };

  const handleValidate = (dossierId: string) => {
    router.push(
      `/dashboard/directeur-cabinet/dossiers/validation?dossier=${dossierId}`
    );
    setActionMenu(null);
  };

  const getAvailableActions = (dossier: Dossier) => {
    const actions = [];

    // Action de base - TOUJOURS DISPONIBLE
    actions.push({
      id: "view",
      label: "Voir détails",
      icon: Eye,
      color: "text-gray-700",
    });

    // Actions de workflow selon le statut
    switch (dossier.statut) {
      case "ATTENTE_ATTRIBUTION":
        if (canAssign(dossier)) {
          actions.push({
            id: "assign",
            label: "Assigner",
            icon: User,
            color: "text-blue-600",
          });
        }
        break;

      case "EN_VALIDATION":
        if (canValidate(dossier)) {
          actions.push({
            id: "validate",
            label: "Valider/Rejeter",
            icon: Shield,
            color: "text-green-600",
          });
        }
        break;
    }

    return actions;
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
      {dossiers.map((dossier) => {
        const statusConfig = getStatusConfig(dossier.statut);
        const priorityConfig = formatPriority(dossier.priorite);
        const StatusIcon = statusConfig.icon;
        const isActionMenuOpen = actionMenu === dossier.id;
        const availableActions = getAvailableActions(dossier);

        return (
          <div
            key={dossier.id}
            className="bg-white rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-all duration-300 hover:border-blue-200 group"
          >
            {/* En-tête de la carte */}
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  {getPriorityIcon(dossier.priorite)}
                  <div>
                    <h3
                      className="font-semibold text-gray-900 font-mono cursor-pointer hover:text-blue-600 transition-colors"
                      onClick={() => handleView(dossier.id)}
                    >
                      {dossier.numero}
                    </h3>
                    <p className="text-sm text-gray-500 mt-1">
                      {formatDateTime(dossier.dateDepot)}
                    </p>
                  </div>
                </div>

                {/* Menu actions */}
                <div className="relative">
                  {availableActions.length > 1 && (
                    <>
                      <button
                        onClick={() =>
                          setActionMenu(isActionMenuOpen ? null : dossier.id)
                        }
                        className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      {isActionMenuOpen && (
                        <div className="absolute right-0 top-10 z-10 w-48 bg-white rounded-xl border border-gray-200 shadow-lg py-2">
                          {availableActions.map((action) => (
                            <button
                              key={action.id}
                              onClick={() => {
                                switch (action.id) {
                                  case "view":
                                    handleView(dossier.id);
                                    break;
                                  case "assign":
                                    handleAssign(dossier.id);
                                    break;
                                  case "validate":
                                    handleValidate(dossier.id);
                                    break;
                                }
                              }}
                              className={cn(
                                "flex items-center space-x-3 w-full px-4 py-2 text-sm transition-colors",
                                action.color,
                                "hover:bg-gray-50"
                              )}
                            >
                              <action.icon className="w-4 h-4" />
                              <span>{action.label}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* Objet */}
              <h4
                className="text-lg font-semibold text-gray-900 line-clamp-2 mb-2 cursor-pointer hover:text-blue-600 transition-colors"
                onClick={() => handleView(dossier.id)}
              >
                {dossier.objet}
              </h4>

              {dossier.description && (
                <p className="text-sm text-gray-600 line-clamp-2 mb-3">
                  {dossier.description}
                </p>
              )}

              {/* Coordination */}
              <div className="flex items-center space-x-2 text-sm text-gray-500">
                <Building className="w-4 h-4" />
                <span>{dossier.coordination?.nom || "Non assigné"}</span>
              </div>
            </div>

            {/* Corps de la carte */}
            <div className="p-6 space-y-4">
              {/* Expéditeur */}
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-blue-50 rounded-full flex items-center justify-center">
                  <User className="w-5 h-5 text-blue-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {dossier.nomExpediteur}
                  </p>
                  <p className="text-xs text-gray-500 capitalize">
                    {dossier.typeExpediteur.toLowerCase()}
                  </p>
                  {dossier.contactExpediteur && (
                    <div className="flex items-center space-x-1 mt-1">
                      <Mail className="w-3 h-3 text-gray-400" />
                      <span className="text-xs text-gray-400 truncate">
                        {dossier.contactExpediteur}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Statut et Priorité */}
              <div className="flex items-center justify-between">
                <span
                  className={cn(
                    "inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-semibold border",
                    statusConfig.color
                  )}
                >
                  <StatusIcon className="w-3 h-3" />
                  <span>{statusConfig.label}</span>
                </span>

                <span
                  className={cn(
                    "inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-semibold",
                    priorityConfig.color
                  )}
                >
                  {getPriorityIcon(dossier.priorite)}
                  <span>{priorityConfig.label}</span>
                </span>
              </div>

              {/* Assignation */}
              <div className="flex items-center justify-between pt-3 border-t border-gray-200">
                {dossier.assigneA ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center">
                      <span className="text-xs font-semibold text-white">
                        {dossier.assigneA.prenom?.charAt(0) || ""}
                        {dossier.assigneA.nom.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {dossier.assigneA.prenom} {dossier.assigneA.nom}
                      </p>
                      {dossier.dateAttribution && (
                        <p className="text-xs text-gray-500">
                          Assigné le {formatDateTime(dossier.dateAttribution)}
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-center flex-1">
                    <span className="text-sm text-gray-400 italic">
                      Non assigné
                    </span>
                    {canAssign(dossier) && (
                      <button
                        onClick={() => handleAssign(dossier.id)}
                        className="block mt-1 text-xs text-blue-600 hover:text-blue-700 font-medium"
                      >
                        Assigner maintenant
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Timeline réduite */}
              <div className="flex items-center justify-between text-xs text-gray-500 pt-3 border-t border-gray-200">
                <div className="flex items-center space-x-1">
                  <Calendar className="w-3 h-3" />
                  <span>Dépôt: {formatDateTime(dossier.dateDepot)}</span>
                </div>
                {dossier.datePriseEnCharge && (
                  <div className="text-green-600 font-medium">En cours</div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
