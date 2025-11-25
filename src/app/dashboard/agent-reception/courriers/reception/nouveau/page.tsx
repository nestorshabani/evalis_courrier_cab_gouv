//src/app/dashboard/agent-reception/courriers/reception/nouveau/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  Send,
  FileText,
  User,
  Calendar,
  Upload,
  AlertCircle,
  Building,
  Phone,
  MapPin,
  Users,
  X,
  CheckCircle,
  Loader2,
  File,
  Image,
  FileText as FileTextIcon,
} from "lucide-react";

interface Coordination {
  id: string;
  nom: string;
  couleur?: string;
  description?: string;
}

interface DocumentForm {
  id: string;
  file: File | null;
  typeDocument: "ORIGINAL" | "COPIE" | "ACCUSE_RECEPTION" | "ANNEXE";
  nomFichier: string;
  uploadProgress: number;
  status: "pending" | "uploading" | "success" | "error";
  error?: string;
}

interface Utilisateur {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  role: string;
  coordinationId?: string;
}

type TypeExpediteur =
  | "CITOYEN"
  | "ENTREPRISE"
  | "ONG"
  | "COMMERCANT"
  | "AUTRE"
  | "ADMINISTRATION";
type Priorite = "URGENT" | "NORMAL" | "FAIBLE";

export default function NouveauCourrierReceptionPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [coordinations, setCoordinations] = useState<Coordination[]>([]);
  const [loadingCoordinations, setLoadingCoordinations] = useState(true);
  const [documents, setDocuments] = useState<DocumentForm[]>([]);
  const [nouveauMotCle, setNouveauMotCle] = useState("");
  const [utilisateurConnecte, setUtilisateurConnecte] =
    useState<Utilisateur | null>(null);

  const [formData, setFormData] = useState({
    objet: "",
    description: "",
    typeExpediteur: "CITOYEN" as TypeExpediteur,
    nomExpediteur: "",
    contactExpediteur: "",
    adresseExpediteur: "",
    coordinationId: "",
    priorite: "NORMAL" as Priorite,
    motsCles: [] as string[],
    dateDepot: new Date().toISOString().split("T")[0],
    dateReception: new Date().toISOString().split("T")[0],
  });

  // Charger l'utilisateur connecté et les coordinations
  useEffect(() => {
    const chargerDonneesInitiales = async () => {
      try {
        // Récupérer le token UNE SEULE FOIS
        const token = localStorage.getItem("auth-token");

        // Charger l'utilisateur connecté
        const responseUser = await fetch("/api/auth/me", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (responseUser.ok) {
          const session = await responseUser.json();
          if (session.user) {
            setUtilisateurConnecte(session.user);
          }
        }

        // Charger les coordinations (utiliser le même token)
        const responseCoord = await fetch("/api/coordinations", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (responseCoord.ok) {
          const data = await responseCoord.json();
          if (data.success) {
            setCoordinations(data.data || []);
          } else {
            throw new Error(data.error || "Erreur API coordinations");
          }
        } else {
          const errorText = await responseCoord.text();
          console.error("Erreur API coordinations:", errorText);
          throw new Error("Impossible de charger les coordinations");
        }
      } catch (error) {
        console.error("Erreur chargement données:", error);
        setError(
          "Impossible de charger les données initiales. Veuillez réessayer."
        );
      } finally {
        setLoadingCoordinations(false);
      }
    };

    chargerDonneesInitiales();
  }, []);

  const ajouterMotCle = () => {
    if (
      nouveauMotCle.trim() &&
      !formData.motsCles.includes(nouveauMotCle.trim())
    ) {
      setFormData((prev) => ({
        ...prev,
        motsCles: [...prev.motsCles, nouveauMotCle.trim()],
      }));
      setNouveauMotCle("");
    }
  };

  const supprimerMotCle = (mot: string) => {
    setFormData((prev) => ({
      ...prev,
      motsCles: prev.motsCles.filter((m) => m !== mot),
    }));
  };

  const handleSubmit = async (action: "SAVE" | "PROCESS") => {
    if (!formData.objet.trim()) {
      setError("L'objet du courrier est obligatoire");
      return;
    }
    if (!formData.nomExpediteur.trim()) {
      setError("Le nom de l'expéditeur est obligatoire");
      return;
    }
    if (!formData.coordinationId) {
      setError("La coordination concernée est obligatoire");
      return;
    }
    if (!utilisateurConnecte?.id) {
      setError("Utilisateur non connecté");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      // Construction des données conformes au schéma Prisma COHÉRENT
      const courrierData = {
        type: "ENTRANT" as const,
        objet: formData.objet.trim(),
        typeExpediteur: formData.typeExpediteur,
        nomExpediteur: formData.nomExpediteur.trim(),
        coordinationProposeeId: formData.coordinationId,
        enregistreParId: utilisateurConnecte.id,
        description: formData.description.trim() || undefined,
        contactExpediteur: formData.contactExpediteur.trim() || undefined,
        adresseExpediteur: formData.adresseExpediteur.trim() || undefined,
        priorite: formData.priorite,
        motsCles: formData.motsCles,
        statut: action === "PROCESS" ? "ENREGISTRE" : "EN_ATTENTE",
        dateDepot: formData.dateDepot,
        dateReception: formData.dateReception,
      };

      // Juste avant l'appel fetch, ajoutez :
      console.log("=== 🚀 DONNÉES ENVOYÉES À L'API ===");
      console.log("courrierData:", JSON.stringify(courrierData, null, 2));
      console.log("=== FIN DONNÉES API ===");

      const response = await fetch("/api/courriers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(courrierData),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Erreur API courriers:", errorText);
        throw new Error("Erreur lors de la création du courrier");
      }

      const courrier = await response.json();
      if (documents.length > 0) {
        await uploadDocumentsAvecProgression(courrier.id);
      }

      // Journalisation de l'action de création
      try {
        await fetch("/api/actions-traitement", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            typeAction: "CREATION_DOSSIER",
            courrierId: courrier.id,
            utilisateurId: utilisateurConnecte.id,
            description: `Création du courrier ${courrier.numero} - En attente d'analyse par le Directeur de Cabinet`,
            dateDebut: new Date().toISOString(),
            dateFin: new Date().toISOString(),
          }),
        });
      } catch (journalError) {
        console.error("Erreur journalisation:", journalError);
      }

      const messageSuccess = `Courrier ${courrier.numero} créé avec succès - En attente d'analyse par le Directeur de Cabinet`;

      setSuccess(messageSuccess);

      // Redirection après délai
      setTimeout(() => {
        router.push(
          `/dashboard/agent-reception/courriers?created=true&action=${action.toLowerCase()}&numero=${
            courrier.numero
          }`
        );
      }, 2000);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Une erreur inattendue est survenue"
      );
      console.error("Erreur création courrier:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // NOUVELLE FONCTION AVEC PROGRESSION ET GESTION D'ERREUR
  const uploadDocumentsAvecProgression = async (courrierId: string) => {
    const documentsAUploader = documents.filter(
      (doc) => doc.file && doc.status !== "success"
    );

    for (const doc of documentsAUploader) {
      if (!doc.file) continue;

      // Mettre à jour le statut du document
      updateDocumentStatus(doc.id, "uploading", 0);

      const formData = new FormData();
      formData.append("file", doc.file);
      formData.append("typeDocument", doc.typeDocument);
      formData.append("courrierId", courrierId);

      try {
        const xhr = new XMLHttpRequest();

        // Suivi de la progression
        xhr.upload.addEventListener("progress", (event) => {
          if (event.lengthComputable) {
            const progress = Math.round((event.loaded / event.total) * 100);
            updateDocumentStatus(doc.id, "uploading", progress);
          }
        });

        // Gestion de la réponse
        xhr.addEventListener("load", () => {
          if (xhr.status === 200) {
            updateDocumentStatus(doc.id, "success", 100);
          } else {
            updateDocumentStatus(
              doc.id,
              "error",
              0,
              "Échec de l'upload du document"
            );
          }
        });

        xhr.addEventListener("error", () => {
          updateDocumentStatus(
            doc.id,
            "error",
            0,
            "Erreur réseau lors de l'upload"
          );
        });

        xhr.open("POST", "/api/documents-courrier/upload");
        xhr.send(formData);
      } catch (uploadError) {
        console.error("Erreur upload document:", uploadError);
        updateDocumentStatus(
          doc.id,
          "error",
          0,
          "Erreur lors de l'upload du document"
        );
      }
    }
  };

  const updateDocumentStatus = (
    documentId: string,
    status: DocumentForm["status"],
    progress?: number,
    error?: string
  ) => {
    setDocuments((prev) =>
      prev.map((doc) =>
        doc.id === documentId
          ? {
              ...doc,
              status,
              uploadProgress: progress ?? doc.uploadProgress,
              error,
            }
          : doc
      )
    );
  };

  const handleChange = (field: string, value: string | string[]) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSelectChange = (field: keyof typeof formData, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const addDocument = () => {
    const nouveauDocument: DocumentForm = {
      id: Date.now().toString(),
      file: null,
      typeDocument: "ORIGINAL",
      nomFichier: "",
      uploadProgress: 0,
      status: "pending",
    };
    setDocuments((prev) => [...prev, nouveauDocument]);
  };

  const removeDocument = (id: string) => {
    setDocuments((prev) => prev.filter((doc) => doc.id !== id));
  };

  const updateDocument = (
    id: string,
    field: keyof DocumentForm,
    value: File | string | null
  ) => {
    setDocuments((prev) =>
      prev.map((doc) =>
        doc.id === id
          ? {
              ...doc,
              [field]: value,
              ...(field === "file" &&
              value &&
              typeof value === "object" &&
              "name" in value
                ? { nomFichier: (value as File).name }
                : {}),
            }
          : doc
      )
    );
  };
  const getFileIcon = (fileName: string) => {
    const extension = fileName.split(".").pop()?.toLowerCase();
    if (
      ["jpg", "jpeg", "png", "gif", "bmp", "webp"].includes(extension || "")
    ) {
      return <Image className="w-4 h-4" aria-label="Icône image" />;
    } else if (["pdf"].includes(extension || "")) {
      return (
        <FileTextIcon className="w-4 h-4" aria-label="Icône document PDF" />
      );
    } else {
      return <File className="w-4 h-4" aria-label="Icône fichier" />;
    }
  };

  const getStatusColor = (status: DocumentForm["status"]) => {
    switch (status) {
      case "success":
        return "text-green-600 bg-green-50 border-green-200";
      case "error":
        return "text-red-600 bg-red-50 border-red-200";
      case "uploading":
        return "text-blue-600 bg-blue-50 border-blue-200";
      default:
        return "text-gray-600 bg-gray-50 border-gray-200";
    }
  };

  const getStatusIcon = (status: DocumentForm["status"]) => {
    switch (status) {
      case "success":
        return <CheckCircle className="w-4 h-4" />;
      case "error":
        return <AlertCircle className="w-4 h-4" />;
      case "uploading":
        return <Loader2 className="w-4 h-4 animate-spin" />;
      default:
        return <File className="w-4 h-4" />;
    }
  };

  const isFormValid = Boolean(
    formData.objet.trim() &&
      formData.nomExpediteur.trim() &&
      formData.coordinationId &&
      utilisateurConnecte?.id
  );

  console.log("=== DEBUG FORMULAIRE ===");
  console.log("Utilisateur connecté:", utilisateurConnecte);
  console.log("ID utilisateur:", utilisateurConnecte?.id);
  console.log("Objet rempli:", !!formData.objet.trim());
  console.log("Nom expéditeur rempli:", !!formData.nomExpediteur.trim());
  console.log("Coordination sélectionnée:", !!formData.coordinationId);
  console.log("Formulaire valide?", isFormValid);

  const getTypeExpediteurIcon = (type: TypeExpediteur) => {
    switch (type) {
      case "ENTREPRISE":
      case "ADMINISTRATION":
        return <Building className="w-5 h-5" />;
      default:
        return <User className="w-5 h-5" />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50/30 py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* En-tête */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() =>
                  router.push("/dashboard/agent-reception/courriers")
                }
                className="group p-2 text-gray-400 hover:text-gray-600 hover:bg-white rounded-xl transition-all duration-200 border border-transparent hover:border-gray-200"
              >
                <ArrowLeft className="w-6 h-6 group-hover:-translate-x-0.5 transition-transform" />
              </button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Nouveau Courrier Entrant
                </h1>
                <p className="text-gray-600 mt-2">
                  Enregistrement d'un nouveau courrier reçu
                </p>
                {utilisateurConnecte && (
                  <p className="text-sm text-gray-500 mt-1">
                    Enregistré par:{" "}
                    <span className="font-medium">
                      {utilisateurConnecte.nom} {utilisateurConnecte.prenom}
                    </span>
                  </p>
                )}
                <p className="text-sm text-blue-600 mt-1">
                  <Users className="w-4 h-4 inline mr-1" />
                  Le Directeur de Cabinet analysera et assignera ce courrier
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <button
                onClick={() =>
                  router.push("/dashboard/agent-reception/courriers")
                }
                className="px-4 py-2.5 text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors font-medium"
              >
                Annuler
              </button>
              <button
                onClick={() => handleSubmit("SAVE")}
                disabled={isSubmitting || !isFormValid}
                className="flex items-center space-x-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors font-medium"
              >
                {isSubmitting ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>Enregistrer</span>
              </button>
              <button
                onClick={() => handleSubmit("PROCESS")}
                disabled={isSubmitting || !isFormValid}
                className="flex items-center space-x-2 px-4 py-2.5 bg-green-600 text-white rounded-xl hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors font-medium"
              >
                <Send className="w-4 h-4" />
                <span>Notifier</span>
              </button>
            </div>
          </div>
        </div>

        {/* Messages d'état */}
        {error && (
          <div className="flex items-center space-x-3 p-4 bg-red-50 border border-red-200 rounded-xl mb-6">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
            <p className="text-red-800 font-medium">{error}</p>
          </div>
        )}

        {success && (
          <div className="flex items-center space-x-3 p-4 bg-green-50 border border-green-200 rounded-xl mb-6">
            <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0">
              <div className="w-2 h-2 bg-white rounded-full" />
            </div>
            <p className="text-green-800 font-medium">{success}</p>
          </div>
        )}

        {/* Indicateur de validation */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
          <div className="flex items-center space-x-3">
            <div
              className={`w-3 h-3 rounded-full ${
                isFormValid ? "bg-green-500" : "bg-gray-400"
              }`}
            />
            <div>
              <p className="text-sm font-medium text-gray-900">
                Formulaire {isFormValid ? "prêt" : "incomplet"}
              </p>
              <p className="text-sm text-gray-600">
                {isFormValid
                  ? "Tous les champs obligatoires sont renseignés - Prêt pour enregistrement"
                  : "Champs obligatoires: Objet, Expéditeur, Coordination"}
              </p>
            </div>
          </div>
        </div>

        {/* Formulaire */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Colonne principale */}
          <div className="lg:col-span-2 space-y-6">
            {/* Carte informations du courrier */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
                  <FileText className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    Contenu du Courrier
                  </h2>
                  <p className="text-sm text-gray-500">
                    Informations principales du courrier reçu
                  </p>
                </div>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Objet du courrier *
                  </label>
                  <input
                    type="text"
                    value={formData.objet}
                    onChange={(e) => handleChange("objet", e.target.value)}
                    placeholder="Ex: Demande d'audience, Rapport d'activités, Requête administrative..."
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder-gray-400"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Mots-clés
                  </label>
                  <div className="space-y-3">
                    <div className="flex space-x-3">
                      <input
                        type="text"
                        value={nouveauMotCle}
                        onChange={(e) => setNouveauMotCle(e.target.value)}
                        onKeyPress={(e) =>
                          e.key === "Enter" &&
                          (e.preventDefault(), ajouterMotCle())
                        }
                        placeholder="Ajouter un mot-clé"
                        className="flex-1 px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                      <button
                        onClick={ajouterMotCle}
                        className="px-4 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-colors font-medium"
                      >
                        Ajouter
                      </button>
                    </div>
                    {formData.motsCles.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {formData.motsCles.map((mot, index) => (
                          <span
                            key={index}
                            className="inline-flex items-center space-x-2 px-3 py-2 bg-blue-100 text-blue-800 text-sm rounded-full"
                          >
                            <span>{mot}</span>
                            <button
                              onClick={() => supprimerMotCle(mot)}
                              className="hover:text-blue-900 transition-colors text-sm"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description / Observations
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) =>
                      handleChange("description", e.target.value)
                    }
                    placeholder="Notes supplémentaires, observations particulières, contexte..."
                    rows={4}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none placeholder-gray-400"
                  />
                </div>
              </div>
            </div>

            {/* Carte documents joints - EXPÉRIENCE UTILISATEUR AMÉLIORÉE */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center">
                    <Upload className="w-5 h-5 text-purple-600" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900">
                      Documents Joints
                    </h2>
                    <p className="text-sm text-gray-500">
                      Documents accompagnant le courrier
                    </p>
                  </div>
                </div>
                <button
                  onClick={addDocument}
                  className="flex items-center space-x-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-medium"
                >
                  <Upload className="w-4 h-4" />
                  <span>Ajouter un document</span>
                </button>
              </div>

              {documents.length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-xl bg-gray-50/50">
                  <Upload className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-500 font-medium">
                    Aucun document joint
                  </p>
                  <p className="text-sm text-gray-400 mt-1">
                    Ajoutez les documents reçus avec le courrier
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {documents.map((document) => (
                    <div
                      key={document.id}
                      className={`p-4 border rounded-xl transition-all duration-300 ${getStatusColor(
                        document.status
                      )}`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-start space-x-4 flex-1">
                          <div className="w-10 h-10 bg-white rounded-lg border flex items-center justify-center flex-shrink-0">
                            {getStatusIcon(document.status)}
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center space-x-3 mb-2">
                              <span className="font-medium text-sm truncate">
                                {document.nomFichier ||
                                  "Aucun fichier sélectionné"}
                              </span>
                              {document.file && (
                                <span className="flex items-center space-x-1 text-xs text-gray-500">
                                  {getFileIcon(document.file.name)}
                                  <span>
                                    {(document.file.size / 1024 / 1024).toFixed(
                                      2
                                    )}{" "}
                                    MB
                                  </span>
                                </span>
                              )}
                            </div>

                            {/* Barre de progression */}
                            {document.status === "uploading" && (
                              <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                                <div
                                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                                  style={{
                                    width: `${document.uploadProgress}%`,
                                  }}
                                />
                              </div>
                            )}

                            {/* Informations de statut */}
                            <div className="flex items-center space-x-4 text-xs">
                              <select
                                value={document.typeDocument}
                                onChange={(e) =>
                                  updateDocument(
                                    document.id,
                                    "typeDocument",
                                    e.target.value
                                  )
                                }
                                disabled={document.status === "uploading"}
                                className="px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                              >
                                <option value="ORIGINAL">Original</option>
                                <option value="COPIE">Copie</option>
                                <option value="ACCUSE_RECEPTION">
                                  Accusé de réception
                                </option>
                                <option value="ANNEXE">Annexe</option>
                              </select>

                              <span
                                className={`px-2 py-1 rounded-full text-xs font-medium ${
                                  document.status === "success"
                                    ? "bg-green-100 text-green-800"
                                    : document.status === "error"
                                    ? "bg-red-100 text-red-800"
                                    : document.status === "uploading"
                                    ? "bg-blue-100 text-blue-800"
                                    : "bg-gray-100 text-gray-800"
                                }`}
                              >
                                {document.status === "success" && "Terminé"}
                                {document.status === "error" && "Erreur"}
                                {document.status === "uploading" &&
                                  `Upload ${document.uploadProgress}%`}
                                {document.status === "pending" && "En attente"}
                              </span>

                              {document.error && (
                                <span className="text-red-600 text-xs">
                                  {document.error}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2 ml-4">
                          {document.status === "pending" && !document.file && (
                            <label className="cursor-pointer px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium">
                              Choisir
                              <input
                                type="file"
                                className="hidden"
                                onChange={(e) =>
                                  updateDocument(
                                    document.id,
                                    "file",
                                    e.target.files?.[0] || null
                                  )
                                }
                              />
                            </label>
                          )}

                          {document.file && document.status === "pending" && (
                            <label className="cursor-pointer px-3 py-1.5 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors text-sm font-medium">
                              Changer
                              <input
                                type="file"
                                className="hidden"
                                onChange={(e) =>
                                  updateDocument(
                                    document.id,
                                    "file",
                                    e.target.files?.[0] || null
                                  )
                                }
                              />
                            </label>
                          )}

                          <button
                            onClick={() => removeDocument(document.id)}
                            disabled={document.status === "uploading"}
                            className="p-1.5 text-gray-400 hover:text-red-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Résumé des documents */}
              {documents.length > 0 && (
                <div className="mt-4 p-3 bg-gray-50 rounded-lg border">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">
                      {documents.length} document(s) ajouté(s)
                    </span>
                    <div className="flex items-center space-x-4">
                      <span className="text-green-600">
                        {documents.filter((d) => d.status === "success").length}{" "}
                        terminé(s)
                      </span>
                      <span className="text-blue-600">
                        {
                          documents.filter((d) => d.status === "uploading")
                            .length
                        }{" "}
                        en cours
                      </span>
                      <span className="text-red-600">
                        {documents.filter((d) => d.status === "error").length}{" "}
                        erreur(s)
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Colonne latérale */}
          <div className="space-y-6">
            {/* Carte expéditeur */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center">
                  {getTypeExpediteurIcon(formData.typeExpediteur)}
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    Expéditeur
                  </h2>
                  <p className="text-sm text-gray-500">
                    Informations sur la source du courrier
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Type d'expéditeur *
                  </label>
                  <select
                    value={formData.typeExpediteur}
                    onChange={(e) =>
                      handleSelectChange(
                        "typeExpediteur",
                        e.target.value as TypeExpediteur
                      )
                    }
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="CITOYEN">Citoyen</option>
                    <option value="ENTREPRISE">Entreprise</option>
                    <option value="ONG">ONG</option>
                    <option value="COMMERCANT">Commerçant</option>
                    <option value="ADMINISTRATION">Administration</option>
                    <option value="AUTRE">Autre</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nom / Raison sociale *
                  </label>
                  <input
                    type="text"
                    value={formData.nomExpediteur}
                    onChange={(e) =>
                      handleChange("nomExpediteur", e.target.value)
                    }
                    placeholder="Nom complet ou raison sociale"
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <Phone className="w-4 h-4 inline mr-2" />
                      Contact
                    </label>
                    <input
                      type="text"
                      value={formData.contactExpediteur}
                      onChange={(e) =>
                        handleChange("contactExpediteur", e.target.value)
                      }
                      placeholder="Téléphone ou email"
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <MapPin className="w-4 h-4 inline mr-2" />
                      Adresse
                    </label>
                    <textarea
                      value={formData.adresseExpediteur}
                      onChange={(e) =>
                        handleChange("adresseExpediteur", e.target.value)
                      }
                      placeholder="Adresse complète de l'expéditeur"
                      rows={3}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Carte classification */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 bg-orange-50 rounded-xl flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-orange-600" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    Classification
                  </h2>
                  <p className="text-sm text-gray-500">
                    Dates et affectation du courrier
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Date de dépôt
                    </label>
                    <div className="relative">
                      <Calendar className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                      <input
                        type="date"
                        value={formData.dateDepot}
                        onChange={(e) =>
                          handleChange("dateDepot", e.target.value)
                        }
                        className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Date de réception
                    </label>
                    <div className="relative">
                      <Calendar className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                      <input
                        type="date"
                        value={formData.dateReception}
                        onChange={(e) =>
                          handleChange("dateReception", e.target.value)
                        }
                        className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Coordination concernée *
                  </label>
                  <select
                    value={formData.coordinationId}
                    onChange={(e) =>
                      handleChange("coordinationId", e.target.value)
                    }
                    disabled={loadingCoordinations}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50"
                  >
                    <option value="">Sélectionnez une coordination</option>
                    {coordinations.map((coord) => (
                      <option key={coord.id} value={coord.id}>
                        {coord.nom}
                      </option>
                    ))}
                  </select>
                  {loadingCoordinations && (
                    <p className="text-sm text-gray-500 mt-2">
                      Chargement des coordinations...
                    </p>
                  )}
                  {!loadingCoordinations && coordinations.length === 0 && (
                    <p className="text-sm text-red-500 mt-2">
                      Aucune coordination disponible
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Niveau de priorité *
                  </label>
                  <select
                    value={formData.priorite}
                    onChange={(e) =>
                      handleSelectChange("priorite", e.target.value as Priorite)
                    }
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="NORMAL">Normale</option>
                    <option value="URGENT">Urgente</option>
                    <option value="FAIBLE">Faible</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Information du processus cohérent */}
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
              <div className="flex items-center space-x-3">
                <Users className="w-5 h-5 text-blue-600 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    Processus d'analyse
                  </p>
                  <p className="text-sm text-gray-600">
                    Le Directeur de Cabinet analysera ce courrier et décidera de
                    la coordination définitive et de l'assignation
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
