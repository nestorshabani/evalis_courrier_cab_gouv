// src/app/dashboard/notes-techniques/[id]/editer/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Save, Send, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface NoteTechniqueDetail {
  id: string;
  titre: string;
  contenu?: string;
  dossier: {
    id: string;
    numero: string;
    objet: string;
  };
  dateCreation: string;
  statut: "BROUILLON" | "SOUMIS" | "VALIDE";
  auteur: {
    id: string;
    nom: string;
    prenom?: string;
  };
}

export default function EditerNoteTechniquePage() {
  const params = useParams();
  const router = useRouter();
  const [note, setNote] = useState<NoteTechniqueDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    titre: "",
    contenu: "",
  });

  const chargerNote = useCallback(
    async (id: string) => {
      try {
        const response = await fetch(`/api/notes-techniques/${id}`);
        const result = await response.json();

        if (result.success) {
          setNote(result.data.note);
          setFormData({
            titre: result.data.note.titre,
            contenu: result.data.note.contenu || "",
          });
        } else {
          toast.error("Note technique non trouvée");
          router.push("/dashboard/notes-techniques");
        }
      } catch (error) {
        console.error("Erreur chargement note:", error);
        toast.error("Erreur de connexion au serveur");
        router.push("/dashboard/notes-techniques");
      } finally {
        setLoading(false);
      }
    },
    [router]
  );

  useEffect(() => {
    if (params.id) {
      chargerNote(params.id as string);
    }
  }, [params.id, chargerNote]);

  const handleSubmit = async (soumettre = false) => {
    if (!formData.titre) {
      toast.error("Le titre est obligatoire");
      return;
    }

    try {
      setSaving(true);
      const response = await fetch(`/api/notes-techniques/${params.id}`, {
        method: "PUT",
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
            : "Note technique sauvegardée"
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

  if (!note) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900">
            Note technique non trouvée
          </h2>
        </div>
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
              Éditer la Note Technique
            </h1>
            <p className="text-gray-600 mt-1">
              Dossier: {note.dossier.numero} - {note.dossier.objet}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <div
            className={`px-3 py-1 rounded-full text-sm font-medium ${
              note.statut === "BROUILLON"
                ? "text-yellow-600 bg-yellow-50"
                : note.statut === "SOUMIS"
                ? "text-blue-600 bg-blue-50"
                : "text-green-600 bg-green-50"
            }`}
          >
            {note.statut === "BROUILLON"
              ? "Brouillon"
              : note.statut === "SOUMIS"
              ? "Soumis"
              : "Validé"}
          </div>

          {note.statut === "BROUILLON" && (
            <>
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
            </>
          )}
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
              onChange={(e) =>
                setFormData({ ...formData, titre: e.target.value })
              }
              disabled={note.statut !== "BROUILLON"}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500"
            />
          </div>

          {/* Contenu */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Contenu de l'analyse
            </label>
            <textarea
              value={formData.contenu}
              onChange={(e) =>
                setFormData({ ...formData, contenu: e.target.value })
              }
              disabled={note.statut !== "BROUILLON"}
              rows={15}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none disabled:bg-gray-50 disabled:text-gray-500"
            />
          </div>
        </div>

        {/* Informations */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Informations</h3>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-gray-600">Dossier</p>
                <p className="font-medium">{note.dossier.numero}</p>
                <p className="text-sm text-gray-500">{note.dossier.objet}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Auteur</p>
                <p className="font-medium">
                  {note.auteur.prenom} {note.auteur.nom}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Date de création</p>
                <p className="font-medium">
                  {new Date(note.dateCreation).toLocaleDateString("fr-FR")}
                </p>
              </div>
            </div>
          </div>

          {note.statut !== "BROUILLON" && (
            <div className="bg-yellow-50 rounded-2xl border border-yellow-200 p-6">
              <h3 className="font-semibold text-yellow-900 mb-2">
                Note en lecture seule
              </h3>
              <p className="text-sm text-yellow-700">
                Cette note a été{" "}
                {note.statut === "SOUMIS" ? "soumise" : "validée"} et ne peut
                plus être modifiée.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
