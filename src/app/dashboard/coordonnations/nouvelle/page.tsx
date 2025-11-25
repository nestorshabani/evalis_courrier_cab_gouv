// src/app/dashboard/coordonnations/nouvelle/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, Building, Hash, User, FileText } from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/hooks/useApi";
import { useRequireAuth } from "@/hooks/useRequireAuth";

interface Utilisateur {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  role: string;
}

export default function NouvelleCoordinationPage() {
  const router = useRouter();
  const { apiCall } = useApi();
  const { isLoading: authLoading } = useRequireAuth({
    requiredRole: "SUPER_ADMIN",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [utilisateursEligibles, setUtilisateursEligibles] = useState<
    Utilisateur[]
  >([]);
  const [loadingUtilisateurs, setLoadingUtilisateurs] = useState(true);

  const [formData, setFormData] = useState({
    nom: "",
    description: "",
    responsableId: "", // MODIFICATION: responsableId au lieu de responsable
    couleur: "#3B82F6",
    ordreAffichage: 0,
    email: "",
    telephone: "",
  });

  const couleursDisponibles = [
    { value: "#3B82F6", name: "Bleu", class: "bg-blue-500" },
    { value: "#EF4444", name: "Rouge", class: "bg-red-500" },
    { value: "#10B981", name: "Vert", class: "bg-green-500" },
    { value: "#F59E0B", name: "Jaune", class: "bg-yellow-500" },
    { value: "#8B5CF6", name: "Violet", class: "bg-purple-500" },
    { value: "#EC4899", name: "Rose", class: "bg-pink-500" },
    { value: "#06B6D4", name: "Cyan", class: "bg-cyan-500" },
    { value: "#F97316", name: "Orange", class: "bg-orange-500" },
  ];

  // Charger les utilisateurs éligibles (Directeurs, Ministres, Conseillers)
  useEffect(() => {
    const chargerUtilisateursEligibles = async () => {
      try {
        setLoadingUtilisateurs(true);
        const token = localStorage.getItem("auth-token");
        const response = await fetch(
          `/api/admin/utilisateurs?roles=${encodeURIComponent(
            "DIRECTEUR_CABINET,MINISTRE_FINANCES,CONSEILLER"
          )}`,
          {
            headers: {
              "Authorization": "Bearer " + token,
            },
          }
        );

        if (response.ok) {
          const result = await response.json();
          setUtilisateursEligibles(result.data || []);
        } else {
          console.error("Erreur chargement utilisateurs éligibles");
          toast.error("Erreur lors du chargement des responsables disponibles");
        }
      } catch (error) {
        console.error("Erreur chargement utilisateurs:", error);
        toast.error("Impossible de charger la liste des responsables");
      } finally {
        setLoadingUtilisateurs(false);
      }
    };

    chargerUtilisateursEligibles();
  }, []);

  const handleInputChange = (field: string, value: string | number) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const validateForm = (): boolean => {
    if (!formData.nom.trim()) {
      toast.error("Le nom de la coordination est requis");
      return false;
    }

    if (formData.nom.trim().length < 3) {
      toast.error("Le nom doit contenir au moins 3 caractères");
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await apiCall("/api/coordinations", {
        method: "POST",
        body: JSON.stringify(formData),
      });

      if (!response.success) {
        throw new Error(response.error || "Erreur lors de la création");
      }

      toast.success("Coordination créée avec succès !");

      // Redirection vers la liste après succès
      setTimeout(() => {
        router.push("/dashboard/coordonnations");
      }, 1000);
    } catch (error) {
      console.error("Erreur création coordination:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Erreur lors de la création de la coordination"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    router.push("/dashboard/coordonnations");
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête de page */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={handleCancel}
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Nouvelle Coordination
            </h1>
            <p className="text-gray-600 mt-1">
              Créer une nouvelle unité administrative du cabinet
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleCancel}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all duration-200"
          >
            Annuler
          </button>

          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-all duration-200 shadow-sm hover:shadow-md"
          >
            {isSubmitting ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span className="font-medium">
              {isSubmitting ? "Création..." : "Créer la coordination"}
            </span>
          </button>
        </div>
      </div>

      {/* Formulaire */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {/* En-tête du formulaire */}
        <div className="border-b border-gray-200 bg-gray-50 px-6 py-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Building className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                Informations de la Coordination
              </h2>
              <p className="text-sm text-gray-600">
                Définissez les caractéristiques de la nouvelle unité
                administrative
              </p>
            </div>
          </div>
        </div>

        {/* Corps du formulaire */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Nom */}
            <div className="lg:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nom de la coordination <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Building className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <input
                  type="text"
                  value={formData.nom}
                  onChange={(e) => handleInputChange("nom", e.target.value)}
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Ex: Coordination Développement Économique"
                  required
                />
              </div>
            </div>

            {/* Description */}
            <div className="lg:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description
              </label>
              <div className="relative">
                <FileText className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <textarea
                  value={formData.description}
                  onChange={(e) =>
                    handleInputChange("description", e.target.value)
                  }
                  rows={3}
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Décrivez les missions et responsabilités de cette coordination..."
                />
              </div>
            </div>

            {/* Responsable - MODIFICATION: Sélecteur avec utilisateurs éligibles */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Responsable
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <select
                  value={formData.responsableId}
                  onChange={(e) =>
                    handleInputChange("responsableId", e.target.value)
                  }
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white"
                >
                  <option value="">Aucun responsable</option>
                  {loadingUtilisateurs ? (
                    <option value="" disabled>
                      Chargement...
                    </option>
                  ) : (
                    utilisateursEligibles.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.prenom} {user.nom} ({user.role})
                      </option>
                    ))
                  )}
                </select>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Directeur de Cabinet, Ministre des Finances ou Conseiller
                uniquement
              </p>
            </div>

            {/* Ordre d'affichage */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Ordre d'affichage
              </label>
              <div className="relative">
                <Hash className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <input
                  type="number"
                  value={formData.ordreAffichage}
                  onChange={(e) =>
                    handleInputChange(
                      "ordreAffichage",
                      parseInt(e.target.value) || 0
                    )
                  }
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="0"
                  min="0"
                  max="100"
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Définit l'ordre d'apparition dans les listes (0 = premier)
              </p>
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange("email", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="email@coordination.gouv.cd"
              />
            </div>

            {/* Téléphone */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Téléphone
              </label>
              <input
                type="tel"
                value={formData.telephone}
                onChange={(e) => handleInputChange("telephone", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="+243 XX XXX XXXX"
              />
            </div>

            {/* Couleur */}
            <div className="lg:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Couleur d'identification
              </label>
              <div className="flex flex-wrap gap-3">
                {couleursDisponibles.map((couleur) => (
                  <button
                    key={couleur.value}
                    type="button"
                    onClick={() => handleInputChange("couleur", couleur.value)}
                    className={`flex items-center space-x-2 px-3 py-2 border rounded-lg transition-all ${
                      formData.couleur === couleur.value
                        ? "border-blue-500 bg-blue-50"
                        : "border-gray-300 hover:border-gray-400"
                    }`}
                  >
                    <div
                      className="w-4 h-4 rounded-full"
                      style={{ backgroundColor: couleur.value }}
                    />
                    <span className="text-sm text-gray-700">
                      {couleur.name}
                    </span>
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-2">
                Cette couleur sera utilisée pour identifier visuellement la
                coordination
              </p>
            </div>
          </div>

          {/* Aperçu */}
          <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
            <h3 className="text-sm font-medium text-gray-700 mb-3">Aperçu</h3>
            <div className="flex items-center space-x-3 p-3 bg-white rounded-lg border border-gray-200">
              <div
                className="p-2 rounded-lg"
                style={{
                  backgroundColor: `${formData.couleur}20`,
                  color: formData.couleur,
                }}
              >
                <Building className="w-5 h-5" />
              </div>
              <div>
                <div className="font-medium text-gray-900">
                  {formData.nom || "Nom de la coordination"}
                </div>
                <div className="text-sm text-gray-500">
                  {formData.description || "Description de la coordination"}
                </div>
                {formData.responsableId && (
                  <div className="text-xs text-blue-600 mt-1">
                    Responsable:{" "}
                    {utilisateursEligibles.find(
                      (u) => u.id === formData.responsableId
                    )
                      ? `${
                          utilisateursEligibles.find(
                            (u) => u.id === formData.responsableId
                          )?.prenom
                        } ${
                          utilisateursEligibles.find(
                            (u) => u.id === formData.responsableId
                          )?.nom
                        }`
                      : "Assigné"}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Informations importantes */}
          <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex items-start space-x-3">
              <div className="p-1 bg-blue-100 rounded">
                <Building className="w-4 h-4 text-blue-600" />
              </div>
              <div>
                <h3 className="text-sm font-medium text-blue-900">
                  Informations importantes
                </h3>
                <ul className="mt-1 text-xs text-blue-700 space-y-1">
                  <li>
                    • La coordination sera immédiatement opérationnelle après
                    création
                  </li>
                  <li>
                    • Vous pourrez assigner des utilisateurs à cette
                    coordination
                  </li>
                  <li>
                    • Seuls les Directeurs, Ministres et Conseillers peuvent
                    être responsables
                  </li>
                  <li>
                    • L'ordre d'affichage peut être modifié ultérieurement
                  </li>
                  <li>
                    • Les couleurs aident à l'identification visuelle rapide
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
