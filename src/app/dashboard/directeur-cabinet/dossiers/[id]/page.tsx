// src/app/dashboard/directeur-cabinet/dossiers/[id]/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Download,
  Printer,
  User,
  Calendar,
  FileText,
  Clock,
  CheckCircle,
  AlertTriangle,
  Mail,
  MapPin,
  Building,
  Target,
  Shield,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/hooks/useApi";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { cn } from "@/lib/utils";

interface DossierDetail {
  id: string;
  numero: string;
  objet: string;
  description?: string;
  typeExpediteur: string;
  nomExpediteur: string;
  contactExpediteur?: string;
  adresseExpediteur?: string;
  priorite: string;
  statut: string;
  coordination: {
    id: string;
    nom: string;
    couleur?: string;
  };
  assigneA?: {
    id: string;
    nom: string;
    prenom?: string;
    email?: string;
  };
  traitePar?: {
    id: string;
    nom: string;
    prenom?: string;
  };
  dateDepot: string;
  dateEnregistrement: string;
  dateAttribution?: string;
  datePriseEnCharge?: string;
  dateSoumission?: string;
  dateValidation?: string;
  dateCloture?: string;
  recommandation?: string;
  decisionFinale?: string;
  commentairesValidation?: string;
  estEnRetard: boolean;
  motsCles: string[];
  documents: Array<{
    id: string;
    type: string;
    titre: string;
    dateCreation: string;
    auteur: {
      nom: string;
      prenom?: string;
    };
  }>;
  actionsTraitement: Array<{
    id: string;
    typeAction: string;
    description: string;
    dateCreation: string;
    utilisateur: {
      nom: string;
      prenom?: string;
      role: string;
    };
  }>;
  _count: {
    documents: number;
    actionsTraitement: number;
  };
}

