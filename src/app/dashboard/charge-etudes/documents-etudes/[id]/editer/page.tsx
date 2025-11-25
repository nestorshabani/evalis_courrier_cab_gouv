// src/app/dashboard/charge-etudes/documents-etudes/[id]/editer/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  FileText,
  Loader2,
  Calendar,
  User,
  Building,
  Eye,
} from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/hooks/useApi";

interface DocumentEtude {
  id: string;
  titre: string;
  type: string;
  contenu: string;
  dossier?: {
    id: string;
    numero: string;
    objet: string;
  };
  dateCreation: string;
  version: number;
}

export default function EditerDocumentEtudePage() {
  const params = useParams();
  const router = useRouter();
  const { apiCall } = useApi();

  const [document, setDocument] = useState<DocumentEtude | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    titre: "",
    type: "NOTE_TECHNIQUE",
    contenu: "",
  });

  const documentId = params.id as string;

  const typesDocument = [
    { value: "NOTE_TECHNIQUE", label: "Note Technique" },
    { value: "NOTE_INFORMATION", label: "Note d'Information" },
    { value: "RAPPORT_ANALYSE", label: "Rapport d'Analyse" },
    { value: "PROPOSITION_ARRETE", label: "Proposition d'Arrêté" },
  ];

  const chargerDocument = async () => {
    try {
      setIsLoading(true);
      const response = await apiCall(`/api/documents/${documentId}`);

      if (response.success && response.data) {
        const docData = response.data as DocumentEtude;
        setDocument(docData);
        setFormData({
          titre: docData.titre,
          type: docData.type,
          contenu: docData.contenu,
        });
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

  const sauvegarderDocument = async () => {
    if (!formData.titre.trim()) {
      toast.error("Le titre est obligatoire");
      return;
    }

    if (!formData.contenu.trim()) {
      toast.error("Le contenu est obligatoire");
      return;
    }

    try {
      setIsSaving(true);
      const response = await apiCall(`/api/documents/${documentId}`, {
        method: "PUT",
        body: JSON.stringify(formData),
      });

      if (response.success) {
        toast.success("Document mis à jour avec succès");
        router.push(`/dashboard/charge-etudes/documents-etudes/${documentId}`);
      } else {
        throw new Error(response.error || "Erreur lors de la sauvegarde");
      }
    } catch (error) {
      console.error("Erreur sauvegarde document:", error);
      toast.error("Erreur lors de la sauvegarde du document");
    } finally {
      setIsSaving(false);
    }
  };

  const handleChange = (champ: keyof typeof formData, valeur: string) => {
    setFormData((prev) => ({
      ...prev,
      [champ]: valeur,
    }));
  };

  useEffect(() => {
    if (documentId) {
      chargerDocument();
    }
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
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50/50">
      <div className="space-y-6 p-6">
        {/* En-tête */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() =>
                  router.push(
                    `/dashboard/charge-etudes/documents-etudes/${documentId}`
                  )
                }
                className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
                <span className="font-medium">Retour</span>
              </button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Modifier le document
                </h1>
                <p className="text-gray-600 mt-1">
                  Mettez à jour le contenu de votre document d'étude
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <button
                onClick={() =>
                  router.push(
                    `/dashboard/charge-etudes/documents-etudes/${documentId}`
                  )
                }
                className="flex items-center space-x-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <Eye className="w-4 h-4" />
                <span>Prévisualiser</span>
              </button>

              <button
                onClick={sauvegarderDocument}
                disabled={isSaving}
                className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:bg-blue-400 transition-all duration-200"
              >
                {isSaving ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Save className="w-5 h-5" />
                )}
                <span className="font-semibold">
                  {isSaving ? "Sauvegarde..." : "Sauvegarder"}
                </span>
              </button>
            </div>
          </div>

          {/* Métadonnées */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-6 pt-6 border-t border-gray-200">
            <div className="flex items-center space-x-3">
              <FileText className="w-5 h-5 text-gray-400" />
              <div>
                <p className="text-sm text-gray-500">Version</p>
                <p className="font-medium text-gray-900">{document.version}</p>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <Calendar className="w-5 h-5 text-gray-400" />
              <div>
                <p className="text-sm text-gray-500">Créé le</p>
                <p className="font-medium text-gray-900">
                  {new Date(document.dateCreation).toLocaleDateString("fr-FR")}
                </p>
              </div>
            </div>

            {document.dossier && (
              <>
                <div className="flex items-center space-x-3">
                  <Building className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Dossier</p>
                    <p className="font-medium text-gray-900">
                      {document.dossier.numero}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <User className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Objet</p>
                    <p className="font-medium text-gray-900 truncate">
                      {document.dossier.objet}
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Formulaire d'édition */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sticky top-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Configuration
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Type de document
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) => handleChange("type", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {typesDocument.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h4 className="text-sm font-medium text-blue-900 mb-2">
                    Conseils de rédaction
                  </h4>
                  <ul className="text-sm text-blue-700 space-y-1">
                    <li>• Structurez votre analyse</li>
                    <li>• Utilisez un langage technique</li>
                    <li>• Citez vos sources</li>
                    <li>• Proposez des recommandations</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-3 space-y-6">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Titre du document *
                </label>
                <input
                  type="text"
                  value={formData.titre}
                  onChange={(e) => handleChange("titre", e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg font-medium"
                  placeholder="Titre de votre document d'étude..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Contenu du document *
                </label>
                <textarea
                  value={formData.contenu}
                  onChange={(e) => handleChange("contenu", e.target.value)}
                  rows={20}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm resize-none"
                  placeholder="Rédigez votre analyse technique ici..."
                />
              </div>

              <div className="mt-4 flex items-center justify-between text-sm text-gray-500">
                <span>
                  {formData.contenu.length} caractères
                  {formData.contenu.length > 0 &&
                    ` • ${formData.contenu.split(/\s+/).length} mots`}
                </span>
                <span>Version {document.version}</span>
              </div>
            </div>

            {/* Aperçu rapide */}
            {formData.contenu && (
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Aperçu du contenu
                </h3>
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200 max-h-60 overflow-y-auto">
                  <pre className="whitespace-pre-wrap font-sans text-gray-900 text-sm">
                    {formData.contenu.length > 500
                      ? formData.contenu.substring(0, 500) + "..."
                      : formData.contenu}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
