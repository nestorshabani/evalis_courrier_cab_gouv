// src/app/dashboard/courriers/[id]/page.tsx
"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Edit,
  Download,
  Mail,
  Clock,
  CheckCircle,
  FileText,
  Archive,
  AlertTriangle,
  History,
  Paperclip,
  X,
  Upload,
  User,
  Building,
  Globe,
  Store,
  Shield,
} from "lucide-react";
import { cn, formatDateTime } from "@/lib/utils";
import React from "react";

interface Courrier {
  id: string;
  numero: string;
  type: "ENTRANT" | "SORTANT";
  objet: string;
  description?: string;
  typeExpediteur:
    | "CITOYEN"
    | "ENTREPRISE"
    | "ONG"
    | "COMMERCANT"
    | "AUTRE"
    | "ADMINISTRATION";
  nomExpediteur: string;
  contactExpediteur?: string;
  adresseExpediteur?: string;
  dateReception: string;
  dateCreation: string;
  dateTraitement?: string;
  dateCloture?: string;
  statut: "EN_ATTENTE" | "ENREGISTRE" | "TRAITE" | "ARCHIVE";
  priorite: "URGENT" | "NORMAL" | "FAIBLE";
  motsCles: string[];
  coordination: {
    id: string;
    nom: string;
    couleur?: string;
  };
  enregistrePar: {
    id: string;
    nom: string;
    prenom?: string;
  };
  documents: Array<{
    id: string;
    nomFichier: string;
    typeDocument: string;
    taille: number;
    dateCreation: string;
    url: string;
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

interface ActionConfig {
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}

export default function DetailCourrierPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [courrier, setCourrier] = useState<Courrier | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<
    "details" | "documents" | "historique"
  >("details");
  const [uploading, setUploading] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  // Utilisation correcte de React.use() pour déballer les params
  const { id } = React.use(params);

  // Chargement des données du courrier
  useEffect(() => {
    const fetchCourrier = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(`/api/courriers/${id}`);

        if (!response.ok) {
          if (response.status === 404) {
            throw new Error("Courrier non trouvé");
          }
          throw new Error("Erreur lors du chargement du courrier");
        }

        const data = await response.json();
        setCourrier(data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Une erreur est survenue"
        );
        console.error("Erreur détail courrier:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchCourrier();
  }, [id]); // Utiliser id dans les dépendances

  const getStatutConfig = (statut: string) => {
    const config = {
      EN_ATTENTE: {
        color: "bg-yellow-100 text-yellow-800 border-yellow-200",
        label: "En attente",
        icon: Clock,
      },
      ENREGISTRE: {
        color: "bg-blue-100 text-blue-800 border-blue-200",
        label: "Enregistré",
        icon: Mail,
      },
      TRAITE: {
        color: "bg-green-100 text-green-800 border-green-200",
        label: "Traité",
        icon: CheckCircle,
      },
      ARCHIVE: {
        color: "bg-gray-100 text-gray-800 border-gray-200",
        label: "Archivé",
        icon: Archive,
      },
    };
    return config[statut as keyof typeof config] || config.EN_ATTENTE;
  };

  const getPrioriteConfig = (priorite: string) => {
    const config = {
      URGENT: {
        color: "bg-red-100 text-red-800 border-red-200",
        label: "Urgent",
        icon: AlertTriangle,
      },
      NORMAL: {
        color: "bg-blue-100 text-blue-800 border-blue-200",
        label: "Normal",
        icon: FileText,
      },
      FAIBLE: {
        color: "bg-gray-100 text-gray-800 border-gray-200",
        label: "Faible",
        icon: FileText,
      },
    };
    return config[priorite as keyof typeof config] || config.NORMAL;
  };

  const getTypeExpediteurConfig = (type: string) => {
    const config = {
      CITOYEN: {
        label: "Citoyen",
        color: "bg-purple-100 text-purple-800",
        icon: User,
      },
      ENTREPRISE: {
        label: "Entreprise",
        color: "bg-indigo-100 text-indigo-800",
        icon: Building,
      },
      ONG: {
        label: "ONG",
        color: "bg-teal-100 text-teal-800",
        icon: Globe,
      },
      COMMERCANT: {
        label: "Commerçant",
        color: "bg-amber-100 text-amber-800",
        icon: Store,
      },
      ADMINISTRATION: {
        label: "Administration",
        color: "bg-blue-100 text-blue-800",
        icon: Shield,
      },
      AUTRE: {
        label: "Autre",
        color: "bg-gray-100 text-gray-800",
        icon: User,
      },
    };
    return config[type as keyof typeof config] || config.AUTRE;
  };

  const getActionConfig = (typeAction: string): ActionConfig => {
    const config: Record<string, ActionConfig> = {
      CREATION: { icon: FileText, color: "bg-blue-500" },
      MODIFICATION: { icon: Edit, color: "bg-yellow-500" },
      TRAITEMENT: { icon: CheckCircle, color: "bg-green-500" },
      TRANSFERT: { icon: Mail, color: "bg-purple-500" },
      ARCHIVAGE: { icon: Archive, color: "bg-gray-500" },
      NOTE: { icon: FileText, color: "bg-indigo-500" },
    };
    return config[typeAction] || { icon: History, color: "bg-gray-500" };
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    setSelectedFiles((prev) => [...prev, ...files]);
  };

  const removeSelectedFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const uploadDocuments = async () => {
    if (selectedFiles.length === 0) return;

    try {
      setUploading(true);

      const formData = new FormData();
      selectedFiles.forEach((file) => {
        formData.append("documents", file);
      });

      const response = await fetch(`/api/courriers/${id}/documents`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Erreur lors de l'upload des documents");
      }

      const result = await response.json();

      // Mettre à jour la liste des documents
      if (courrier) {
        setCourrier({
          ...courrier,
          documents: [...courrier.documents, ...result.documents],
        });
      }

      setSelectedFiles([]);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      // Recharger les données du courrier
      const courrierResponse = await fetch(`/api/courriers/${id}`);
      if (courrierResponse.ok) {
        const courrierData = await courrierResponse.json();
        setCourrier(courrierData);
      }
    } catch (err) {
      console.error("Erreur upload:", err);
      alert("Erreur lors de l'upload des documents");
    } finally {
      setUploading(false);
    }
  };

  const downloadDocument = async (documentId: string, filename: string) => {
    try {
      const response = await fetch(
        `/api/courriers/${id}/documents/${documentId}`
      );

      if (!response.ok) {
        throw new Error("Erreur lors du téléchargement");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Erreur téléchargement:", err);
      alert("Erreur lors du téléchargement du document");
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => router.push("/dashboard/courriers")}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="animate-pulse">
              <div className="h-8 bg-gray-200 rounded w-64 mb-2"></div>
              <div className="h-4 bg-gray-200 rounded w-48"></div>
            </div>
          </div>
        </div>
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  if (error || !courrier) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => router.push("/dashboard/courriers")}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Erreur</h1>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8 text-center">
          <AlertTriangle className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            {error || "Courrier non trouvé"}
          </h2>
          <p className="text-gray-600 mb-6">
            Le courrier que vous recherchez n'existe pas ou n'est pas
            accessible.
          </p>
          <button
            onClick={() => router.push("/dashboard/courriers")}
            className="px-6 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
          >
            Retour aux courriers
          </button>
        </div>
      </div>
    );
  }

  const statutConfig = getStatutConfig(courrier.statut);
  const prioriteConfig = getPrioriteConfig(courrier.priorite);
  const typeExpediteurConfig = getTypeExpediteurConfig(courrier.typeExpediteur);
  const StatutIcon = statutConfig.icon;
  const PrioriteIcon = prioriteConfig.icon;
  const TypeExpediteurIcon = typeExpediteurConfig.icon;

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => router.push("/dashboard/courriers")}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Courrier {courrier.numero}
            </h1>
            <p className="text-gray-600 mt-1">
              {courrier.type === "ENTRANT"
                ? "Courrier entrant"
                : "Courrier sortant"}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button className="flex items-center space-x-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors">
            <Download className="w-4 h-4" />
            <span className="font-medium">Exporter</span>
          </button>
          <button
            onClick={() =>
              router.push(`/dashboard/courriers/${courrier.id}/editer`)
            }
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
          >
            <Edit className="w-4 h-4" />
            <span className="font-medium">Modifier</span>
          </button>
        </div>
      </div>

