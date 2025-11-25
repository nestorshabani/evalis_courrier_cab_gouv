// src/app/dashboard/dossiers/nouveau/page.tsx
"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  FileText,
  User,
  Building,
  AlertTriangle,
  Upload,
  Loader,
  X,
  File,
} from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/hooks/useApi";
import { useRequireAuth } from "@/hooks/useRequireAuth";

interface Coordination {
  id: string;
  nom: string;
  description?: string;
  couleur?: string;
}

interface DocumentFile {
  id: string;
  file: File;
  type: string;
  size: number;
  progress: number;
  status: "uploading" | "success" | "error";
}

export default function NouveauDossierPage() {
  const router = useRouter();
  const { apiCall } = useApi();
  const { isLoading: authLoading, isAuthenticated } = useRequireAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [coordinations, setCoordinations] = useState<Coordination[]>([]);
  const [isLoadingCoordinations, setIsLoadingCoordinations] = useState(true);
  const [documents, setDocuments] = useState<DocumentFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  const [formData, setFormData] = useState({
    objet: "",
    description: "",
    typeExpediteur: "CITOYEN",
    nomExpediteur: "",
    contactExpediteur: "",
    priorite: "NORMAL",
    coordinationId: "",
    adresseExpediteur: "",
    motsCles: [] as string[],
  });

  // Charger les coordinations depuis l'API
  useEffect(() => {
    if (authLoading || !isAuthenticated) return;

    const loadCoordinations = async () => {
      try {
        setIsLoadingCoordinations(true);
        const response = await apiCall("/api/coordinations");

        if (response.success && Array.isArray(response.data)) {
          setCoordinations(response.data);
        } else {
          throw new Error(
            response.error || "Erreur lors du chargement des coordinations"
          );
        }
      } catch (error) {
        console.error("Erreur chargement coordinations:", error);
        toast.error("Erreur lors du chargement des coordinations");
        // Fallback avec coordinations par défaut
        setCoordinations([
          { id: "1", nom: "Développement Économique" },
          { id: "2", nom: "Politique & Administrative" },
          { id: "3", nom: "Mobilisation des Ressources" },
        ]);
      } finally {
        setIsLoadingCoordinations(false);
      }
    };

    loadCoordinations();
  }, [apiCall, authLoading, isAuthenticated]);

  // Gestion des fichiers
  const handleFileSelect = (files: FileList | null) => {
    if (!files) return;

    const newDocuments: DocumentFile[] = [];
    const maxSize = 10 * 1024 * 1024; // 10MB
    const allowedTypes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "image/jpeg",
      "image/jpg",
      "image/png",
    ];

    Array.from(files).forEach((file) => {
      // Vérifier la taille
      if (file.size > maxSize) {
        toast.error(
          `Le fichier "${file.name}" dépasse la taille maximale de 10MB`
        );
        return;
      }

      // Vérifier le type
      if (!allowedTypes.includes(file.type)) {
        toast.error(`Le format "${file.name}" n'est pas supporté`);
        return;
      }

      const document: DocumentFile = {
        id: Math.random().toString(36).substr(2, 9),
        file,
        type: file.type,
        size: file.size,
        progress: 0,
        status: "uploading",
      };

      newDocuments.push(document);
    });

    if (newDocuments.length > 0) {
      setDocuments((prev) => [...prev, ...newDocuments]);
      simulateUpload(newDocuments);
    }
  };

  const simulateUpload = (docs: DocumentFile[]) => {
    docs.forEach((doc) => {
      // Simulation de progression (dans un vrai projet, vous utiliseriez une vraie API)
      const interval = setInterval(() => {
        setDocuments((prev) =>
          prev.map((d) =>
            d.id === doc.id
              ? { ...d, progress: Math.min(d.progress + 20, 100) }
              : d
          )
        );
      }, 200);

      setTimeout(() => {
        clearInterval(interval);
        setDocuments((prev) =>
          prev.map((d) =>
            d.id === doc.id ? { ...d, status: "success", progress: 100 } : d
          )
        );
        toast.success(`Fichier "${doc.file.name}" téléchargé avec succès`);
      }, 1000);
    });
  };

  const handleBrowseFiles = () => {
    fileInputRef.current?.click();
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileSelect(e.dataTransfer.files);
  };

  const removeDocument = (id: string) => {
    setDocuments((prev) => prev.filter((doc) => doc.id !== id));
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const getFileIcon = (type: string) => {
    if (type.includes("pdf")) return "📄";
    if (type.includes("word") || type.includes("document")) return "📝";
    if (type.includes("image")) return "🖼️";
    return "📎";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !formData.objet ||
      !formData.nomExpediteur ||
      !formData.coordinationId
    ) {
      toast.error("Veuillez remplir tous les champs obligatoires");
      return;
    }

    setIsSubmitting(true);

    try {
      // Préparer les données du formulaire
      const dossierData = {
        ...formData,
        documents: documents.map((doc) => ({
          name: doc.file.name,
          type: doc.type,
          size: doc.size,
        })),
      };

      const response = await apiCall("/api/dossiers", {
        method: "POST",
        body: JSON.stringify(dossierData),
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (response.success) {
        toast.success(response.message || "Dossier créé avec succès");
        router.push("/dashboard/dossiers?created=true");
      } else {
        throw new Error(response.error || "Erreur lors de la création");
      }
    } catch (error: unknown) {
      console.error("Erreur création dossier:", error);

      const errorMessage =
        error instanceof Error
          ? error.message
          : "Erreur lors de la création du dossier";

      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (field: string, value: string | string[]) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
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

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => router.back()}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Nouveau Dossier
            </h1>
            <p className="text-gray-600 mt-1">
              Créer un nouveau dossier pour le cabinet du gouverneur
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => router.push("/dashboard/dossiers")}
            className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors"
          >
            Annuler
          </button>
          <button
            onClick={handleSubmit}
            disabled={
              isSubmitting ||
              !formData.objet ||
              !formData.nomExpediteur ||
              !formData.coordinationId
            }
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            {isSubmitting ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span className="font-medium">
              {isSubmitting ? "Création..." : "Créer le dossier"}
            </span>
          </button>
        </div>
      </div>

      {/* Formulaire */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Colonne principale */}
        <div className="lg:col-span-2 space-y-6">
          {/* Carte informations de base */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
                <FileText className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Informations du dossier
                </h2>
                <p className="text-sm text-gray-500">
                  Saisissez les informations principales du dossier
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {/* Objet */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Objet du dossier *
                </label>
                <input
                  type="text"
                  value={formData.objet}
                  onChange={(e) => handleChange("objet", e.target.value)}
                  placeholder="Ex: Demande de subvention agricole..."
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description détaillée
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => handleChange("description", e.target.value)}
                  placeholder="Décrivez en détail l'objet de ce dossier..."
                  rows={4}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                />
              </div>
            </div>
          </div>

          {/* Carte expéditeur */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center">
                <User className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Informations de l'expéditeur
                </h2>
                <p className="text-sm text-gray-500">
                  Identifiez la personne ou l'entité à l'origine du dossier
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Type expéditeur */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Type d'expéditeur *
                </label>
                <select
                  value={formData.typeExpediteur}
                  onChange={(e) =>
                    handleChange("typeExpediteur", e.target.value)
                  }
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="CITOYEN">Citoyen</option>
                  <option value="ENTREPRISE">Entreprise</option>
                  <option value="ONG">ONG</option>
                  <option value="COMMERCANT">Commerçant</option>
                  <option value="AUTRE">Autre</option>
                  <option value="ADMINISTRATION">Administration</option>
                </select>
              </div>

              {/* Nom expéditeur */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nom de l'expéditeur *
                </label>
                <input
                  type="text"
                  value={formData.nomExpediteur}
                  onChange={(e) =>
                    handleChange("nomExpediteur", e.target.value)
                  }
                  placeholder="Ex: Coopérative Agricole de Bukavu"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              {/* Contact */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Contact (email ou téléphone)
                </label>
                <input
                  type="text"
                  value={formData.contactExpediteur}
                  onChange={(e) =>
                    handleChange("contactExpediteur", e.target.value)
                  }
                  placeholder="Ex: email@exemple.com ou +243 XX XXX XXXX"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Adresse */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Adresse de l'expéditeur
                </label>
                <input
                  type="text"
                  value={formData.adresseExpediteur}
                  onChange={(e) =>
                    handleChange("adresseExpediteur", e.target.value)
                  }
                  placeholder="Ex: Avenue de la Paix, Bukavu"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Colonne latérale */}
        <div className="space-y-6">
          {/* Carte classification */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-10 h-10 bg-orange-50 rounded-xl flex items-center justify-center">
                <Building className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Classification
                </h2>
                <p className="text-sm text-gray-500">
                  Définissez le traitement du dossier
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {/* Coordination */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Coordination concernée *
                </label>
                {isLoadingCoordinations ? (
                  <div className="flex items-center space-x-2 text-gray-500">
                    <Loader className="w-4 h-4 animate-spin" />
                    <span>Chargement des coordinations...</span>
                  </div>
                ) : (
                  <select
                    value={formData.coordinationId}
                    onChange={(e) =>
                      handleChange("coordinationId", e.target.value)
                    }
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  >
                    <option value="">Sélectionnez une coordination</option>
                    {coordinations.map((coordination) => (
                      <option key={coordination.id} value={coordination.id}>
                        {coordination.nom}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Priorité */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Priorité *
                </label>
                <select
                  value={formData.priorite}
                  onChange={(e) => handleChange("priorite", e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="NORMAL">Normale</option>
                  <option value="ELEVEE">Élevée</option>
                  <option value="URGENT">Urgente</option>
                  <option value="BASSE">Basse</option>
                </select>
              </div>
            </div>
          </div>

          {/* Carte documents - CORRIGÉE */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center">
                <Upload className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Documents joints
                </h2>
                <p className="text-sm text-gray-500">
                  Ajoutez les pièces jointes
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {/* Zone de dépôt */}
              <div
                className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors cursor-pointer ${
                  isDragging
                    ? "border-blue-500 bg-blue-50"
                    : "border-gray-300 hover:border-gray-400"
                }`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={handleBrowseFiles}
              >
                <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                <p className="text-sm text-gray-600 mb-2">
                  Glissez-déposez vos fichiers ici
                </p>
                <button
                  type="button"
                  className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleBrowseFiles();
                  }}
                >
                  Parcourir les fichiers
                </button>

                {/* Input file caché */}
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                  onChange={(e) => handleFileSelect(e.target.files)}
                  className="hidden"
                />
              </div>

              {/* Liste des documents */}
              {documents.length > 0 && (
                <div className="space-y-2">
                  {documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200"
                    >
                      <div className="flex items-center space-x-3 flex-1 min-w-0">
                        <span className="text-lg">{getFileIcon(doc.type)}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {doc.file.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {formatFileSize(doc.size)}
                          </p>
                          {doc.status === "uploading" && (
                            <div className="w-full bg-gray-200 rounded-full h-1.5 mt-1">
                              <div
                                className="bg-blue-600 h-1.5 rounded-full transition-all duration-300"
                                style={{ width: `${doc.progress}%` }}
                              ></div>
                            </div>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeDocument(doc.id)}
                        className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <p className="text-xs text-gray-500 text-center">
                Formats supportés: PDF, DOC, DOCX, JPG, PNG (max. 10MB)
              </p>
            </div>
          </div>

          {/* Aide */}
          <div className="bg-blue-50 rounded-2xl border border-blue-200 p-4">
            <div className="flex items-start space-x-3">
              <AlertTriangle className="w-5 h-5 text-blue-600 mt-0.5" />
              <div>
                <h3 className="font-medium text-blue-900 mb-1">
                  Conseil important
                </h3>
                <p className="text-sm text-blue-700">
                  Vérifiez attentivement toutes les informations avant de créer
                  le dossier. Une fois créé, le dossier suivra le workflow
                  établi du cabinet.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
