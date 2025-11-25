// src/app/dashboard/courriers/envoi/nouveau/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  Send,
  FileText,
  User,
  Building,
  AlertCircle,
} from "lucide-react";

interface Coordination {
  id: string;
  nom: string;
  couleur?: string;
}

export default function NouveauCourrierEnvoiPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [coordinations, setCoordinations] = useState<Coordination[]>([]);
  const [loadingCoordinations, setLoadingCoordinations] = useState(true);

  const [formData, setFormData] = useState({
    objet: "",
    description: "",
    destinataire: "", // Ce sera stocké dans nomExpediteur pour les sortants
    coordinationId: "",
    priorite: "NORMAL" as "URGENT" | "NORMAL" | "FAIBLE",
    motsCles: [] as string[],
  });

  // Charger les coordinations disponibles
  useEffect(() => {
    const fetchCoordinations = async () => {
      try {
        const response = await fetch("/api/coordinations");
        if (response.ok) {
          const data = await response.json();
          setCoordinations(data.coordinations || []);
        }
      } catch (error) {
        console.error("Erreur chargement coordinations:", error);
      } finally {
        setLoadingCoordinations(false);
      }
    };

    fetchCoordinations();
  }, []);

  const handleSubmit = async (action: "SAVE" | "SEND") => {
    if (!formData.objet || !formData.destinataire || !formData.coordinationId) {
      setError("Veuillez remplir tous les champs obligatoires");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const courrierData = {
        type: "SORTANT" as const,
        objet: formData.objet,
        description: formData.description,
        nomExpediteur: "Cabinet du Gouverneur", // Fixe pour les sortants
        coordinationId: formData.coordinationId,
        priorite: formData.priorite,
        motsCles: formData.motsCles,
        // Pour l'envoi immédiat, on peut mettre le statut à TRAITE
        statut: action === "SEND" ? "TRAITE" : "EN_ATTENTE",
        // Stocker le destinataire dans un champ personnalisé ou dans la description
        destinataire: formData.destinataire,
      };

      const response = await fetch("/api/courriers/envoi", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(courrierData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.error || "Erreur lors de la création du courrier"
        );
      }

      const courrier = await response.json();

      // Journalisation supplémentaire si envoyé immédiatement
      if (action === "SEND") {
        await fetch("/api/actions-traitement", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            typeAction: "ENVOI_COURRIER",
            courrierId: courrier.id,
            description: `Envoi immédiat du courrier ${courrier.numero} à ${formData.destinataire}`,
            dateDebut: new Date().toISOString(),
            dateFin: new Date().toISOString(),
          }),
        });
      }

      router.push(
        `/dashboard/courriers/envoi?created=true&action=${action.toLowerCase()}`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue");
      console.error("Erreur création courrier:", err);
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

  const isFormValid =
    formData.objet && formData.destinataire && formData.coordinationId;

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => router.push("/dashboard/courriers/envoi")}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Nouveau Courrier - Envoi
            </h1>
            <p className="text-gray-600 mt-1">
              Préparer un nouveau courrier sortant
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => router.push("/dashboard/courriers/envoi")}
            className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors"
          >
            Annuler
          </button>
          <button
            onClick={() => handleSubmit("SAVE")}
            disabled={isSubmitting || !isFormValid}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            {isSubmitting ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span className="font-medium">
              {isSubmitting ? "Enregistrement..." : "Enregistrer le brouillon"}
            </span>
          </button>
          <button
            onClick={() => handleSubmit("SEND")}
            disabled={isSubmitting || !isFormValid}
            className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-xl hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            <Send className="w-4 h-4" />
            <span className="font-medium">Enregistrer et Envoyer</span>
          </button>
        </div>
      </div>

      {/* Message d'erreur */}
      {error && (
        <div className="flex items-center space-x-3 p-4 bg-red-50 border border-red-200 rounded-xl">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
          <p className="text-red-800 text-sm">{error}</p>
        </div>
      )}

      {/* Formulaire */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Carte informations de base */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
                <FileText className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Contenu du courrier
                </h2>
                <p className="text-sm text-gray-500">
                  Rédigez le contenu du courrier sortant
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Objet du courrier *
                </label>
                <input
                  type="text"
                  value={formData.objet}
                  onChange={(e) => handleChange("objet", e.target.value)}
                  placeholder="Ex: Réponse à la demande, Convocation..."
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Mots-clés
                </label>
                <input
                  type="text"
                  placeholder="Séparés par des virgules (ex: subvention, agriculture, aide)"
                  onChange={(e) => {
                    const mots = e.target.value
                      .split(",")
                      .map((m) => m.trim())
                      .filter((m) => m);
                    handleChange("motsCles", mots);
                  }}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                {formData.motsCles.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {formData.motsCles.map((mot, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"
                      >
                        {mot}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Contenu / Message
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => handleChange("description", e.target.value)}
                  placeholder="Rédigez le contenu du courrier..."
                  rows={6}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {/* Carte destinataire */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center">
                <User className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Destinataire
                </h2>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Destinataire *
                </label>
                <input
                  type="text"
                  value={formData.destinataire}
                  onChange={(e) => handleChange("destinataire", e.target.value)}
                  placeholder="Ex: Ministère, Entreprise, Personne..."
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Expéditeur
                </label>
                <input
                  type="text"
                  value="Cabinet du Gouverneur"
                  readOnly
                  className="w-full px-4 py-3 border border-gray-300 bg-gray-50 rounded-xl text-gray-600"
                />
              </div>
            </div>
          </div>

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
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Coordination *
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
                  <p className="text-sm text-gray-500 mt-1">
                    Chargement des coordinations...
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Priorité *
                </label>
                <select
                  value={formData.priorite}
                  onChange={(e) =>
                    handleChange(
                      "priorite",
                      e.target.value as "URGENT" | "NORMAL" | "FAIBLE"
                    )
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
        </div>
      </div>
    </div>
  );
}
