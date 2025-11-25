// src/app/dashboard/coordonnations/[id]/modifier/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Building,
  Save,
  X,
  ArrowLeft,
  Mail,
  Phone,
  Palette,
  Hash,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/hooks/useApi";
import { useRequireAuth } from "@/hooks/useRequireAuth";

// Interfaces CORRECTEMENT définies
interface Utilisateur {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  role: string;
}

interface CoordinationFormData {
  nom: string;
  description: string;
  responsableId: string; // MODIFICATION: responsableId au lieu de responsable
  email?: string;
  telephone?: string;
  couleur?: string;
  ordreAffichage?: number;
}

interface CoordinationApiResponse {
  id: string;
  nom: string;
  description: string;
  responsableId: string; // MODIFICATION
  responsable?: Utilisateur; // AJOUT: Données du responsable
  email?: string;
  telephone?: string;
  couleur?: string;
  ordreAffichage?: number;
  dateCreation: string;
  dateMiseAJour: string;
}

export default function ModifierCoordinationPage() {
  const params = useParams();
  const router = useRouter();
  const { apiCall } = useApi();
  const { isLoading: authLoading, isAuthenticated } = useRequireAuth();

  const [formData, setFormData] = useState<CoordinationFormData>({
    nom: "",
    description: "",
    responsableId: "", // MODIFICATION
    email: "",
    telephone: "",
    couleur: "#3B82F6",
    ordreAffichage: 0,
  });

  const [utilisateursEligibles, setUtilisateursEligibles] = useState<
    Utilisateur[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadingUtilisateurs, setLoadingUtilisateurs] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Charger les utilisateurs éligibles
  useEffect(() => {
    const chargerUtilisateursEligibles = async () => {
      try {
        setLoadingUtilisateurs(true);
        const response = await fetch(
          "/api/admin/utilisateurs?roles=DIRECTEUR_CABINET,MINISTRE_FINANCES,CONSEILLER"
        );

        if (response.ok) {
          const data = await response.json();
          setUtilisateursEligibles(data.utilisateurs || []);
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

  // Chargement des données actuelles
  useEffect(() => {
    if (authLoading || !isAuthenticated) return;

    const loadCoordinationData = async () => {
      try {
        setIsLoading(true);
        const response = await apiCall(`/api/coordinations/${params.id}`);

        if (response.success && response.data) {
          const coordination = response.data as CoordinationApiResponse;
          setFormData({
            nom: coordination.nom || "",
            description: coordination.description || "",
            responsableId: coordination.responsableId || "", // MODIFICATION
            email: coordination.email || "",
            telephone: coordination.telephone || "",
            couleur: coordination.couleur || "#3B82F6",
            ordreAffichage: coordination.ordreAffichage || 0,
          });
        } else {
          throw new Error(response.error || "Erreur lors du chargement");
        }
      } catch (error) {
        console.error("Erreur chargement coordination:", error);
        toast.error("Erreur lors du chargement des données");
        router.push("/dashboard/coordonnations");
      } finally {
        setIsLoading(false);
      }
    };

    loadCoordinationData();
  }, [apiCall, params.id, authLoading, isAuthenticated, router]);

  // Validation du formulaire
  const validateForm = useCallback((): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.nom.trim()) {
      newErrors.nom = "Le nom est obligatoire";
    } else if (formData.nom.trim().length < 2) {
      newErrors.nom = "Le nom doit contenir au moins 2 caractères";
    }

    if (!formData.description.trim()) {
      newErrors.description = "La description est obligatoire";
    }

    // MODIFICATION: Validation du responsableId (optionnel maintenant)
    // if (!formData.responsableId.trim()) {
    //   newErrors.responsableId = "Le responsable est obligatoire";
    // }

    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Format d'email invalide";
    }

    if (
      formData.telephone &&
      !/^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/.test(
        formData.telephone
      )
    ) {
      newErrors.telephone = "Format de téléphone invalide";
    }

    if (formData.ordreAffichage && formData.ordreAffichage < 0) {
      newErrors.ordreAffichage = "L'ordre d'affichage doit être positif";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  // Soumission du formulaire
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error("Veuillez corriger les erreurs dans le formulaire");
      return;
    }

    try {
      setIsSubmitting(true);

      const response = await apiCall(`/api/coordinations/${params.id}`, {
        method: "PUT",
        body: JSON.stringify(formData),
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (response.success) {
        toast.success(response.message || "Coordination modifiée avec succès");
        router.push(`/dashboard/coordonnations/${params.id}`);
      } else {
        throw new Error(response.error || "Erreur lors de la modification");
      }
    } catch (error: unknown) {
      console.error("Erreur modification coordination:", error);

      const errorMessage =
        error instanceof Error
          ? error.message
          : "Erreur lors de la modification";

      if (errorMessage.includes("existe déjà")) {
        setErrors({ nom: "Une coordination avec ce nom existe déjà" });
        toast.error("Ce nom de coordination est déjà utilisé");
      } else {
        toast.error(errorMessage);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Gestion des changements de champs
  const handleChange = useCallback(
    (field: keyof CoordinationFormData, value: string | number) => {
      setFormData((prev) => ({ ...prev, [field]: value }));
      // Effacer l'erreur du champ quand l'utilisateur tape
      if (errors[field]) {
        setErrors((prev) => ({ ...prev, [field]: "" }));
      }
    },
    [errors]
  );

  // Couleurs prédéfinies cohérentes avec votre design
  const colorOptions = [
    { value: "#3B82F6", name: "Bleu" },
    { value: "#10B981", name: "Vert" },
    { value: "#F59E0B", name: "Ambre" },
    { value: "#EF4444", name: "Rouge" },
    { value: "#8B5CF6", name: "Violet" },
    { value: "#06B6D4", name: "Cyan" },
    { value: "#F97316", name: "Orange" },
    { value: "#84CC16", name: "Lime" },
  ];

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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement des données...</p>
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
            onClick={() =>
              router.push(`/dashboard/coordonnations/${params.id}`)
            }
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Retour aux détails</span>
          </button>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() =>
              router.push(`/dashboard/coordonnations/${params.id}`)
            }
            className="flex items-center space-x-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all"
          >
            <X className="w-4 h-4" />
            <span>Annuler</span>
          </button>

          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-all"
          >
            <Save className="w-4 h-4" />
            <span>{isSubmitting ? "Enregistrement..." : "Enregistrer"}</span>
          </button>
        </div>
      </div>

      {/* Formulaire */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-center space-x-3 mb-6">
          <div
            className="p-2 rounded-lg"
            style={{
              backgroundColor: formData.couleur
                ? `${formData.couleur}20`
                : "#EFF6FF",
              color: formData.couleur || "#3B82F6",
            }}
          >
            <Building className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Modifier la Coordination
            </h1>
            <p className="text-gray-600">
              Mettez à jour les informations de cette coordination
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section Informations principales */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Nom */}
            <div>
              <label
                htmlFor="nom"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Nom de la coordination *
              </label>
              <input
                id="nom"
                type="text"
                value={formData.nom}
                onChange={(e) => handleChange("nom", e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.nom ? "border-red-500" : "border-gray-300"
                }`}
                placeholder="Ex: Coordination Finances"
              />
              {errors.nom && (
                <p className="mt-1 text-sm text-red-600">{errors.nom}</p>
              )}
            </div>

            {/* Responsable - MODIFICATION: Sélecteur avec utilisateurs éligibles */}
            <div>
              <label
                htmlFor="responsableId"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Responsable
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <select
                  id="responsableId"
                  value={formData.responsableId}
                  onChange={(e) =>
                    handleChange("responsableId", e.target.value)
                  }
                  className={`w-full pl-10 pr-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none bg-white ${
                    errors.responsableId ? "border-red-500" : "border-gray-300"
                  }`}
                >
                  <option value="">Aucun responsable</option>
                  {loadingUtilisateurs ? (
                    <option value="" disabled>
                      Chargement des responsables...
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
              {errors.responsableId && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.responsableId}
                </p>
              )}
              <p className="text-xs text-gray-500 mt-1">
                Directeur de Cabinet, Ministre des Finances ou Conseiller
                uniquement
              </p>
            </div>
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="description"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Description *
            </label>
            <textarea
              id="description"
              value={formData.description}
              onChange={(e) => handleChange("description", e.target.value)}
              rows={3}
              className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.description ? "border-red-500" : "border-gray-300"
              }`}
              placeholder="Description des responsabilités de cette coordination..."
            />
            {errors.description && (
              <p className="mt-1 text-sm text-red-600">{errors.description}</p>
            )}
          </div>

          {/* Section Contact */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                <Mail className="w-4 h-4 inline mr-2" />
                Email
              </label>
              <input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => handleChange("email", e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.email ? "border-red-500" : "border-gray-300"
                }`}
                placeholder="exemple@maniema.cd"
              />
              {errors.email && (
                <p className="mt-1 text-sm text-red-600">{errors.email}</p>
              )}
            </div>

            {/* Téléphone */}
            <div>
              <label
                htmlFor="telephone"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                <Phone className="w-4 h-4 inline mr-2" />
                Téléphone
              </label>
              <input
                id="telephone"
                type="tel"
                value={formData.telephone}
                onChange={(e) => handleChange("telephone", e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.telephone ? "border-red-500" : "border-gray-300"
                }`}
                placeholder="+243 XX XXX XXXX"
              />
              {errors.telephone && (
                <p className="mt-1 text-sm text-red-600">{errors.telephone}</p>
              )}
            </div>
          </div>

          {/* Section Personnalisation */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Couleur */}
            <div>
              <label
                htmlFor="couleur"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                <Palette className="w-4 h-4 inline mr-2" />
                Couleur d'identification
              </label>
              <div className="grid grid-cols-4 gap-2 mb-2">
                {colorOptions.map((color) => (
                  <button
                    key={color.value}
                    type="button"
                    onClick={() => handleChange("couleur", color.value)}
                    className={`w-8 h-8 rounded-full border-2 ${
                      formData.couleur === color.value
                        ? "border-gray-900"
                        : "border-gray-300"
                    }`}
                    style={{ backgroundColor: color.value }}
                    title={color.name}
                  />
                ))}
              </div>
              <input
                id="couleur"
                type="text"
                value={formData.couleur}
                onChange={(e) => handleChange("couleur", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
                placeholder="#3B82F6"
              />
            </div>

            {/* Ordre d'affichage */}
            <div>
              <label
                htmlFor="ordreAffichage"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                <Hash className="w-4 h-4 inline mr-2" />
                Ordre d'affichage
              </label>
              <input
                id="ordreAffichage"
                type="number"
                min="0"
                value={formData.ordreAffichage}
                onChange={(e) =>
                  handleChange("ordreAffichage", parseInt(e.target.value) || 0)
                }
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.ordreAffichage ? "border-red-500" : "border-gray-300"
                }`}
              />
              {errors.ordreAffichage && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.ordreAffichage}
                </p>
              )}
              <p className="mt-1 text-sm text-gray-500">
                Définit l'ordre d'apparition dans les listes (0 = premier)
              </p>
            </div>
          </div>
        </form>

        {/* Aperçu en temps réel */}
        <div className="mt-8 p-4 bg-gray-50 rounded-lg border">
          <h3 className="text-sm font-medium text-gray-700 mb-3">Aperçu</h3>
          <div className="flex items-center space-x-3">
            <div
              className="p-2 rounded-lg"
              style={{
                backgroundColor: formData.couleur
                  ? `${formData.couleur}20`
                  : "#EFF6FF",
                color: formData.couleur || "#3B82F6",
              }}
            >
              <Building className="w-5 h-5" />
            </div>
            <div>
              <p className="font-medium text-gray-900">
                {formData.nom || "Nom de la coordination"}
              </p>
              <p className="text-sm text-gray-600">
                {formData.description || "Description..."}
              </p>
              {formData.responsableId && (
                <p className="text-xs text-blue-600 mt-1">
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
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
