// src/app/dashboard/conseiller/notes-techniques/[id]/editer/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  Send,
  Loader2,
  Brain,
  FileText,
  Building,
  User,
  Calendar,
  AlertTriangle,
  Lightbulb,
  Target,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/hooks/useApi";

type NoteType =
  | "NOTE_TECHNIQUE"
  | "NOTE_INFORMATION"
  | "PROPOSITION_ARRETE"
  | "RAPPORT_ANALYSE";
type NoteStatut = "BROUILLON" | "SOUMIS" | "VALIDE" | "REJETE";

interface NoteTechniqueDetail {
  id: string;
  titre: string;
  type: NoteType;
  contenu?: string;
  resume?: string;
  motsCles: string[];
  dossier: {
    id: string;
    numero: string;
    objet: string;
    coordination: {
      id: string;
      nom: string;
      couleur?: string;
    };
  };
  dateCreation: string;
  dateMiseAJour: string;
  statut: NoteStatut;
  auteur: {
    id: string;
    nom: string;
    prenom?: string;
    email?: string;
  };
  estValide: boolean;
  validePar?: string;
  dateValidation?: string;
  version: number;
}

interface DocumentTemplate {
  id: string;
  nom: string;
  type: string;
  structure: string;
}

interface FormData {
  titre: string;
  type: NoteType;
  contenu: string;
  resume: string;
  motsCles: string[];
  nouveauMotCle: string;
}

interface ApiResponseNote {
  success: boolean;
  data: {
    note: NoteTechniqueDetail;
  };
}

interface ApiResponseTemplates {
  success: boolean;
  data: {
    templates: DocumentTemplate[];
  };
}

