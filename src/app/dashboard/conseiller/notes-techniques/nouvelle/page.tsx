//src/app/dashboard/conseiller/notes-techniques/nouvelle/page.tsx

"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { FileText, Save, X, Building, Loader } from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/hooks/useApi";

interface Dossier {
  id: string;
  numero: string;
  objet: string;
  coordination: {
    nom: string;
  };
}

interface DossiersResponse {
  success: boolean;
  data: {
    dossiers: Dossier[];
  };
}

interface CreateNoteResponse {
  success: boolean;
  data?: {
    note: {
      id: string;
    };
  };
  error?: string;
}

export default function NouvelleNotePage() {
  const router = useRouter();
  const { apiCall } = useApi();

  const [dossiers, setDossiers] = useState<Dossier[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    dossierId: "",
    type: "NOTE_TECHNIQUE",
    titre: "",
    contenu: "",
  });

  const typesNotes = [
    { value: "NOTE_TECHNIQUE", label: "Note Technique" },
    { value: "NOTE_INFORMATION", label: "Note d'Information" },
    { value: "PROPOSITION_ARRETE", label: "Proposition d'Arrêté" },
    { value: "RAPPORT_ANALYSE", label: "Rapport d'Analyse" },
  ];

  const loadDossiers = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = (await apiCall(
        "/api/dossiers/mes-dossiers?statut=EN_TRAITEMENT"
      )) as DossiersResponse;

      if (
        response.success &&
        response.data &&
        Array.isArray(response.data.dossiers)
      ) {
        setDossiers(response.data.dossiers);
      } else {
        throw new Error("Format de données invalide");
      }
    } catch (error) {
      console.error("Erreur chargement dossiers:", error);
      toast.error("Erreur lors du chargement des dossiers");
    } finally {
      setIsLoading(false);
    }
  }, [apiCall]); //

  useEffect(() => {
    loadDossiers();
  }, [loadDossiers]);

  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.dossierId || !formData.titre || !formData.contenu) {
      toast.error("Veuillez remplir tous les champs obligatoires");
      return;
    }

    try {
      setIsSubmitting(true);

      // ✅ CORRECTION : Passer les données directement sans le wrapper body
      const response = (await apiCall("/api/notes-techniques", {
        method: "POST",
        body: JSON.stringify(formData), // ✅ Ajouter JSON.stringify
      })) as CreateNoteResponse;

      if (response.success && response.data) {
        toast.success("Note technique créée avec succès");
        router.push("/dashboard/conseiller/notes-techniques");
      } else {
        throw new Error(response.error || "Erreur lors de la création");
      }
    } catch (error) {
      console.error("Erreur création note:", error);
      toast.error("Erreur lors de la création de la note technique");
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedDossier = dossiers.find((d) => d.id === formData.dossierId);

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Nouvelle Note Technique
          </h1>
          <p className="text-gray-600 mt-1">
            Rédigez une nouvelle note technique, analyse ou proposition
          </p>
        </div>

        <div className="flex space-x-3">
          <button
            onClick={() =>
              router.push("/dashboard/conseiller/notes-techniques")
            }
            className="flex items-center space-x-2 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors"
          >
            <X className="w-4 h-4" />
            <span>Annuler</span>
          </button>

          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="flex items-center space-x-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors"
          >
            {isSubmitting ? (
              <Loader className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>{isSubmitting ? "Création..." : "Créer la note"}</span>
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Colonne gauche - Informations de base */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Informations de base
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Dossier associé *
                  </label>
                  <select
                    name="dossierId"
                    value={formData.dossierId}
                    onChange={handleInputChange}
                    required
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    disabled={isLoading}
                  >
                    <option value="">Sélectionner un dossier</option>
                    {dossiers.map((dossier) => (
                      <option key={dossier.id} value={dossier.id}>
                        {dossier.numero} - {dossier.objet}
                      </option>
                    ))}
                  </select>
                  {isLoading && (
                    <p className="text-sm text-gray-500 mt-1 flex items-center">
                      <Loader className="w-3 h-3 animate-spin mr-1" />
                      Chargement des dossiers...
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Type de document *
                  </label>
                  <select
                    name="type"
                    value={formData.type}
                    onChange={handleInputChange}
                    required
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {typesNotes.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Titre de la note *
                  </label>
                  <input
                    type="text"
                    name="titre"
                    value={formData.titre}
                    onChange={handleInputChange}
                    required
                    placeholder="Ex: Analyse du projet de développement économique..."
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>

            {/* Informations du dossier sélectionné */}
            {selectedDossier && (
              <div className="bg-blue-50 rounded-2xl border border-blue-200 p-6">
                <h4 className="text-lg font-semibold text-blue-900 mb-3">
                  Informations du dossier
                </h4>
                <div className="space-y-2 text-sm text-blue-800">
                  <div className="flex items-center space-x-2">
                    <FileText className="w-4 h-4" />
                    <span className="font-medium">
                      {selectedDossier.numero}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Building className="w-4 h-4" />
                    <span>{selectedDossier.coordination.nom}</span>
                  </div>
                  <p className="text-blue-700 mt-2">{selectedDossier.objet}</p>
                </div>
              </div>
            )}
          </div>

          {/* Colonne droite - Contenu */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Contenu de la note
              </h3>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Contenu *
                </label>
                <textarea
                  name="contenu"
                  value={formData.contenu}
                  onChange={handleInputChange}
                  required
                  rows={15}
                  placeholder={`Rédigez votre note technique ici...

Vous pouvez structurer votre note avec :

1. CONTEXTE ET OBJET
   - Situation actuelle
   - Problématique identifiée
   - Objectifs de la note

2. ANALYSE ET DIAGNOSTIC
   - Données et éléments recueillis
   - Analyse technique détaillée
   - Points forts et points faibles

3. RECOMMANDATIONS
   - Propositions concrètes
   - Échéancier suggéré
   - Moyens à mettre en œuvre

4. CONCLUSION
   - Synthèse des recommandations
   - Perspectives`}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none font-mono text-sm"
                />
              </div>

              <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                <h4 className="text-sm font-semibold text-gray-900 mb-2">
                  Conseils de rédaction
                </h4>
                <ul className="text-sm text-gray-600 space-y-1">
                  <li>• Utilisez un langage clair et professionnel</li>
                  <li>
                    • Structurez votre analyse avec des parties distinctes
                  </li>
                  <li>• Appuyez vos recommandations sur des faits concrets</li>
                  <li>• Proposez des solutions réalisables et mesurables</li>
                  <li>• Anticipez les questions et objections possibles</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Barre d'actions en bas */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600">
              <p>Tous les champs marqués d'un * sont obligatoires</p>
            </div>

            <div className="flex space-x-3">
              <button
                type="button"
                onClick={() =>
                  router.push("/dashboard/conseiller/notes-techniques")
                }
                className="flex items-center space-x-2 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors"
              >
                <X className="w-4 h-4" />
                <span>Annuler</span>
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex items-center space-x-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors"
              >
                {isSubmitting ? (
                  <Loader className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>{isSubmitting ? "Création..." : "Créer la note"}</span>
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
