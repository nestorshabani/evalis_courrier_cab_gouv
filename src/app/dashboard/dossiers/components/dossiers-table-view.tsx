// src/app/dashboard/dossiers/components/dossiers-table-view.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Edit,
  Trash2,
  Eye,
  MoreVertical,
  User,
  Clock,
  CheckCircle,
  AlertTriangle,
  FileText,
  Building,
  Mail,
  Send,
  Shield,
  Archive,
  Loader2,
} from "lucide-react";
import { Dossier } from "@/types/dossier";
import { cn, formatDateTime, formatPriority } from "@/lib/utils";
import { useApi } from "@/hooks/useApi";
import { useAuth } from "@/hooks/useAuth";

interface DossiersTableViewProps {
  dossiers: Dossier[];
  onDossierUpdate?: () => void;
}

export default function DossiersTableView({
  dossiers,
  onDossierUpdate,
}: DossiersTableViewProps) {
  const router = useRouter();
  const { user: currentUser } = useAuth();
  const { apiCall } = useApi();

  const [selectedDossier] = useState<string | null>(null);
  const [actionMenu, setActionMenu] = useState<string | null>(null);
  const [loadingActions, setLoadingActions] = useState<Record<string, boolean>>(
    {}
  );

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
        color: "bg-gray-100 text-gray-800 border-gray-200",
        label: "Enregistré",
        icon: FileText,
      },
      ATTENTE_ATTRIBUTION: {
        color: "bg-yellow-100 text-yellow-800 border-yellow-200",
        label: "Attente attribution",
        icon: Clock,
      },
      ATTRIBUE: {
        color: "bg-blue-100 text-blue-800 border-blue-200",
        label: "Assigné",
        icon: User,
      },
      EN_TRAITEMENT: {
        color: "bg-purple-100 text-purple-800 border-purple-200",
        label: "En traitement",
        icon: Clock,
      },
      EN_VALIDATION: {
        color: "bg-orange-100 text-orange-800 border-orange-200",
        label: "En validation",
        icon: AlertTriangle,
      },
      VALIDE: {
        color: "bg-green-100 text-green-800 border-green-200",
        label: "Validé",
        icon: CheckCircle,
      },
      CLOTURE: {
        color: "bg-green-50 text-green-700 border-green-200",
        label: "Clôturé",
        icon: CheckCircle,
      },
      REJETE: {
        color: "bg-red-100 text-red-800 border-red-200",
        label: "Rejeté",
        icon: AlertTriangle,
      },
    };
    return config[statut as keyof typeof config] || config.ENREGISTRE;
  };

  // ACTIONS WORKFLOW AVEC API
  const handleAction = async (
    dossierId: string,
    action: string,
    data?: Record<string, unknown>
  ) => {
    setLoadingActions((prev) => ({ ...prev, [dossierId]: true }));

    try {
      let endpoint = "";
      const method = "POST";

      switch (action) {
        case "view":
          router.push(`/dashboard/dossiers/${dossierId}`);
          break;
        case "edit":
          router.push(`/dashboard/dossiers/${dossierId}/editer`);
          break;
        case "assign":
          endpoint = `/api/dossiers/${dossierId}/attribuer`;
          break;
        case "take-charge":
          endpoint = `/api/dossiers/${dossierId}/prendre-en-charge`;
          break;
        case "submit":
          endpoint = `/api/dossiers/${dossierId}/soumettre`;
          break;
        case "validate":
          endpoint = `/api/dossiers/${dossierId}/valider`;
          break;
        case "reject":
          endpoint = `/api/dossiers/${dossierId}/rejeter`;
          break;
        case "close":
          endpoint = `/api/dossiers/${dossierId}/cloturer`;
          break;
        default:
          break;
      }

      if (endpoint) {
        const result = await apiCall(endpoint, {
          method,
          body: JSON.stringify(data),
        });

        if (!result.success) {
          throw new Error(result.error || `Erreur lors de l'action ${action}`);
        }

        onDossierUpdate?.();
      }
    } catch (error) {
      console.error(`Erreur action ${action}:`, error);
    } finally {
      setLoadingActions((prev) => ({ ...prev, [dossierId]: false }));
      setActionMenu(null);
    }
  };

  // Vérifier les permissions pour les actions
  const canAssign = (_dossier: Dossier) => {
    return (
      currentUser?.role === "DIRECTEUR_CABINET" ||
      currentUser?.role === "SUPER_ADMIN"
    );
  };
  const canTakeCharge = (dossier: Dossier) => {
    return (
      (currentUser?.role === "CONSEILLER" ||
        currentUser?.role === "CHARGE_ETUDES") &&
      dossier.assigneA?.id === currentUser?.id
    );
  };

  const canSubmit = (dossier: Dossier) => {
    return (
      (currentUser?.role === "CONSEILLER" ||
        currentUser?.role === "CHARGE_ETUDES") &&
      dossier.traitePar?.id === currentUser?.id
    );
  };

  const canValidate = (_dossier: Dossier) => {
    return (
      currentUser?.role === "DIRECTEUR_CABINET" ||
      currentUser?.role === "MINISTRE_FINANCES" ||
      currentUser?.role === "SUPER_ADMIN"
    );
  };

  const canClose = (_dossier: Dossier) => {
    return currentUser?.role === "SUPER_ADMIN";
  };

  const getAvailableActions = (dossier: Dossier) => {
    const actions = [];

    // Actions de base
    actions.push({
      id: "view",
      label: "Voir détails",
      icon: Eye,
      color: "text-gray-700",
    });
    actions.push({
      id: "edit",
      label: "Modifier",
      icon: Edit,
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

      case "ATTRIBUE":
        if (canTakeCharge(dossier)) {
          actions.push({
            id: "take-charge",
            label: "Prendre en charge",
            icon: CheckCircle,
            color: "text-green-600",
          });
        }
        break;

      case "EN_TRAITEMENT":
        if (canSubmit(dossier)) {
          actions.push({
            id: "submit",
            label: "Soumettre validation",
            icon: Send,
            color: "text-orange-600",
          });
        }
        break;

      case "EN_VALIDATION":
        if (canValidate(dossier)) {
          actions.push({
            id: "validate",
            label: "Valider",
            icon: Shield,
            color: "text-green-600",
          });
          actions.push({
            id: "reject",
            label: "Rejeter",
            icon: AlertTriangle,
            color: "text-red-600",
          });
        }
        break;

      case "VALIDE":
        if (canClose(dossier)) {
          actions.push({
            id: "close",
            label: "Clôturer",
            icon: Archive,
            color: "text-purple-600",
          });
        }
        break;
    }

    // Action de suppression (seulement pour certains rôles)
    if (currentUser?.role === "SUPER_ADMIN") {
      actions.push({
        id: "delete",
        label: "Supprimer",
        icon: Trash2,
        color: "text-red-600",
      });
    }

    return actions;
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      {/* En-tête du tableau */}
      <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">
            Liste des Dossiers
          </h3>
          <div className="flex items-center space-x-2 text-sm text-gray-500">
            <span>{dossiers.length} dossier(s)</span>
          </div>
        </div>
      </div>

      {/* Tableau */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 bg-white">
              <th className="text-left py-4 px-6 text-xs font-semibold text-gray-600 uppercase tracking-wider w-48">
                Dossier
              </th>
              <th className="text-left py-4 px-6 text-xs font-semibold text-gray-600 uppercase tracking-wider">
                Objet & Coordination
              </th>
              <th className="text-left py-4 px-6 text-xs font-semibold text-gray-600 uppercase tracking-wider w-40">
                Expéditeur
              </th>
              <th className="text-left py-4 px-6 text-xs font-semibold text-gray-600 uppercase tracking-wider w-32">
                Priorité
              </th>
              <th className="text-left py-4 px-6 text-xs font-semibold text-gray-600 uppercase tracking-wider w-40">
                Statut
              </th>
              <th className="text-left py-4 px-6 text-xs font-semibold text-gray-600 uppercase tracking-wider w-48">
                Assigné à
              </th>
              <th className="text-left py-4 px-6 text-xs font-semibold text-gray-600 uppercase tracking-wider w-40">
                Dates
              </th>
              <th className="text-left py-4 px-6 text-xs font-semibold text-gray-600 uppercase tracking-wider w-20">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {dossiers.map((dossier) => {
              const statusConfig = getStatusConfig(dossier.statut);
              const priorityConfig = formatPriority(dossier.priorite);
              const StatusIcon = statusConfig.icon;
              const isActionMenuOpen = actionMenu === dossier.id;
              const isLoading = loadingActions[dossier.id];
              const availableActions = getAvailableActions(dossier);

              return (
                <tr
                  key={dossier.id}
                  className={cn(
                    "hover:bg-blue-50 transition-colors group",
                    selectedDossier === dossier.id && "bg-blue-50"
                  )}
                >
                  {/* Numéro du dossier */}
                  <td className="py-4 px-6">
                    <div className="flex items-center space-x-3">
                      {getPriorityIcon(dossier.priorite)}
                      <div>
                        <p className="text-sm font-semibold text-gray-900 font-mono">
                          {dossier.numero}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {formatDateTime(dossier.dateDepot)}
                        </p>
                      </div>
                    </div>
                  </td>

                  {/* Objet et Coordination */}
                  <td className="py-4 px-6">
                    <div className="max-w-md">
                      <p
                        className="text-sm text-gray-900 font-medium line-clamp-2 mb-2 cursor-pointer hover:text-blue-600 transition-colors"
                        onClick={() => handleAction(dossier.id, "view")}
                      >
                        {dossier.objet}
                      </p>
                      {dossier.description && (
                        <p className="text-xs text-gray-500 line-clamp-1 mb-2">
                          {dossier.description}
                        </p>
                      )}
                      <div className="flex items-center space-x-1 text-xs text-gray-500">
                        <Building className="w-3 h-3" />
                        <span>{dossier.coordination?.nom}</span>
                      </div>
                    </div>
                  </td>

                  {/* Expéditeur */}
                  <td className="py-4 px-6">
                    <div className="flex items-center space-x-2">
                      <User className="w-4 h-4 text-gray-400" />
                      <div>
                        <p className="text-sm text-gray-900 font-medium line-clamp-1">
                          {dossier.nomExpediteur}
                        </p>
                        <p className="text-xs text-gray-500 capitalize">
                          {dossier.typeExpediteur.toLowerCase()}
                        </p>
                        {dossier.contactExpediteur && (
                          <div className="flex items-center space-x-1 mt-1">
                            <Mail className="w-3 h-3 text-gray-400" />
                            <span className="text-xs text-gray-400 truncate max-w-32">
                              {dossier.contactExpediteur}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Priorité */}
                  <td className="py-4 px-6">
                    <div className="flex items-center space-x-2">
                      {getPriorityIcon(dossier.priorite)}
                      <span
                        className={cn(
                          "inline-flex px-3 py-1 rounded-full text-xs font-semibold border",
                          priorityConfig.color
                        )}
                      >
                        {priorityConfig.label}
                      </span>
                    </div>
                  </td>

                  {/* Statut */}
                  <td className="py-4 px-6">
                    <div className="flex items-center space-x-2">
                      <StatusIcon className="w-4 h-4" />
                      <span
                        className={cn(
                          "inline-flex px-3 py-1 rounded-full text-xs font-semibold border",
                          statusConfig.color
                        )}
                      >
                        {statusConfig.label}
                      </span>
                    </div>
                  </td>

                  {/* Assigné à */}
                  <td className="py-4 px-6">
                    {dossier.assigneA ? (
                      <div className="flex items-center space-x-2">
                        <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center">
                          <span className="text-xs font-semibold text-white">
                            {dossier.assigneA.prenom?.charAt(0)}
                            {dossier.assigneA.nom.charAt(0)}
                          </span>
                        </div>
                        <div>
                          <p className="text-sm text-gray-900 font-medium">
                            {dossier.assigneA.prenom} {dossier.assigneA.nom}
                          </p>
                          {dossier.dateAttribution && (
                            <p className="text-xs text-gray-500">
                              {formatDateTime(dossier.dateAttribution)}
                            </p>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="text-center">
                        <span className="text-sm text-gray-400 italic block mb-1">
                          Non assigné
                        </span>
                        {canAssign(dossier) && (
                          <button
                            onClick={() => handleAction(dossier.id, "assign")}
                            className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                          >
                            Assigner
                          </button>
                        )}
                      </div>
                    )}
                  </td>

                  {/* Dates importantes */}
                  <td className="py-4 px-6">
                    <div className="space-y-1">
                      <div className="text-xs">
                        <span className="text-gray-500">Dépôt: </span>
                        <span className="text-gray-900 font-medium">
                          {formatDateTime(dossier.dateDepot)}
                        </span>
                      </div>
                      {dossier.datePriseEnCharge && (
                        <div className="text-xs">
                          <span className="text-gray-500">
                            Prise en charge:{" "}
                          </span>
                          <span className="text-gray-900 font-medium">
                            {formatDateTime(dossier.datePriseEnCharge)}
                          </span>
                        </div>
                      )}
                      {dossier.dateValidation && (
                        <div className="text-xs">
                          <span className="text-gray-500">Validation: </span>
                          <span className="text-green-600 font-medium">
                            {formatDateTime(dossier.dateValidation)}
                          </span>
                        </div>
                      )}
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="py-4 px-6">
                    <div className="relative">
                      {isLoading ? (
                        <div className="p-2">
                          <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                        </div>
                      ) : (
                        <>
                          <button
                            onClick={() =>
                              setActionMenu(
                                isActionMenuOpen ? null : dossier.id
                              )
                            }
                            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>

                          {isActionMenuOpen && (
                            <div className="absolute right-0 top-10 z-10 w-56 bg-white rounded-xl border border-gray-200 shadow-lg py-2">
                              {availableActions.map((action) => (
                                <button
                                  key={action.id}
                                  onClick={() =>
                                    handleAction(dossier.id, action.id)
                                  }
                                  className={cn(
                                    "flex items-center space-x-3 w-full px-4 py-2 text-sm transition-colors",
                                    action.color,
                                    action.id === "delete"
                                      ? "hover:bg-red-50"
                                      : "hover:bg-gray-50"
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
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-600">
            Affichage de 1 à {dossiers.length} sur {dossiers.length} dossiers
          </p>
          <div className="flex items-center space-x-2">
            <button className="px-3 py-1 text-sm text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
              Précédent
            </button>
            <span className="px-3 py-1 text-sm text-gray-600">Page 1</span>
            <button className="px-3 py-1 text-sm text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
              Suivant
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