      {/* En-tête informatif */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-3">
              <span
                className={cn(
                  "inline-flex items-center space-x-2 px-3 py-1 rounded-full text-sm font-semibold border",
                  statutConfig.color
                )}
              >
                <StatutIcon className="w-4 h-4" />
                <span>{statutConfig.label}</span>
              </span>
              <span
                className={cn(
                  "inline-flex items-center space-x-2 px-3 py-1 rounded-full text-sm font-semibold border",
                  prioriteConfig.color
                )}
              >
                <PrioriteIcon className="w-4 h-4" />
                <span>{prioriteConfig.label}</span>
              </span>
              <span
                className={cn(
                  "inline-flex items-center space-x-2 px-3 py-1 rounded-full text-sm font-semibold",
                  typeExpediteurConfig.color
                )}
              >
                <TypeExpediteurIcon className="w-4 h-4" />
                <span>{typeExpediteurConfig.label}</span>
              </span>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500">Enregistré par</p>
            <p className="font-medium text-gray-900">
              {courrier.enregistrePar.prenom} {courrier.enregistrePar.nom}
            </p>
          </div>
        </div>

        <h2 className="text-xl font-semibold text-gray-900 mt-4 mb-2">
          {courrier.objet}
        </h2>

        {courrier.description && (
          <p className="text-gray-600">{courrier.description}</p>
        )}
      </div>

      {/* Navigation par onglets */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-8">
          {[
            { id: "details", label: "Détails", icon: FileText },
            {
              id: "documents",
              label: "Documents",
              icon: Paperclip,
              count: courrier.documents.length,
            },
            {
              id: "historique",
              label: "Historique",
              icon: History,
              count: courrier.actionsTraitement.length,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() =>
                  setActiveTab(tab.id as "details" | "documents" | "historique")
                }
                className={cn(
                  "flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors",
                  activeTab === tab.id
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                )}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={cn(
                      "inline-flex items-center px-2 py-1 rounded-full text-xs font-medium",
                      activeTab === tab.id
                        ? "bg-blue-100 text-blue-800"
                        : "bg-gray-100 text-gray-800"
                    )}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Contenu des onglets */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        {activeTab === "details" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Informations principales */}
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Informations principales
                </h3>
                <div className="space-y-4">
                  <div className="flex justify-between items-start">
                    <span className="text-sm font-medium text-gray-500">
                      Numéro
                    </span>
                    <span className="text-sm text-gray-900 font-mono">
                      {courrier.numero}
                    </span>
                  </div>
                  <div className="flex justify-between items-start">
                    <span className="text-sm font-medium text-gray-500">
                      Type
                    </span>
                    <span className="text-sm text-gray-900 capitalize">
                      {courrier.type.toLowerCase()}
                    </span>
                  </div>
                  <div className="flex justify-between items-start">
                    <span className="text-sm font-medium text-gray-500">
                      Coordination
                    </span>
                    <span className="text-sm text-gray-900">
                      {courrier.coordination?.nom ?? "Non attribuée"}
                    </span>
                  </div>
                  <div className="flex justify-between items-start">
                    <span className="text-sm font-medium text-gray-500">
                      Date de réception
                    </span>
                    <span className="text-sm text-gray-900">
                      {formatDateTime(courrier.dateReception)}
                    </span>
                  </div>
                  <div className="flex justify-between items-start">
                    <span className="text-sm font-medium text-gray-500">
                      Date de création
                    </span>
                    <span className="text-sm text-gray-900">
                      {formatDateTime(courrier.dateCreation)}
                    </span>
                  </div>
                  {courrier.dateTraitement && (
                    <div className="flex justify-between items-start">
                      <span className="text-sm font-medium text-gray-500">
                        Date de traitement
                      </span>
                      <span className="text-sm text-gray-900">
                        {formatDateTime(courrier.dateTraitement)}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Mots-clés */}
              {courrier.motsCles.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    Mots-clés
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {courrier.motsCles.map((mot, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full"
                      >
                        {mot}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Informations expéditeur/destinataire */}
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  {courrier.type === "ENTRANT" ? "Expéditeur" : "Destinataire"}
                </h3>
                <div className="space-y-4">
                  <div>
                    <span className="text-sm font-medium text-gray-500 block mb-1">
                      Nom
                    </span>
                    <span className="text-sm text-gray-900">
                      {courrier.nomExpediteur}
                    </span>
                  </div>
                  {courrier.contactExpediteur && (
                    <div>
                      <span className="text-sm font-medium text-gray-500 block mb-1">
                        Contact
                      </span>
                      <span className="text-sm text-gray-900">
                        {courrier.contactExpediteur}
                      </span>
                    </div>
                  )}
                  {courrier.adresseExpediteur && (
                    <div>
                      <span className="text-sm font-medium text-gray-500 block mb-1">
                        Adresse
                      </span>
                      <span className="text-sm text-gray-900">
                        {courrier.adresseExpediteur}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "documents" && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900">
                Documents joints ({courrier.documents.length})
              </h3>
              <div className="flex items-center space-x-3">
                <input
                  type="file"
                  ref={fileInputRef}
                  multiple
                  onChange={handleFileSelect}
                  className="hidden"
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.txt"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center space-x-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors"
                >
                  <Paperclip className="w-4 h-4" />
                  <span className="font-medium">Sélectionner</span>
                </button>
                {selectedFiles.length > 0 && (
                  <button
                    onClick={uploadDocuments}
                    disabled={uploading}
                    className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-50"
                  >
                    <Upload className="w-4 h-4" />
                    <span className="font-medium">
                      {uploading
                        ? "Upload..."
                        : `Joindre (${selectedFiles.length})`}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Fichiers sélectionnés */}
            {selectedFiles.length > 0 && (
              <div className="mb-6 p-4 border border-blue-200 bg-blue-50 rounded-xl">
                <h4 className="font-medium text-blue-900 mb-3">
                  Fichiers à joindre ({selectedFiles.length})
                </h4>
                <div className="space-y-2">
                  {selectedFiles.map((file, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 bg-white rounded-lg border"
                    >
                      <div className="flex items-center space-x-3">
                        <FileText className="w-5 h-5 text-blue-600" />
                        <div>
                          <p className="font-medium text-gray-900">
                            {file.name}
                          </p>
                          <p className="text-sm text-gray-500">
                            {formatFileSize(file.size)}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => removeSelectedFile(index)}
                        className="p-1 text-gray-400 hover:text-red-600 rounded"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {courrier.documents.length === 0 ? (
              <div className="text-center py-12">
                <Paperclip className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 font-medium text-lg">
                  Aucun document joint
                </p>
                <p className="text-sm text-gray-400 mt-1">
                  Ajoutez des documents pour compléter ce courrier
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {courrier.documents.map((document) => (
                  <div
                    key={document.id}
                    className="flex items-center justify-between p-4 border border-gray-200 rounded-xl hover:border-blue-300 transition-colors"
                  >
                    <div className="flex items-center space-x-3">
                      <FileText className="w-5 h-5 text-gray-400" />
                      <div>
                        <p className="font-medium text-gray-900">
                          {document.nomFichier}
                        </p>
                        <p className="text-sm text-gray-500">
                          {formatFileSize(document.taille)} •{" "}
                          {formatDateTime(document.dateCreation)} •{" "}
                          {document.typeDocument}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() =>
                          downloadDocument(document.id, document.nomFichier)
                        }
                        className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      >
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
              Historique des actions ({courrier.actionsTraitement.length})
            </h3>

            {courrier.actionsTraitement.length === 0 ? (
              <div className="text-center py-12">
                <History className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 font-medium text-lg">
                  Aucune action enregistrée
                </p>
                <p className="text-sm text-gray-400 mt-1">
                  L'historique des actions apparaîtra ici
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {courrier.actionsTraitement
                  .sort(
                    (a, b) =>
                      new Date(b.dateCreation).getTime() -
                      new Date(a.dateCreation).getTime()
                  )
                  .map((action) => {
                    const actionConfig = getActionConfig(action.typeAction);
                    const ActionIcon = actionConfig.icon;

                    return (
                      <div
                        key={action.id}
                        className="flex items-start space-x-4 p-4 border border-gray-200 rounded-xl hover:border-gray-300 transition-colors"
                      >
                        <div
                          className={cn(
                            "w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0",
                            actionConfig.color,
                            "text-white"
                          )}
                        >
                          <ActionIcon className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-2">
                            <p className="font-semibold text-gray-900 text-lg">
                              {action.typeAction}
                            </p>
                            <p className="text-sm text-gray-500 whitespace-nowrap ml-4">
                              {formatDateTime(action.dateCreation)}
                            </p>
                          </div>
                          {action.description && (
                            <p className="text-gray-600 mb-3 leading-relaxed">
                              {action.description}
                            </p>
                          )}
                          <div className="flex items-center space-x-1 text-sm text-gray-500">
                            <User className="w-4 h-4" />
                            <span>
                              Par {action.utilisateur.prenom}{" "}
                              {action.utilisateur.nom}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
