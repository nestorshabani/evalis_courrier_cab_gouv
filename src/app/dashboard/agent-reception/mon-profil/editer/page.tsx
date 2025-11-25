// src/app/dashboard/agent-reception/mon-profil/editer/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  User,
  Mail,
  Phone,
  Building,
  Shield,
  Eye,
  EyeOff,
  Lock,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { RoleUtilisateur } from "@prisma/client";

interface Coordination {
  id: string;
  nom: string;
  description: string | null;
}

export default function ModifierUtilisateurPage() {
  const router = useRouter();
  const [, setUserId] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("auth-token");
    fetch("/api/auth/me", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setUserId(data.user.id);
        }
      });
  }, []);

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [coordinations, setCoordinations] = useState<Coordination[]>([]);

  const [formData, setFormData] = useState({
    nom: "",
    prenom: "",
    email: "",
    telephone: "",
    role: "" as RoleUtilisateur | "",
    coordinationId: "",
    motDePasse: "",
    confirmMotDePasse: "",
    estActif: true,
  });

  // Charger les coordinations
  useEffect(() => {
    const chargerCoordinations = async () => {
      try {
        const response = await fetch("/api/coordinations");
        if (response.ok) {
          const data = await response.json();
          setCoordinations(data.data || []);
        }
      } catch (error) {
        console.error("Erreur chargement coordinations:", error);
        toast.error("Erreur lors du chargement des coordinations");
      }
    };

    chargerCoordinations();
  }, []);

  // Charger l'utilisateur
  // Charger l'utilisateur
  useEffect(() => {
    const chargerUtilisateur = async () => {
      try {
        setIsLoading(true);
        const token = localStorage.getItem("auth-token");

        const response = await fetch(`/api/auth/me`, {
          headers: {
            Authorization: "Bearer " + token,
          },
        });

        if (!response.ok) {
          throw new Error("Erreur lors du chargement de l'utilisateur");
        }

        const result = await response.json();

        if (result.success && result.user) {
          const utilisateur = result.user;
          setFormData({
            nom: utilisateur.nom,
            prenom: utilisateur.prenom || "",
            email: utilisateur.email,
            telephone: utilisateur.telephone || "",
            role: utilisateur.role,
            coordinationId: utilisateur.coordination?.id || "",
            motDePasse: "",
            confirmMotDePasse: "",
            estActif: utilisateur.estActif,
          });
        } else {
          throw new Error(result.error || "Utilisateur non trouvé");
        }
      } catch (error) {
        console.error("Erreur chargement utilisateur:", error);
        toast.error("Erreur lors du chargement de l'utilisateur");
        router.push("/dashboard/agent-reception/mon-profil");
      } finally {
        setIsLoading(false);
      }
    };

    chargerUtilisateur();
  }, [router]);

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const validateForm = (): boolean => {
    if (!formData.nom || !formData.email || !formData.role) {
      toast.error("Veuillez remplir tous les champs obligatoires");
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      toast.error("Veuillez entrer une adresse email valide");
      return false;
    }

    if (formData.motDePasse && formData.motDePasse.length < 8) {
      toast.error("Le mot de passe doit contenir au moins 8 caractères");
      return false;
    }

    if (formData.motDePasse !== formData.confirmMotDePasse) {
      toast.error("Les mots de passe ne correspondent pas");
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
      // Récupérer le token d'authentification (adaptez selon votre système)
      const token = localStorage.getItem("auth-token"); // À adapter
      // Préparer les données de mise à jour avec un type spécifique
      interface UpdateData {
        nom: string;
        prenom: string;
        email: string;
        telephone: string;
        role: RoleUtilisateur;
        coordinationId: string | null;
        estActif: boolean;
        motDePasse?: string;
      }

      const updateData: UpdateData = {
        nom: formData.nom,
        prenom: formData.prenom,
        email: formData.email,
        telephone: formData.telephone,
        role: formData.role as RoleUtilisateur,
        coordinationId: formData.coordinationId || null,
        estActif: formData.estActif,
      };

      // Ajouter le mot de passe seulement s'il est modifié
      if (formData.motDePasse) {
        updateData.motDePasse = formData.motDePasse;
      }

      const response = await fetch(`/api/auth/me`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify(updateData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Erreur lors de la modification");
      }

      toast.success("Utilisateur modifié avec succès !");

      setTimeout(() => {
        router.push("/dashboard/agent-reception/mon-profil");
      }, 1000);
    } catch (error) {
      console.error("Erreur modification:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Erreur lors de la modification de l'utilisateur"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    router.push("/dashboard/personnel");
  };

  const getPasswordStrength = (
    password: string
  ): { strength: string; color: string } => {
    if (password.length === 0) return { strength: "", color: "gray" };
    if (password.length < 8) return { strength: "Faible", color: "red" };

    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

    const score = [
      hasUpperCase,
      hasLowerCase,
      hasNumbers,
      hasSpecialChar,
    ].filter(Boolean).length;

    if (score >= 4) return { strength: "Fort", color: "green" };
    if (score >= 2) return { strength: "Moyen", color: "yellow" };
    return { strength: "Faible", color: "red" };
  };

  const passwordStrength = getPasswordStrength(formData.motDePasse);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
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
              Modifier l'Utilisateur
            </h1>
            <p className="text-gray-600 mt-1">
              Modifier les informations de {formData.prenom} {formData.nom}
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
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span className="font-medium">
              {isSubmitting ? "Mise à jour..." : "Mettre à jour"}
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
              <User className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                Informations Personnelles
              </h2>
              <p className="text-sm text-gray-600">
                Modifiez les informations de l'utilisateur
              </p>
            </div>
          </div>
        </div>

        {/* Corps du formulaire */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Nom */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nom <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.nom}
                onChange={(e) => handleInputChange("nom", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Entrez le nom de famille"
                required
              />
            </div>

            {/* Prénom */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Prénom
              </label>
              <input
                type="text"
                value={formData.prenom}
                onChange={(e) => handleInputChange("prenom", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Entrez le prénom"
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange("email", e.target.value)}
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="utilisateur@gouv-maniema.cd"
                  required
                />
              </div>
            </div>

            {/* Téléphone */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Téléphone
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <input
                  type="tel"
                  value={formData.telephone}
                  onChange={(e) =>
                    handleInputChange("telephone", e.target.value)
                  }
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="+243 XX XXX XXXX"
                />
              </div>
            </div>

            {/* Rôle */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Rôle <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Shield className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <select
                  value={formData.role}
                  onChange={(e) =>
                    handleInputChange("role", e.target.value as RoleUtilisateur)
                  }
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none"
                  required
                >
                  <option value="">Sélectionnez un rôle</option>
                  {Object.values(RoleUtilisateur).map((role) => (
                    <option key={role} value={role}>
                      {formatRole(role)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Coordination */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Coordination
              </label>
              <div className="relative">
                <Building className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <select
                  value={formData.coordinationId}
                  onChange={(e) =>
                    handleInputChange("coordinationId", e.target.value)
                  }
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none"
                >
                  <option value="">Sélectionnez une coordination</option>
                  {coordinations.map((coord) => (
                    <option key={coord.id} value={coord.id}>
                      {coord.nom}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Mot de passe */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nouveau mot de passe
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={formData.motDePasse}
                  onChange={(e) =>
                    handleInputChange("motDePasse", e.target.value)
                  }
                  className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Laissez vide pour inchangé"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {formData.motDePasse && (
                <div className="mt-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-500">
                      Force du mot de passe:
                    </span>
                    <span
                      className={`font-medium ${
                        passwordStrength.color === "green"
                          ? "text-green-600"
                          : passwordStrength.color === "yellow"
                          ? "text-yellow-600"
                          : "text-red-600"
                      }`}
                    >
                      {passwordStrength.strength}
                    </span>
                  </div>
                  <div className="mt-1 h-1 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${
                        passwordStrength.color === "green"
                          ? "bg-green-500"
                          : passwordStrength.color === "yellow"
                          ? "bg-yellow-500"
                          : "bg-red-500"
                      }`}
                      style={{
                        width:
                          passwordStrength.strength === "Fort"
                            ? "100%"
                            : passwordStrength.strength === "Moyen"
                            ? "66%"
                            : passwordStrength.strength === "Faible"
                            ? "33%"
                            : "0%",
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Confirmation mot de passe */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Confirmation mot de passe
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={formData.confirmMotDePasse}
                  onChange={(e) =>
                    handleInputChange("confirmMotDePasse", e.target.value)
                  }
                  className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Confirmez le nouveau mot de passe"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {formData.confirmMotDePasse &&
                formData.motDePasse !== formData.confirmMotDePasse && (
                  <p className="mt-1 text-xs text-red-600">
                    Les mots de passe ne correspondent pas
                  </p>
                )}
            </div>
          </div>

          {/* Statut du compte */}
          <div className="flex items-center space-x-3 p-4 bg-gray-50 rounded-lg">
            <input
              type="checkbox"
              id="estActif"
              checked={formData.estActif}
              onChange={(e) => handleInputChange("estActif", e.target.checked)}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <label
              htmlFor="estActif"
              className="text-sm font-medium text-gray-700"
            >
              Compte actif (l'utilisateur peut se connecter)
            </label>
          </div>
        </form>
      </div>
    </div>
  );
}

function formatRole(role: RoleUtilisateur): string {
  const roleMap: Record<RoleUtilisateur, string> = {
    [RoleUtilisateur.SUPER_ADMIN]: "Super Admin",
    [RoleUtilisateur.DIRECTEUR_CABINET]: "Directeur de Cabinet",
    [RoleUtilisateur.MINISTRE_FINANCES]: "Ministre des Finances",
    [RoleUtilisateur.CONSEILLER]: "Conseiller",
    [RoleUtilisateur.CHARGE_ETUDES]: "Chargé d'Études",
    [RoleUtilisateur.AGENT_RECEPTION]: "Agent de Réception",
  };
  return roleMap[role];
}