interface ApiDossierResponse {
  success: boolean;
  data?: DossierDetail;
  error?: string;
}

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function DossierDetailPageDC({ params }: PageProps) {
  const router = useRouter();
  const { apiCall } = useApi();
  const { isLoading: authLoading, isAuthenticated } = useRequireAuth();

  const [dossier, setDossier] = useState<DossierDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("informations");

  // Chargement des données du dossier
  useEffect(() => {
    if (authLoading || !isAuthenticated) return;

    const loadDossierDetail = async () => {
      try {
        setIsLoading(true);
        const { id } = await params;

        const response = (await apiCall(
          `/api/dossiers/${id}`
        )) as ApiDossierResponse;

        if (response.success && response.data) {
          setDossier(response.data);
        } else {
          throw new Error(response.error || "Erreur lors du chargement");
        }
      } catch (error: unknown) {
        console.error("Erreur chargement détail dossier:", error);
        const errorMessage =
          error instanceof Error
            ? error.message
            : "Erreur lors du chargement du dossier";
        toast.error(errorMessage);

        // Redirection en cas d'erreur
        router.push("/dashboard/directeur-cabinet/dossiers");
      } finally {
        setIsLoading(false);
      }
    };

    loadDossierDetail();
  }, [apiCall, authLoading, isAuthenticated, params, router]);

  // ACTIONS SPÉCIFIQUES DIRECTEUR CABINET
  const handleAssign = () => {
    router.push(
      `/dashboard/directeur-cabinet/dossiers/attribution?dossier=${dossier?.id}`
    );
  };

  const handleValidate = () => {
    router.push(
      `/dashboard/directeur-cabinet/dossiers/validation?dossier=${dossier?.id}`
    );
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
      ARCHIVE: {
        color: "bg-gray-100 text-gray-600 border-gray-300",
        label: "Archivé",
        icon: FileText,
      },
    };
    return config[statut as keyof typeof config] || config.ENREGISTRE;
  };

  const getPriorityConfig = (priorite: string) => {
    const config = {
      URGENT: {
        color: "bg-red-100 text-red-800 border-red-200",
        label: "Urgent",
      },
      ELEVEE: {
        color: "bg-orange-100 text-orange-800 border-orange-200",
        label: "Élevée",
      },
      NORMAL: {
        color: "bg-blue-100 text-blue-800 border-blue-200",
        label: "Normale",
      },
      BASSE: {
        color: "bg-gray-100 text-gray-800 border-gray-200",
        label: "Basse",
      },
    };
    return config[priorite as keyof typeof config] || config.NORMAL;
  };

  // ACTIONS DISPONIBLES SELON STATUT
  const getAvailableActions = () => {
    if (!dossier) return [];

    const actions = [];

    // Actions d'attribution
    if (dossier.statut === "ATTENTE_ATTRIBUTION") {
      actions.push({
        id: "assign",
        label: "Attribuer le dossier",
        icon: Users,
        color: "bg-blue-600 hover:bg-blue-700 text-white",
        onClick: handleAssign,
      });
    }

    // Actions de validation
    if (dossier.statut === "EN_VALIDATION") {
      actions.push({
        id: "validate",
        label: "Valider/Rejeter",
        icon: CheckCircle,
        color: "bg-green-600 hover:bg-green-700 text-white",
        onClick: handleValidate,
      });
    }

    return actions;
  };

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
          <p className="text-gray-600">Chargement du dossier...</p>
        </div>
      </div>
    );
  }

  if (!dossier) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Dossier non trouvé
          </h2>
          <p className="text-gray-600 mb-4">
            Le dossier demandé n'existe pas ou vous n'y avez pas accès.
          </p>
          <button
            onClick={() => router.push("/dashboard/directeur-cabinet/dossiers")}
            className="px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
          >
            Retour aux dossiers
          </button>
        </div>
      </div>
    );
  }

  const statusConfig = getStatusConfig(dossier.statut);
  const priorityConfig = getPriorityConfig(dossier.priorite);
  const StatusIcon = statusConfig.icon;
  const availableActions = getAvailableActions();

  return (
    <div className="space-y-6">
      {/* En-tête adapté Directeur de Cabinet */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-2xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={() =>
                router.push("/dashboard/directeur-cabinet/dossiers")
              }
              className="p-2 text-blue-100 hover:text-white hover:bg-blue-500 rounded-xl transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-2xl font-bold">Dossier {dossier.numero}</h1>
              <p className="text-blue-100 mt-1">{dossier.objet}</p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => toast.info("Fonctionnalité d'impression à venir")}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-500 text-white rounded-xl hover:bg-blue-400 transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimer</span>
            </button>
            <button
              onClick={() => toast.info("Fonctionnalité d'export à venir")}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-500 text-white rounded-xl hover:bg-blue-400 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Exporter</span>
            </button>

            {/* Actions spécifiques Directeur de Cabinet */}
            {availableActions.map((action) => {
              const ActionIcon = action.icon;
              return (
                <button
                  key={action.id}
                  onClick={action.onClick}
                  className={cn(
                    "flex items-center space-x-2 px-4 py-2 rounded-xl transition-colors font-semibold",
                    action.color
                  )}
                >
                  <ActionIcon className="w-4 h-4" />
                  <span>{action.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Badges d'état */}
        <div className="flex items-center space-x-4 mt-4">
          <span
            className={cn(
              "inline-flex items-center space-x-2 px-4 py-2 rounded-full text-sm font-semibold border-2",
              statusConfig.color
            )}
          >
            <StatusIcon className="w-4 h-4" />
            <span>{statusConfig.label}</span>
          </span>

          <span
            className={cn(
              "inline-flex items-center space-x-2 px-4 py-2 rounded-full text-sm font-semibold border-2",
              priorityConfig.color
            )}
          >
            <Target className="w-4 h-4" />
            <span>{priorityConfig.label}</span>
          </span>

          {dossier.estEnRetard && (
            <span className="inline-flex items-center space-x-2 px-4 py-2 bg-red-100 text-red-800 rounded-full text-sm font-semibold border-2 border-red-200">
              <AlertTriangle className="w-4 h-4" />
              <span>En retard</span>
            </span>
          )}
        </div>
      </div>

      {/* Navigation par onglets */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {[
              { id: "informations", label: "Informations", icon: FileText },
              {
                id: "documents",
                label: `Documents (${dossier._count.documents})`,
                icon: FileText,
              },
              {
                id: "historique",
                label: `Historique (${dossier._count.actionsTraitement})`,
                icon: Clock,
              },
              { id: "timeline", label: "Chronologie", icon: Calendar },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 transition-colors",
                  activeTab === tab.id
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700"
                )}
              >
                <tab.icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {activeTab === "informations" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Colonne principale */}
              <div className="lg:col-span-2 space-y-6">
                {/* Carte informations dossier */}
                <div className="bg-gray-50 rounded-2xl border border-gray-200 p-6">
                  <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center space-x-2">
                    <FileText className="w-5 h-5 text-blue-600" />
                    <span>Informations principales</span>
                  </h2>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Objet du dossier
                      </label>
                      <p className="text-lg font-semibold text-gray-900 leading-relaxed">
                        {dossier.objet}
                      </p>
                    </div>

                    {dossier.description && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Description détaillée
                        </label>
                        <p className="text-gray-700 leading-relaxed bg-white p-4 rounded-xl border">
                          {dossier.description}
                        </p>
                      </div>
                    )}

                    {dossier.motsCles.length > 0 && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Mots-clés
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {dossier.motsCles.map((mot, index) => (
                            <span
                              key={index}
                              className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium"
                            >
                              {mot}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Carte expéditeur améliorée */}
                <div className="bg-gray-50 rounded-2xl border border-gray-200 p-6">
                  <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center space-x-2">
                    <User className="w-5 h-5 text-green-600" />
                    <span>Informations de l'expéditeur</span>
                  </h2>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Type d'expéditeur
                        </label>
                        <div className="flex items-center space-x-2">
                          <Shield className="w-4 h-4 text-gray-400" />
                          <span className="text-gray-900 font-medium capitalize">
                            {dossier.typeExpediteur.toLowerCase()}
                          </span>
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Nom complet
                        </label>
                        <p className="text-gray-900 font-semibold text-lg">
                          {dossier.nomExpediteur}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      {dossier.contactExpediteur && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Contact
                          </label>
                          <div className="flex items-center space-x-2 text-gray-900">
                            <Mail className="w-4 h-4 text-gray-400" />
                            <span>{dossier.contactExpediteur}</span>
                          </div>
                        </div>
                      )}

                      {dossier.adresseExpediteur && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Adresse
                          </label>
                          <div className="flex items-center space-x-2 text-gray-900">
                            <MapPin className="w-4 h-4 text-gray-400" />
                            <span>{dossier.adresseExpediteur}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Colonne latérale améliorée */}
              <div className="space-y-6">
                {/* Carte coordination */}
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl border border-blue-200 p-6">
                  <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center space-x-2">
                    <Building className="w-5 h-5 text-blue-600" />
                    <span>Coordination</span>
                  </h2>

                  <div className="flex items-center space-x-3 p-4 bg-white rounded-xl border">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold"
                      style={{
                        backgroundColor:
                          dossier.coordination.couleur || "#3B82F6",
                        fontSize: "1.25rem",
                      }}
                    >
                      {dossier.coordination.nom
                        .split(" ")
                        .map((word) => word[0])
                        .join("")}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">
                        {dossier.coordination.nom}
                      </p>
                      <p className="text-sm text-gray-600">
                        Coordination assignée
                      </p>
                    </div>
                  </div>
                </div>

                {/* Carte assignation */}
                {dossier.assigneA && (
                  <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-2xl border border-green-200 p-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center space-x-2">
                      <Users className="w-5 h-5 text-green-600" />
                      <span>Assigné à</span>
                    </h2>

                    <div className="flex items-center space-x-3 p-4 bg-white rounded-xl border">
                      <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center">
                        <span className="text-sm font-semibold text-white">
                          {dossier.assigneA.prenom?.charAt(0) || ""}
                          {dossier.assigneA.nom.charAt(0)}
                        </span>
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">
                          {dossier.assigneA.prenom} {dossier.assigneA.nom}
                        </p>
                        <p className="text-sm text-gray-600">
                          Chargé du traitement
                        </p>
                        {dossier.assigneA.email && (
                          <p className="text-xs text-blue-600">
                            {dossier.assigneA.email}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Carte décision */}
                {(dossier.recommandation || dossier.decisionFinale) && (
                  <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-2xl border border-purple-200 p-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center space-x-2">
                      <Target className="w-5 h-5 text-purple-600" />
                      <span>Décision</span>
                    </h2>

                    <div className="space-y-3">
                      {dossier.recommandation && (
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">
                            Recommandation
                          </label>
                          <span className="inline-block px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm font-medium capitalize">
                            {dossier.recommandation
                              .toLowerCase()
                              .replace("_", " ")}
                          </span>
                        </div>
                      )}

                      {dossier.decisionFinale && (
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">
                            Décision finale
                          </label>
                          <p className="text-sm text-gray-900 font-medium">
                            {dossier.decisionFinale}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Autres onglets à implémenter */}
          {activeTab !== "informations" && (
            <div className="text-center py-12">
              <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {activeTab === "documents" && "Documents du dossier"}
                {activeTab === "historique" && "Historique des actions"}
                {activeTab === "timeline" && "Chronologie détaillée"}
              </h3>
              <p className="text-gray-600">
                Cette fonctionnalité sera disponible prochainement.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
