// src/app/dashboard/charge-etudes/mes-dossiers/[id]/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  FileText,
  Clock,
  User,
  Building,
  Calendar,
  Edit,
  CheckCircle,
  AlertTriangle,
  Loader2,
  Download,
  Eye,
  BarChart3,
} from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/hooks/useApi";
import { useAuth } from "@/hooks/useAuth";
import {
  StatutDossier,
  PrioriteDossier,
  TypeRecommandation,
} from "@prisma/client";

interface DossierDetail {
  id: string;
  numero: string;
  objet: string;
  description?: string;
  typeExpediteur: string;
  nomExpediteur: string;
  contactExpediteur?: string;
  adresseExpediteur?: string;
  statut: StatutDossier;
  priorite: PrioriteDossier;
  dateEnregistrement: string;
  dateAttribution?: string;
  datePriseEnCharge?: string;
  dateSoumission?: string;
  dateValidation?: string;
  dateCloture?: string;
  recommandation?: TypeRecommandation;
  decisionFinale?: string;
  commentairesValidation?: string;
  delaiTraitementMax: number;
  estEnRetard: boolean;
  motifsRetard?: string;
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
  courrierOrigine?: {
    id: string;
    numero: string;
    objet: string;
  };
  documents: Array<{
    id: string;
    type: string;
    titre: string;
    dateCreation: string;
    auteur: {
      nom: string;
      prenom?: string;
    };
    estValide: boolean;
  }>;
  actionsTraitement: Array<{
    id: string;
    typeAction: string;
    description?: string;
    dateCreation: string;
    utilisateur: {
      nom: string;
      prenom?: string;
    };
  }>;
}

