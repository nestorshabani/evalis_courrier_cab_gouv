// src/app/dashboard/calendrier/evenements/nouveau/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Calendar, ArrowLeft, Save, Users } from "lucide-react";
import { toast } from "sonner";

interface Utilisateur {
  id: string;
  nom: string;
  prenom?: string;
  email: string;
  role: string;
}

interface Coordination {
  id: string;
  nom: string;
  couleur?: string;
}

interface NouvelEvenementData {
  titre: string;
  description?: string;
  dateDebut: string;
  dateFin?: string;
  typeEvenement: string;
  priorite: "HAUTE" | "MOYENNE" | "BASSE";
  lieu?: string;
  participantsIds: string[];
  coordinationId?: string;
  rappel: boolean;
}

export default function NouvelEvenementPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [utilisateurs, setUtilisateurs] = useState<Utilisateur[]>([]);
  const [coordinations, setCoordinations] = useState<Coordination[]>([]);

  const [formData, setFormData] = useState<NouvelEvenementData>({
    titre: "",
    description: "",
    dateDebut: new Date().toISOString().slice(0, 16),
    dateFin: "",
    typeEvenement: "REUNION",
    priorite: "MOYENNE",
    lieu: "",
    participantsIds: [],
    coordinationId: "",
    rappel: true,
  });

  // Charger les utilisateurs et coordinations
  useEffect(() => {
    const chargerDonnees = async () => {
      try {
        const token = localStorage.getItem("auth-token");

        // Charger les utilisateurs
        const usersResponse = await fetch("/api/admin/utilisateurs", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (usersResponse.ok) {
          const usersData = await usersResponse.json();
          setUtilisateurs(usersData.data || []);
        }

        // Charger les coordinations
        const coordResponse = await fetch("/api/coordinations", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (coordResponse.ok) {
          const coordData = await coordResponse.json();
          setCoordinations(coordData.coordinations || []);
        }
      } catch (error) {
        console.error("Erreur chargement données:", error);
      }
    };

    chargerDonnees();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const token = localStorage.getItem("auth-token");

      // Préparer les données pour l'API
      const donneesAPI = {
        ...formData,
        dateDebut: new Date(formData.dateDebut).toISOString(),
        dateFin: formData.dateFin
          ? new Date(formData.dateFin).toISOString()
          : null,
        coordinationId: formData.coordinationId || null,
      };

      const response = await fetch("/api/calendrier/evenements", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(donneesAPI),
      });

      if (!response.ok) {
        throw new Error("Erreur lors de la création");
      }

      toast.success("Événement créé avec succès");
      router.push("/dashboard/calendrier");
      router.refresh();
    } catch (error) {
      console.error("Erreur création événement:", error);
      toast.error("Erreur lors de la création de l'événement");
    } finally {
      setLoading(false);
    }
  };

  type FieldValue = string | boolean | string[] | "HAUTE" | "MOYENNE" | "BASSE";

  const handleChange = (
    field: keyof NouvelEvenementData,
    value: FieldValue
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const toggleParticipant = (userId: string) => {
    setFormData((prev) => ({
      ...prev,
      participantsIds: prev.participantsIds.includes(userId)
        ? prev.participantsIds.filter((id) => id !== userId)
        : [...prev.participantsIds, userId],
    }));
  };

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => router.back()}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center">
            <Calendar className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Nouvel Événement
            </h1>
            <p className="text-gray-600 mt-1">
              Planifier un nouvel événement dans l'agenda
            </p>
          </div>
        </div>
      </div>

      {/* Formulaire */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Titre et Type */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Titre de l'événement *
              </label>
              <input
                type="text"
                required
                value={formData.titre}
                onChange={(e) => handleChange("titre", e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Ex: Réunion hebdomadaire"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Type d'événement *
              </label>
              <select
                value={formData.typeEvenement}
                onChange={(e) => handleChange("typeEvenement", e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="REUNION">Réunion</option>
                <option value="ECHEANCE">Échéance</option>
                <option value="AUDIT">Audit</option>
                <option value="RAPPORT">Rapport</option>
                <option value="FORMATION">Formation</option>
                <option value="VISITE">Visite</option>
                <option value="AUTRE">Autre</option>
              </select>
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Date et heure de début *
              </label>
              <input
                type="datetime-local"
                required
                value={formData.dateDebut}
                onChange={(e) => handleChange("dateDebut", e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Date et heure de fin
              </label>
              <input
                type="datetime-local"
                value={formData.dateFin}
                onChange={(e) => handleChange("dateFin", e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Priorité et Coordination */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Priorité
              </label>
              <select
                value={formData.priorite}
                onChange={(e) => handleChange("priorite", e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="BASSE">Basse</option>
                <option value="MOYENNE">Moyenne</option>
                <option value="HAUTE">Haute</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Coordination
              </label>
              <select
                value={formData.coordinationId}
                onChange={(e) => handleChange("coordinationId", e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Sélectionner une coordination</option>
                {coordinations.map((coord) => (
                  <option key={coord.id} value={coord.id}>
                    {coord.nom}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Lieu */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Lieu
            </label>
            <input
              type="text"
              value={formData.lieu}
              onChange={(e) => handleChange("lieu", e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Ex: Salle de réunion A, Bureau du Directeur..."
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => handleChange("description", e.target.value)}
              rows={4}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              placeholder="Description détaillée de l'événement..."
            />
          </div>

          {/* Participants */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              <Users className="w-4 h-4 inline mr-2" />
              Participants
            </label>
            <div className="max-h-48 overflow-y-auto border border-gray-300 rounded-xl p-4">
              {utilisateurs.length === 0 ? (
                <p className="text-gray-500 text-center py-4">
                  Chargement des utilisateurs...
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {utilisateurs.map((user) => (
                    <label
                      key={user.id}
                      className="flex items-center space-x-3 p-2 hover:bg-gray-50 rounded-lg cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={formData.participantsIds.includes(user.id)}
                        onChange={() => toggleParticipant(user.id)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {user.prenom} {user.nom}
                        </p>
                        <p className="text-xs text-gray-500">{user.role}</p>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </div>
            <p className="text-sm text-gray-500 mt-2">
              {formData.participantsIds.length} participant(s) sélectionné(s)
            </p>
          </div>

          {/* Rappel */}
          <div className="flex items-center space-x-3">
            <input
              type="checkbox"
              id="rappel"
              checked={formData.rappel}
              onChange={(e) => handleChange("rappel", e.target.checked)}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <label htmlFor="rappel" className="text-sm text-gray-700">
              Activer le rappel avant l'événement
            </label>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end space-x-4 pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={() => router.back()}
              className="px-6 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-medium"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading || !formData.titre || !formData.dateDebut}
              className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Save className="w-5 h-5" />
              )}
              <span>Créer l'événement</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
