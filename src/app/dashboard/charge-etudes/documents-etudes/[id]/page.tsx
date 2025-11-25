// src/app/dashboard/charge-etudes/documents-etudes/[id]/page.tsx

"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  FileText,
  Download,
  Eye,
  Calendar,
  User,
  Edit,
  CheckCircle,
  XCircle,
  Loader2,
  BarChart3,
  Building,
} from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/hooks/useApi";

interface DocumentEtude {
  id: string;
  titre: string;
  type: string;
  contenu: string;
  auteur: {
    id: string;
    nom: string;
    prenom?: string;
    email: string;
  };
  dossier?: {
    id: string;
    numero: string;
    objet: string;
    coordination: {
      nom: string;
    };
  };
  dateCreation: string;
  dateMiseAJour: string;
  estValide: boolean;
  validePar?: string;
  dateValidation?: string;
  commentairesValidation?: string;
  version: number;
  estVersionCourante: boolean;
}

export default function DocumentEtudeDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { apiCall } = useApi();

  const [document, setDocument] = useState<DocumentEtude | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"contenu" | "metadonnees">(
    "contenu"
  );

  const documentId = params.id as string;

  const chargerDocument = async () => {
    try {
      setIsLoading(true);
      const response = await apiCall(`/api/documents/${documentId}`);

      if (response.success && response.data) {
        setDocument(response.data as DocumentEtude);
      } else {
        throw new Error(response.error || "Erreur lors du chargement");
      }
    } catch (error) {
      console.error("Erreur chargement document:", error);
      toast.error("Erreur lors du chargement du document");
      router.push("/dashboard/charge-etudes/documents-etudes");
    } finally {
      setIsLoading(false);
    }
  };

  const telechargerDocument = async () => {
    try {
      const response = await apiCall(`/api/documents/${documentId}/export`);

      if (
        response.success &&
        response.data &&
        typeof response.data === "object"
      ) {
        const data = response.data as { url?: string };
        if (data.url && typeof data.url === "string") {
          window.open(data.url, "_blank");
        } else {
          const blob = new Blob([document?.contenu || ""], {
            type: "text/plain",
          });
          const url = window.URL.createObjectURL(blob);
          window.open(url, "_blank");
        }
      } else {
        throw new Error(response.error || "Erreur lors du téléchargement");
      }
    } catch (error) {
      console.error("Erreur téléchargement:", error);
      toast.error("Erreur lors du téléchargement");
    }
  };

  useEffect(() => {
    const loadData = async () => {
      if (documentId) {
        await chargerDocument();
      }
    };
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documentId]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50/50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600 text-lg font-medium">
            Chargement du document...
          </p>
        </div>
      </div>
    );
  }

  if (!document) {
    return (
      <div className="min-h-screen bg-gray-50/50 flex items-center justify-center">
        <div className="text-center">
          <XCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <p className="text-gray-600 text-lg font-medium">
            Document non trouvé
          </p>
          <button
            onClick={() =>
              router.push("/dashboard/charge-etudes/documents-etudes")
            }
            className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Retour aux documents
          </button>
        </div>
      </div>
    );
  }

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
                    router.push("/dashboard/charge-etudes/documents-etudes")
                  }
                  className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
                >
                  <ArrowLeft className="w-5 h-5" />
                  <span className="font-medium">Retour</span>
                </button>

                <div className="flex items-center space-x-3">
                  <span className="px-3 py-1.5 bg-blue-100 text-blue-800 text-xs font-semibold rounded-full border border-blue-200">
                    {document.type}
                  </span>
                  <span
                    className={`px-3 py-1.5 text-xs font-semibold rounded-full border ${
                      document.estValide
                        ? "bg-green-100 text-green-800 border-green-200"
                        : "bg-yellow-100 text-yellow-800 border-yellow-200"
                    }`}
                  >
                    {document.estValide ? "Validé" : "En attente"}
                  </span>
                  <span className="px-3 py-1.5 bg-gray-100 text-gray-800 text-xs font-semibold rounded-full border border-gray-200">
                    Version {document.version}
                  </span>
                </div>
              </div>

              <h1 className="text-2xl font-bold text-gray-900 mb-4">
                {document.titre}
              </h1>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="flex items-center space-x-3">
                  <User className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Auteur</p>
                    <p className="font-medium text-gray-900">
                      {document.auteur.prenom} {document.auteur.nom}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <Calendar className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Créé le</p>
                    <p className="font-medium text-gray-900">
                      {new Date(document.dateCreation).toLocaleDateString(
                        "fr-FR"
                      )}
                    </p>
                  </div>
                </div>

                {document.dossier && (
                  <div className="flex items-center space-x-3">
                    <Building className="w-5 h-5 text-gray-400" />
                    <div>
                      <p className="text-sm text-gray-500">Dossier</p>
                      <p className="font-medium text-gray-900">
                        {document.dossier.numero}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center space-x-3 ml-6">
              <button
                onClick={telechargerDocument}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Télécharger</span>
              </button>

              <button
                onClick={() =>
                  router.push(
                    `/dashboard/charge-etudes/documents-etudes/${documentId}/editer`
                  )
                }
                className="flex items-center space-x-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
              >
                <Edit className="w-4 h-4" />
                <span>Modifier</span>
              </button>
            </div>
          </div>
        </div>

        {/* Navigation par onglets */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 px-6">
              {[
                { id: "contenu" as const, name: "Contenu", icon: FileText },
                {
                  id: "metadonnees" as const,
                  name: "Métadonnées",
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
            {activeTab === "contenu" && (
              <div className="prose max-w-none">
                <div className="bg-gray-50 rounded-lg p-6 border border-gray-200">
                  <pre className="whitespace-pre-wrap font-sans text-gray-900">
                    {document.contenu}
                  </pre>
                </div>
              </div>
            )}

            {activeTab === "metadonnees" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    Informations générales
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Type de document:</span>
                      <span className="font-medium">{document.type}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Version:</span>
                      <span className="font-medium">{document.version}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Version courante:</span>
                      <span className="font-medium">
                        {document.estVersionCourante ? "Oui" : "Non"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Statut:</span>
                      <span
                        className={`font-medium ${
                          document.estValide
                            ? "text-green-600"
                            : "text-yellow-600"
                        }`}
                      >
                        {document.estValide
                          ? "Validé"
                          : "En attente de validation"}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    Dates
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Création:</span>
                      <span className="font-medium">
                        {new Date(document.dateCreation).toLocaleDateString(
                          "fr-FR"
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">
                        Dernière modification:
                      </span>
                      <span className="font-medium">
                        {new Date(document.dateMiseAJour).toLocaleDateString(
                          "fr-FR"
                        )}
                      </span>
                    </div>
                    {document.dateValidation && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Validation:</span>
                        <span className="font-medium">
                          {new Date(document.dateValidation).toLocaleDateString(
                            "fr-FR"
                          )}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {document.dossier && (
                  <div className="md:col-span-2">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">
                      Dossier associé
                    </h3>
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-blue-900">
                            {document.dossier.numero}
                          </p>
                          <p className="text-blue-700">
                            {document.dossier.objet}
                          </p>
                          <p className="text-sm text-blue-600">
                            Coordination: {document.dossier.coordination.nom}
                          </p>
                        </div>
                        <button
                          onClick={() =>
                            router.push(
                              `/dashboard/charge-etudes/mes-dossiers/${document.dossier?.id}`
                            )
                          }
                          className="flex items-center space-x-2 px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                          <span>Voir le dossier</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {document.estValide && document.validePar && (
                  <div className="md:col-span-2">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">
                      Validation
                    </h3>
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                      <div className="flex items-center space-x-3">
                        <CheckCircle className="w-5 h-5 text-green-600" />
                        <div>
                          <p className="font-medium text-green-900">
                            Validé par {document.validePar}
                          </p>
                          {document.commentairesValidation && (
                            <p className="text-green-700 mt-1">
                              {document.commentairesValidation}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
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
