// src/app/dashboard/notes-techniques/nouvelle/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, Send, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface DossierOption {
  id: string;
  numero: string;
  objet: string;
  statut: string;
}

export default function NouvelleNoteTechniquePage() {
  const router = useRouter();
  const [dossiers, setDossiers] = useState<DossierOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [formData, setFormData] = useState({
    titre: "",
    dossierId: "",
    contenu: "",
  });

  const chargerDossiers = useCallback(async () => {
    try {
      const response = await fetch("/api/dossiers?statut=EN_TRAITEMENT&limit=50");
      const result = await response.json();
      
      if (result.success) {
        setDossiers(result.data.dossiers);
      } else {
        toast.error("Erreur lors du chargement des dossiers");
      }
    } catch (error) {
      console.error("Erreur chargement dossiers:", error);
      toast.error("Erreur de connexion au serveur");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    chargerDossiers();
  }, [chargerDossiers]);

  const handleSubmit = async (soumettre = false) => {
    if (!formData.titre || !formData.dossierId) {
      toast.error("Le titre et le dossier sont obligatoires");
      return;
    }

    try {
      setSaving(true);
      const response = await fetch("/api/notes-techniques", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...formData,
          soumettre,
        }),
      });

      const result = await response.json();

      if (result.success) {
        toast.success(
          soumettre 
            ? "Note technique soumise avec succès" 
            : "Note technique sauvegardée en brouillon"
        );
        router.push("/dashboard/notes-techniques");
      } else {
        toast.error(result.error || "Erreur lors de la sauvegarde");
      }
    } catch (error) {
      console.error("Erreur sauvegarde:", error);
      toast.error("Erreur lors de la sauvegarde");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => router.push("/dashboard/notes-techniques")}
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Retour</span>
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Nouvelle Note Technique
            </h1>
            <p className="text-gray-600 mt-1">
              Rédiger une nouvelle analyse technique
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => handleSubmit(false)}
            disabled={saving}
            className="flex items-center space-x-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all duration-200 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>Sauvegarder</span>
          </button>

          <button
            onClick={() => handleSubmit(true)}
            disabled={saving}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all duration-200 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span>Soumettre</span>
          </button>
        </div>
      </div>

      {/* Formulaire */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Titre */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Titre de la note technique *
            </label>
            <input
              type="text"
              value={formData.titre}
              onChange={(e) => setFormData({ ...formData, titre: e.target.value })}
              placeholder="Ex: Analyse d'impact économique du projet minier..."
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Contenu */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Contenu de l'analyse
            </label>
            <textarea
              value={formData.contenu}
              onChange={(e) => setFormData({ ...formData, contenu: e.target.value })}
              placeholder="Rédigez votre analyse technique détaillée..."
              rows={15}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
            />
          </div>
        </div>

        {/* Métadonnées */}
        <div className="space-y-6">
          {/* Dossier */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Dossier associé *
            </label>
            <select
              value={formData.dossierId}
              onChange={(e) => setFormData({ ...formData, dossierId: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Sélectionner un dossier</option>
              {dossiers.map((dossier) => (
                <option key={dossier.id} value={dossier.id}>
                  {dossier.numero} - {dossier.objet}
                </option>
              ))}
            </select>
            {dossiers.length === 0 && (
              <p className="text-sm text-gray-500 mt-2">
                Aucun dossier en traitement disponible
              </p>
            )}
          </div>

          {/* Instructions */}
          <div className="bg-blue-50 rounded-2xl border border-blue-200 p-6">
            <h3 className="font-semibold text-blue-900 mb-3">
              Instructions de rédaction
            </h3>
            <ul className="text-sm text-blue-700 space-y-2">
              <li>• Structurez votre analyse avec des sections claires</li>
              <li>• Incluez des données chiffrées lorsque possible</li>
              <li>• Proposez des recommandations actionnables</li>
              <li>• Vérifiez l'exactitude des informations</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}