//src/app/dashboard/ministre-finances/mon-profil/editer/page.tsx

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  Mail,
  Phone,
  Building,
  Shield,
  Eye,
  EyeOff,
  Lock,
  Loader2,
  DollarSign,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";

interface Coordination {
  id: string;
  nom: string;
  description: string | null;
}

export default function MinistreEditerProfilPage() {
  const router = useRouter();
  const { user, refreshUser } = useAuth();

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
    coordinationId: "",
    motDePasse: "",
    confirmMotDePasse: "",
  });

  // Charger les coordinations (uniquement celle du ministre)
  useEffect(() => {
    const chargerCoordinations = async () => {
      try {
        const token = localStorage.getItem("auth-token");
        const response = await fetch("/api/coordinations", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const result = await response.json();
          if (result.success) {
            setCoordinations(result.data || []);
          }
        }
      } catch (error) {
        console.error("Erreur chargement coordinations:", error);
      }
    };

    chargerCoordinations();
  }, []);

  // Charger les données de l'utilisateur ministre
  useEffect(() => {
    const chargerUtilisateur = async () => {
      try {
        setIsLoading(true);

        if (!user) {
          // Si l'utilisateur n'est pas encore chargé, attendre un peu
          const timer = setTimeout(() => {
            chargerUtilisateur();
          }, 500);
          return () => clearTimeout(timer);
        }

        // Utiliser les données du hook useAuth
        setFormData({
          nom: user.nom,
          prenom: user.prenom || "",
          email: user.email,
          telephone: user.telephone || "",
          coordinationId: user.coordinationId || "",
          motDePasse: "",
          confirmMotDePasse: "",
        });
      } catch (error) {
        console.error("Erreur chargement utilisateur:", error);
        toast.error("Erreur lors du chargement de votre profil");
        router.push("/dashboard/ministre-finances");
      } finally {
        setIsLoading(false);
      }
    };

    chargerUtilisateur();
  }, [user, router]);

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const validateForm = (): boolean => {
    if (!formData.nom || !formData.email) {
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
      const token = localStorage.getItem("auth-token");

      // Préparer les données de mise à jour
      const updateData: {
        nom: string;
        prenom: string;
        email: string;
        telephone: string;
        coordinationId: string;
        motDePasse?: string;
      } = {
        nom: formData.nom,
        prenom: formData.prenom,
        email: formData.email,
        telephone: formData.telephone,
        coordinationId: formData.coordinationId,
      };

      // Ajouter le mot de passe seulement s'il est modifié
      if (formData.motDePasse) {
        updateData.motDePasse = formData.motDePasse;
      }

      const response = await fetch(`/api/auth/me`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updateData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Erreur lors de la modification");
      }

      const result = await response.json();

      if (result.success) {
        toast.success("Profil modifié avec succès !");

        // Rafraîchir les données utilisateur
        await refreshUser();

        // Redirection vers la page de profil
        setTimeout(() => {
          router.push("/dashboard/ministre-finances/mon-profil");
        }, 1000);
      } else {
        throw new Error(result.error || "Erreur lors de la modification");
      }
    } catch (error) {
      console.error("Erreur modification:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Erreur lors de la modification de votre profil"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    router.push("/dashboard/ministre-finances/mon-profil");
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
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-green-600 mx-auto mb-4" />
          <p className="text-gray-600 text-lg font-medium">
            Chargement de votre profil...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête de page SPÉCIFIQUE ministre */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={handleCancel}
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors p-2 rounded-lg hover:bg-gray-100"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="font-medium">Retour</span>
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Modifier Mon Profil
            </h1>
            <p className="text-gray-600 mt-1">
              Mettez à jour vos informations personnelles en tant que Ministre
              des Finances
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleCancel}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all duration-200 font-medium"
          >
            Annuler
          </button>

          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-xl hover:bg-green-700 disabled:bg-green-400 disabled:cursor-not-allowed transition-all duration-200 shadow-sm hover:shadow-md font-medium"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>{isSubmitting ? "Mise à jour..." : "Mettre à jour"}</span>
          </button>
        </div>
      </div>

      {/* Formulaire ADAPTÉ ministre */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {/* En-tête du formulaire AVEC IDENTITÉ MINISTRE */}
        <div className="border-b border-gray-200 bg-gradient-to-r from-green-50 to-emerald-50 px-6 py-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <DollarSign className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                Profil Ministre des Finances
              </h2>
              <p className="text-sm text-gray-600">
                Informations personnelles et coordonnées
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
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                placeholder="Votre nom de famille"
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
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                placeholder="Votre prénom"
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
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  placeholder="ministre.finances@gouv-maniema.cd"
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
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  placeholder="+243 XX XXX XXXX"
                />
              </div>
            </div>

            {/* Rôle (READONLY - Ministre des Finances) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Rôle
              </label>
              <div className="relative">
                <Shield className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <input
                  type="text"
                  value="Ministre des Finances"
                  readOnly
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 cursor-not-allowed"
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Votre rôle ne peut pas être modifié
              </p>
            </div>

            {/* Coordination (READONLY - Coordination Finances) */}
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
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent appearance-none"
                  disabled={coordinations.length <= 1} // Désactivé si seule la coordination finances existe
                >
                  {coordinations.map((coord) => (
                    <option key={coord.id} value={coord.id}>
                      {coord.nom}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {coordinations.length <= 1
                  ? "Vous êtes responsable de la Coordination des Finances"
                  : "Sélectionnez votre coordination"}
              </p>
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
                  className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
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
                  className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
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

          {/* Note de sécurité */}
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-start space-x-3">
              <Shield className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
              <div>
                <h4 className="text-sm font-medium text-blue-900 mb-1">
                  Sécurité du compte
                </h4>
                <p className="text-xs text-blue-700">
                  En tant que Ministre des Finances, votre compte bénéficie de
                  mesures de sécurité renforcées. Toute modification de votre
                  profil est enregistrée dans le journal d'audit.
                </p>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