export default function DossierDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { apiCall } = useApi();
  const { user } = useAuth();

  const [dossier, setDossier] = useState<DossierDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isTakingCharge, setIsTakingCharge] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "details" | "documents" | "historique"
  >("details");

  const dossierId = params.id as string;

  const chargerDossier = async () => {
    try {
      setIsLoading(true);
      const response = await apiCall(`/api/dossiers/${dossierId}`);

      if (response.success && response.data) {
        setDossier(response.data as DossierDetail);
      } else {
        throw new Error(response.error || "Erreur lors du chargement");
      }
    } catch (error) {
      console.error("Erreur chargement dossier:", error);
      toast.error("Erreur lors du chargement du dossier");
      router.push("/dashboard/charge-etudes/mes-dossiers");
    } finally {
      setIsLoading(false);
    }
  };

  const prendreEnCharge = async () => {
    try {
      setIsTakingCharge(true);
      const response = await apiCall(
        `/api/dossiers/${dossierId}/prendre-en-charge`,
        {
          method: "POST",
        }
      );

      if (response.success) {
        toast.success("Dossier pris en charge avec succès");
        await chargerDossier(); // Recharger les données
      } else {
        throw new Error(response.error || "Erreur lors de la prise en charge");
      }
    } catch (error) {
      console.error("Erreur prise en charge:", error);
      toast.error("Erreur lors de la prise en charge");
    } finally {
      setIsTakingCharge(false);
    }
  };

  const getStatutColor = (statut: StatutDossier) => {
    switch (statut) {
      case StatutDossier.ATTENTE_ATTRIBUTION:
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case StatutDossier.ATTRIBUE:
        return "bg-blue-100 text-blue-800 border-blue-200";
      case StatutDossier.EN_TRAITEMENT:
        return "bg-orange-100 text-orange-800 border-orange-200";
      case StatutDossier.EN_VALIDATION:
        return "bg-purple-100 text-purple-800 border-purple-200";
      case StatutDossier.VALIDE:
        return "bg-green-100 text-green-800 border-green-200";
      case StatutDossier.CLOTURE:
        return "bg-emerald-100 text-emerald-800 border-emerald-200";
      case StatutDossier.REJETE:
        return "bg-red-100 text-red-800 border-red-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getPrioriteColor = (priorite: PrioriteDossier) => {
    switch (priorite) {
      case PrioriteDossier.URGENT:
        return "bg-red-100 text-red-800 border-red-200";
      case PrioriteDossier.ELEVEE:
        return "bg-orange-100 text-orange-800 border-orange-200";
      case PrioriteDossier.NORMAL:
        return "bg-blue-100 text-blue-800 border-blue-200";
      case PrioriteDossier.BASSE:
        return "bg-gray-100 text-gray-800 border-gray-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getJoursRestants = () => {
    if (!dossier?.datePriseEnCharge || !dossier.delaiTraitementMax) return null;

    const datePriseEnCharge = new Date(dossier.datePriseEnCharge);
    const dateEcheance = new Date(datePriseEnCharge);
    dateEcheance.setDate(dateEcheance.getDate() + dossier.delaiTraitementMax);

    const aujourdhui = new Date();
    const diffTime = dateEcheance.getTime() - aujourdhui.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    return diffDays;
  };

useEffect(() => {
  const loadData = async () => {
    if (dossierId) {
      await chargerDossier();
    }
  };
  loadData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [dossierId]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50/50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600 text-lg font-medium">
            Chargement du dossier...
          </p>
        </div>
      </div>
    );
  }

  if (!dossier) {
    return (
      <div className="min-h-screen bg-gray-50/50 flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <p className="text-gray-600 text-lg font-medium">
            Dossier non trouvé
          </p>
          <button
            onClick={() => router.push("/dashboard/charge-etudes/mes-dossiers")}
            className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Retour aux dossiers
          </button>
        </div>
      </div>
    );
  }

  const joursRestants = getJoursRestants();
  const peutPrendreEnCharge = dossier.statut === StatutDossier.ATTRIBUE;
  const peutTraiter = dossier.statut === StatutDossier.EN_TRAITEMENT;
  const estAssignéAMoi = dossier.assigneA?.id === user?.id;

  return (
    <div className="min-h-screen bg-gray-50/50">
      <div className="space-y-6 p-6">
        {/* En-tête */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center space-x-4 mb-4">
                <button
                  onClick={() =>
                    router.push("/dashboard/charge-etudes/mes-dossiers")
                  }
                  className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
                >
                  <ArrowLeft className="w-5 h-5" />
                  <span className="font-medium">Retour</span>
                </button>

                <div className="flex items-center space-x-3">
                  <span className="text-sm font-mono text-blue-600 bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-200 font-semibold">
                    {dossier.numero}
                  </span>
                  <span
                    className={`px-3 py-1.5 text-xs font-semibold rounded-full border ${getPrioriteColor(
                      dossier.priorite
                    )}`}
                  >
                    {dossier.priorite}
                  </span>
                  <span
                    className={`px-3 py-1.5 text-xs font-semibold rounded-full border ${getStatutColor(
                      dossier.statut
                    )}`}
                  >
                    {dossier.statut}
                  </span>
                </div>
              </div>

              <h1 className="text-2xl font-bold text-gray-900 mb-4">
                {dossier.objet}
              </h1>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="flex items-center space-x-3">
                  <Building className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Coordination</p>
                    <p className="font-medium text-gray-900">
                      {dossier.coordination.nom}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <User className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Expéditeur</p>
                    <p className="font-medium text-gray-900">
                      {dossier.nomExpediteur}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <Calendar className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">
                      Date d'enregistrement
                    </p>
                    <p className="font-medium text-gray-900">
                      {new Date(dossier.dateEnregistrement).toLocaleDateString(
                        "fr-FR"
                      )}
                    </p>
                  </div>
                </div>
              </div>

              {joursRestants !== null && (
                <div
                  className={`mt-4 flex items-center space-x-2 text-sm font-medium ${
                    joursRestants < 0
                      ? "text-red-600"
                      : joursRestants <= 2
                      ? "text-orange-600"
                      : "text-green-600"
                  }`}
                >
                  <Clock className="w-4 h-4" />
                  <span>
                    {joursRestants < 0
                      ? `En retard de ${Math.abs(joursRestants)} jour(s)`
                      : `${joursRestants} jour(s) restant(s)`}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center space-x-3 ml-6">
              {peutPrendreEnCharge && estAssignéAMoi && (
                <button
                  onClick={prendreEnCharge}
                  disabled={isTakingCharge}
                  className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-blue-400 transition-colors"
                >
                  {isTakingCharge ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle className="w-4 h-4" />
                  )}
                  <span>Prendre en charge</span>
                </button>
              )}

              {peutTraiter && estAssignéAMoi && (
                <button
                  onClick={() =>
                    router.push(
                      `/dashboard/charge-etudes/mes-dossiers/${dossierId}/traiter`
                    )
                  }
                  className="flex items-center space-x-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
                >
                  <Edit className="w-4 h-4" />
                  <span>Traiter le dossier</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Navigation par onglets */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 px-6">
              {[
                { id: "details" as const, name: "Détails", icon: FileText },
                { id: "documents" as const, name: "Documents", icon: FileText },
                {
                  id: "historique" as const,
                  name: "Historique",
                  icon: BarChart3,
                },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center space-x-2 py-4 border-b-2 font-medium text-sm transition-colors ${
                    activeTab === tab.id
                      ? "border-blue-500 text-blue-600"
                      : "border-transparent text-gray-500 hover:text-gray-700"
                  }`}
                >
                  <tab.icon className="w-4 h-4" />
                  <span>{tab.name}</span>
                </button>
              ))}
            </nav>
          </div>

          <div className="p-6">
            {activeTab === "details" && (
              <div className="space-y-6">
                {dossier.description && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-3">
                      Description
                    </h3>
                    <p className="text-gray-700 bg-gray-50 rounded-lg p-4">
                      {dossier.description}
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-3">
                      Informations de contact
                    </h3>
                    <div className="space-y-2">
                      <p>
                        <span className="font-medium">Type:</span>{" "}
                        {dossier.typeExpediteur}
                      </p>
                      <p>
                        <span className="font-medium">Contact:</span>{" "}
                        {dossier.contactExpediteur || "Non spécifié"}
                      </p>
                      {dossier.adresseExpediteur && (
                        <p>
                          <span className="font-medium">Adresse:</span>{" "}
                          {dossier.adresseExpediteur}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-3">
                      Dates importantes
                    </h3>
                    <div className="space-y-2">
                      <p>
                        <span className="font-medium">Enregistrement:</span>{" "}
                        {new Date(
                          dossier.dateEnregistrement
                        ).toLocaleDateString("fr-FR")}
                      </p>
                      {dossier.dateAttribution && (
                        <p>
                          <span className="font-medium">Attribution:</span>{" "}
                          {new Date(dossier.dateAttribution).toLocaleDateString(
                            "fr-FR"
                          )}
                        </p>
                      )}
                      {dossier.datePriseEnCharge && (
                        <p>
                          <span className="font-medium">Prise en charge:</span>{" "}
                          {new Date(
                            dossier.datePriseEnCharge
                          ).toLocaleDateString("fr-FR")}
                        </p>
                      )}
                      {dossier.delaiTraitementMax && (
                        <p>
                          <span className="font-medium">Délai traitement:</span>{" "}
                          {dossier.delaiTraitementMax} jours
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {dossier.courrierOrigine && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-3">
                      Courrier d'origine
                    </h3>
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <p className="font-medium text-blue-900">
                        {dossier.courrierOrigine.numero}
                      </p>
                      <p className="text-blue-700">
                        {dossier.courrierOrigine.objet}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === "documents" && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Documents associés
                  </h3>
                  <button
                    onClick={() =>
                      router.push(
                        `/dashboard/charge-etudes/documents-etudes/nouvelle?dossierId=${dossierId}`
                      )
                    }
                    className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <FileText className="w-4 h-4" />
                    <span>Nouveau document</span>
                  </button>
                </div>

                {dossier.documents.length === 0 ? (
                  <div className="text-center py-8">
                    <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">
                      Aucun document associé à ce dossier
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {dossier.documents.map((document) => (
                      <div
                        key={document.id}
                        className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors"
                      >
                        <div className="flex items-center space-x-4">
                          <FileText className="w-5 h-5 text-gray-400" />
                          <div>
                            <p className="font-medium text-gray-900">
                              {document.titre}
                            </p>
                            <p className="text-sm text-gray-500">
                              {document.type} •{" "}
                              {new Date(
                                document.dateCreation
                              ).toLocaleDateString("fr-FR")}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span
                            className={`px-2 py-1 text-xs rounded-full ${
                              document.estValide
                                ? "bg-green-100 text-green-800"
                                : "bg-yellow-100 text-yellow-800"
                            }`}
                          >
                            {document.estValide ? "Validé" : "En attente"}
                          </span>
                          <button className="p-2 text-gray-400 hover:text-blue-600 transition-colors">
                            <Eye className="w-4 h-4" />
                          </button>
                          <button className="p-2 text-gray-400 hover:text-green-600 transition-colors">
                            <Download className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "historique" && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-6">
                  Historique des actions
                </h3>
                {dossier.actionsTraitement.length === 0 ? (
                  <div className="text-center py-8">
                    <BarChart3 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">Aucune action enregistrée</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {dossier.actionsTraitement.map((action) => (
                      <div
                        key={action.id}
                        className="flex items-start space-x-4 p-4 bg-gray-50 rounded-lg border border-gray-200"
                      >
                        <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-2">
                            <p className="font-medium text-gray-900">
                              {action.typeAction}
                            </p>
                            <p className="text-sm text-gray-500">
                              {new Date(action.dateCreation).toLocaleDateString(
                                "fr-FR"
                              )}
                            </p>
                          </div>
                          {action.description && (
                            <p className="text-gray-700">
                              {action.description}
                            </p>
                          )}
                          <p className="text-sm text-gray-500 mt-1">
                            Par {action.utilisateur.prenom}{" "}
                            {action.utilisateur.nom}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
