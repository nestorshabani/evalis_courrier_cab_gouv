// src/app/dashboard/dossiers/components/document-upload.tsx
"use client";

import { useState, useRef } from "react";
import { Upload, File, X, Loader2 } from "lucide-react";
import { useApi } from "@/hooks/useApi";

interface DocumentUploadProps {
  dossierId: string;
  onDocumentUploaded: () => void;
}

export default function DocumentUpload({
  dossierId,
  onDocumentUploaded,
}: DocumentUploadProps) {
  const { apiCall } = useApi();
  const [isUploading, setIsUploading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    titre: "",
    type: "AUTRE",
  });

  const handleFileSelect = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Générer un titre par défaut
    const titre = file.name.replace(/\.[^/.]+$/, ""); // Retirer l'extension
    setFormData((prev) => ({ ...prev, titre }));

    await handleUpload(file);
  };

  const handleUpload = async (file: File) => {
    if (!file || !formData.titre) return;

    setIsUploading(true);
    try {
      const uploadData = new FormData();
      uploadData.append("file", file);
      uploadData.append("titre", formData.titre);
      uploadData.append("type", formData.type);

      const result = await apiCall(`/api/dossiers/${dossierId}/documents`, {
        method: "POST",
        body: uploadData,
      });

      if (result.success) {
        setFormData({ titre: "", type: "AUTRE" });
        setShowForm(false);
        onDocumentUploaded();
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      }
    } catch (error) {
      console.error("Erreur upload:", error);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">
          Documents associés
        </h3>

        {!showForm ? (
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
          >
            <Upload className="w-4 h-4" />
            <span>Ajouter un document</span>
          </button>
        ) : (
          <button
            onClick={() => setShowForm(false)}
            className="flex items-center space-x-2 px-4 py-2 text-gray-600 bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors"
          >
            <X className="w-4 h-4" />
            <span>Annuler</span>
          </button>
        )}
      </div>

      {showForm && (
        <div className="bg-gray-50 rounded-lg p-4 mb-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Type de document *
              </label>
              <select
                value={formData.type}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, type: e.target.value }))
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="NOTE_TECHNIQUE">Note technique</option>
                <option value="NOTE_INFORMATION">Note d'information</option>
                <option value="PROPOSITION_ARRETE">Proposition d'arrêté</option>
                <option value="ACCUSE_RECEPTION">Accusé de réception</option>
                <option value="RAPPORT_ANALYSE">Rapport d'analyse</option>
                <option value="AUTRE">Autre</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Titre du document *
              </label>
              <input
                type="text"
                value={formData.titre}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, titre: e.target.value }))
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Titre du document"
              />
            </div>
          </div>

          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileSelect}
              className="hidden"
              accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
            />

            <File className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <p className="text-sm text-gray-600 mb-2">
              Cliquez pour sélectionner un fichier ou glissez-déposez
            </p>
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              {isUploading ? (
                <div className="flex items-center space-x-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Upload en cours...</span>
                </div>
              ) : (
                "Sélectionner un fichier"
              )}
            </button>
            <p className="text-xs text-gray-500 mt-2">
              PDF, Word, Excel, images (max 10MB)
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