export default function EditerNoteTechniqueConseillerPage() {
  const params = useParams();
  const router = useRouter();
  const { apiCall } = useApi();

  const [note, setNote] = useState<NoteTechniqueDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [templates, setTemplates] = useState<DocumentTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<string>("");

  const [formData, setFormData] = useState<FormData>({
    titre: "",
    type: "NOTE_TECHNIQUE",
    contenu: "",
    resume: "",
    motsCles: [],
    nouveauMotCle: "",
  });

  const chargerNote = useCallback(
    async (id: string) => {
      try {
        const response = (await apiCall(
          `/api/notes-techniques/${id}`
        )) as ApiResponseNote;

        if (response.success && response.data) {
          const noteData = response.data.note as NoteTechniqueDetail;
          setNote(noteData);
          setFormData({
            titre: noteData.titre,
            type: noteData.type,
            contenu: noteData.contenu || "",
            resume: noteData.resume || "",
            motsCles: noteData.motsCles || [],
            nouveauMotCle: "",
          });
        } else {
          toast.error("Note technique non trouvée");
          router.push("/dashboard/conseiller/notes-techniques");
        }
      } catch (error) {
        console.error("Erreur chargement note:", error);
        toast.error("Erreur de connexion au serveur");
        router.push("/dashboard/conseiller/notes-techniques");
      } finally {
        setLoading(false);
      }
    },
    [apiCall, router]
  );

  const chargerTemplates = useCallback(async () => {
    try {
      const response = (await apiCall(
        "/api/documents/templates?role=CONSEILLER"
      )) as ApiResponseTemplates;
      if (response.success && response.data) {
        setTemplates(response.data.templates as DocumentTemplate[]);
      }
    } catch (error) {
      console.error("Erreur chargement templates:", error);
    }
  }, [apiCall]);

  useEffect(() => {
    if (params.id) {
      chargerNote(params.id as string);
      chargerTemplates();
    }
  }, [params.id, chargerNote, chargerTemplates]);

  const appliquerTemplate = (templateId: string) => {
    const template = templates.find((t) => t.id === templateId);
    if (template && formData.contenu === "") {
      setFormData((prev) => ({
        ...prev,
        contenu: template.structure,
      }));
      setSelectedTemplate(templateId);
      toast.success(`Template "${template.nom}" appliqué`);
    }
  };

  const ajouterMotCle = () => {
    if (
      formData.nouveauMotCle.trim() &&
      !formData.motsCles.includes(formData.nouveauMotCle.trim())
    ) {
      setFormData((prev) => ({
        ...prev,
        motsCles: [...prev.motsCles, prev.nouveauMotCle.trim()],
        nouveauMotCle: "",
      }));
    }
  };

  const supprimerMotCle = (mot: string) => {
    setFormData((prev) => ({
      ...prev,
      motsCles: prev.motsCles.filter((m) => m !== mot),
    }));
  };

  const handleSubmit = async (soumettre = false) => {
    if (!formData.titre.trim()) {
      toast.error("Le titre est obligatoire");
      return;
    }

    if (!formData.contenu.trim()) {
      toast.error("Le contenu de l'analyse est obligatoire");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        titre: formData.titre.trim(),
        type: formData.type,
        contenu: formData.contenu.trim(),
        resume: formData.resume.trim(),
        motsCles: formData.motsCles,
        soumettre: soumettre,
      };

      const response = await apiCall(`/api/notes-techniques/${params.id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });

      if (response.success) {
        toast.success(
          soumettre
            ? "Note technique soumise pour validation avec succès"
            : "Note technique sauvegardée en brouillon"
        );
        router.push("/dashboard/conseiller/notes-techniques");
      } else {
        toast.error(response.error || "Erreur lors de la sauvegarde");
      }
    } catch (error) {
      console.error("Erreur sauvegarde:", error);
      toast.error("Erreur lors de la sauvegarde");
    } finally {
      setSaving(false);
    }
  };

  const getTypeConfig = (type: NoteType) => {
    switch (type) {
      case "NOTE_TECHNIQUE":
        return {
          icon: Brain,
          label: "Note Technique",
          color: "text-purple-600",
        };
      case "NOTE_INFORMATION":
        return {
          icon: Lightbulb,
          label: "Note d'Information",
          color: "text-blue-600",
        };
      case "PROPOSITION_ARRETE":
        return {
          icon: Target,
          label: "Proposition d'Arrêté",
          color: "text-orange-600",
        };
      case "RAPPORT_ANALYSE":
        return {
          icon: TrendingUp,
          label: "Rapport d'Analyse",
          color: "text-green-600",
        };
      default:
        return { icon: FileText, label: "Document", color: "text-gray-600" };
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50/50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-purple-600 mx-auto mb-4" />
          <p className="text-gray-600 text-lg font-medium">
            Chargement de votre analyse...
          </p>
        </div>
      </div>
    );
  }

  if (!note) {
    return (
      <div className="min-h-screen bg-gray-50/50 flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Note technique non trouvée
          </h2>
          <button
            onClick={() =>
              router.push("/dashboard/conseiller/notes-techniques")
            }
            className="text-purple-600 hover:text-purple-700 font-medium"
          >
            Retour aux notes techniques
          </button>
        </div>
      </div>
    );
  }

  const typeConfig = getTypeConfig(formData.type);
  const TypeIcon = typeConfig.icon;

  return (
    <div className="min-h-screen bg-gray-50/50">
      <div className="space-y-6">
        {/* En-tête amélioré */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() =>
                  router.push("/dashboard/conseiller/notes-techniques")
                }
                className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors p-2 hover:bg-gray-100 rounded-lg"
              >
                <ArrowLeft className="w-5 h-5" />
                <span className="font-medium">Retour</span>
              </button>

              <div className="flex items-center space-x-3">
                <div className="p-2 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl">
                  <TypeIcon className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">
                    Éditer l'Analyse Technique
                  </h1>
                  <div className="flex items-center space-x-4 mt-1 text-sm text-gray-600">
                    <div className="flex items-center space-x-1">
                      <FileText className="w-4 h-4" />
                      <span className="font-medium">{note.dossier.numero}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Building className="w-4 h-4" />
                      <span>{note.dossier.coordination.nom}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Calendar className="w-4 h-4" />
                      <span>v{note.version}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <div
                className={`px-3 py-1 rounded-full text-sm font-medium border ${
                  note.statut === "BROUILLON"
                    ? "text-yellow-700 bg-yellow-50 border-yellow-200"
                    : note.statut === "SOUMIS"
                    ? "text-blue-700 bg-blue-50 border-blue-200"
                    : note.statut === "VALIDE"
                    ? "text-green-700 bg-green-50 border-green-200"
                    : "text-red-700 bg-red-50 border-red-200"
                }`}
              >
                {note.statut === "BROUILLON"
                  ? "Brouillon"
                  : note.statut === "SOUMIS"
                  ? "En validation"
                  : note.statut === "VALIDE"
                  ? "Validée"
                  : "Rejetée"}
              </div>

              {note.statut === "BROUILLON" && (
                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => handleSubmit(false)}
                    disabled={saving}
                    className="flex items-center space-x-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all duration-200 disabled:opacity-50 shadow-sm"
                  >
                    {saving ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    <span className="font-medium">Sauvegarder</span>
                  </button>

                  <button
                    onClick={() => handleSubmit(true)}
                    disabled={saving}
                    className="flex items-center space-x-2 px-6 py-2 bg-gradient-to-br from-purple-600 to-purple-700 text-white rounded-xl hover:from-purple-700 hover:to-purple-800 transition-all duration-200 disabled:opacity-50 shadow-lg"
                  >
                    {saving ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    <span className="font-medium">Soumettre</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Contenu principal */}
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
          {/* Colonne principale - Formulaire */}
          <div className="xl:col-span-3 space-y-6">
            {/* Type et Titre */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Type d'analyse *
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        type: e.target.value as NoteType,
                      })
                    }
                    disabled={note.statut !== "BROUILLON"}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500"
                  >
                    <option value="NOTE_TECHNIQUE">Note Technique</option>
                    <option value="NOTE_INFORMATION">Note d'Information</option>
                    <option value="PROPOSITION_ARRETE">
                      Proposition d'Arrêté
                    </option>
                    <option value="RAPPORT_ANALYSE">Rapport d'Analyse</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Titre de l'analyse *
                  </label>
                  <input
                    type="text"
                    value={formData.titre}
                    onChange={(e) =>
                      setFormData({ ...formData, titre: e.target.value })
                    }
                    disabled={note.statut !== "BROUILLON"}
                    placeholder="Titre explicite de votre analyse technique..."
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500"
                  />
                </div>
              </div>
            </div>

            {/* Résumé exécutif */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Résumé exécutif
                <span className="text-gray-400 text-sm font-normal ml-1">
                  (Synthèse pour la direction - optionnel mais recommandé)
                </span>
              </label>
              <textarea
                value={formData.resume}
                onChange={(e) =>
                  setFormData({ ...formData, resume: e.target.value })
                }
                disabled={note.statut !== "BROUILLON"}
                rows={3}
                placeholder="Synthèse des conclusions principales et recommandations..."
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none disabled:bg-gray-50 disabled:text-gray-500"
              />
            </div>

            {/* Mots-clés */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Mots-clés
              </label>
              <div className="space-y-3">
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={formData.nouveauMotCle}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        nouveauMotCle: e.target.value,
                      })
                    }
                    disabled={note.statut !== "BROUILLON"}
                    placeholder="Ajouter un mot-clé..."
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500"
                    onKeyPress={(e) =>
                      e.key === "Enter" && (e.preventDefault(), ajouterMotCle())
                    }
                  />
                  <button
                    onClick={ajouterMotCle}
                    disabled={
                      note.statut !== "BROUILLON" ||
                      !formData.nouveauMotCle.trim()
                    }
                    className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Ajouter
                  </button>
                </div>

                {formData.motsCles.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {formData.motsCles.map((mot, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center space-x-1 px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm"
                      >
                        <span>{mot}</span>
                        {note.statut === "BROUILLON" && (
                          <button
                            onClick={() => supprimerMotCle(mot)}
                            className="text-purple-500 hover:text-purple-700"
                          >
                            ×
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Contenu de l'analyse */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <label className="block text-sm font-medium text-gray-700">
                  Contenu de l'analyse technique *
                </label>

                {templates.length > 0 && note.statut === "BROUILLON" && (
                  <select
                    value={selectedTemplate}
                    onChange={(e) => appliquerTemplate(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  >
                    <option value="">Appliquez un template...</option>
                    {templates.map((template) => (
                      <option key={template.id} value={template.id}>
                        {template.nom}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <textarea
                value={formData.contenu}
                onChange={(e) =>
                  setFormData({ ...formData, contenu: e.target.value })
                }
                disabled={note.statut !== "BROUILLON"}
                rows={20}
                placeholder={`Rédigez votre analyse technique complète...
                
• Contexte et problématique
• Analyse détaillée
• Données et éléments techniques
• Recommandations stratégiques
• Perspectives et implications`}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none disabled:bg-gray-50 disabled:text-gray-500 font-mono text-sm leading-relaxed"
              />
            </div>
          </div>

          {/* Colonne latérale - Informations */}
          <div className="space-y-6">
            {/* Informations du dossier */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center space-x-2">
                <FileText className="w-4 h-4" />
                <span>Dossier Associé</span>
              </h3>
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-gray-600">Numéro</p>
                  <p className="font-medium text-gray-900">
                    {note.dossier.numero}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Objet</p>
                  <p className="text-sm text-gray-700">{note.dossier.objet}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Coordination</p>
                  <div className="flex items-center space-x-2 mt-1">
                    {note.dossier.coordination.couleur && (
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{
                          backgroundColor: note.dossier.coordination.couleur,
                        }}
                      />
                    )}
                    <span className="text-sm font-medium text-gray-900">
                      {note.dossier.coordination.nom}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Métadonnées */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <h3 className="font-semibold text-gray-900 mb-4">Métadonnées</h3>
              <div className="space-y-3">
                <div className="flex items-center space-x-3">
                  <User className="w-4 h-4 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-600">Auteur</p>
                    <p className="text-sm font-medium text-gray-900">
                      {note.auteur.prenom} {note.auteur.nom}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <Calendar className="w-4 h-4 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-600">Création</p>
                    <p className="text-sm font-medium text-gray-900">
                      {new Date(note.dateCreation).toLocaleDateString("fr-FR")}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <Calendar className="w-4 h-4 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-600">
                      Dernière modification
                    </p>
                    <p className="text-sm font-medium text-gray-900">
                      {new Date(note.dateMiseAJour).toLocaleDateString("fr-FR")}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Aide à la rédaction */}
            {note.statut === "BROUILLON" && (
              <div className="bg-blue-50 rounded-2xl border border-blue-200 p-6">
                <h3 className="font-semibold text-blue-900 mb-3 flex items-center space-x-2">
                  <Lightbulb className="w-4 h-4" />
                  <span>Conseils de rédaction</span>
                </h3>
                <ul className="space-y-2 text-sm text-blue-700">
                  <li>• Structurez clairement votre analyse</li>
                  <li>• Utilisez des données précises et vérifiées</li>
                  <li>• Formulez des recommandations actionnables</li>
                  <li>• Anticipez les questions de la direction</li>
                  <li>• Relisez pour clarifier le propos</li>
                </ul>
              </div>
            )}

            {/* Alertes selon le statut */}
            {note.statut !== "BROUILLON" && (
              <div className="bg-yellow-50 rounded-2xl border border-yellow-200 p-6">
                <h3 className="font-semibold text-yellow-900 mb-2 flex items-center space-x-2">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Note en lecture seule</span>
                </h3>
                <p className="text-sm text-yellow-700">
                  Cette note a été{" "}
                  {note.statut === "SOUMIS"
                    ? "soumise pour validation"
                    : note.statut === "VALIDE"
                    ? "validée"
                    : "rejetée"}{" "}
                  et ne peut plus être modifiée.
                  {note.statut === "REJETE" &&
                    " Consultez les commentaires de validation."}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
