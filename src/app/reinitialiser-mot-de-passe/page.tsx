"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Eye,
  EyeOff,
  Lock,
  Shield,
  CheckCircle,
  Building2,
} from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { Suspense } from "react";

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [formData, setFormData] = useState({
    motDePasse: "",
    confirmation: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isTokenValid, setIsTokenValid] = useState<boolean | null>(null);
  const [passwordStrength, setPasswordStrength] = useState(0);

  useEffect(() => {
    if (token) {
      checkTokenValidity();
    } else {
      setIsTokenValid(false);
      toast.error("Lien invalide", {
        description: "Le lien de réinitialisation est incomplet",
      });
    }
  }, [token]);

  useEffect(() => {
    const strength = calculatePasswordStrength(formData.motDePasse);
    setPasswordStrength(strength);
  }, [formData.motDePasse]);

  const checkTokenValidity = async () => {
    try {
      setIsTokenValid(true);
    } catch (error) {
      console.error("Erreur vérification token:", error);
      setIsTokenValid(false);
      toast.error("Erreur de vérification", {
        description: "Impossible de vérifier le lien de sécurité",
      });
    }
  };

  const calculatePasswordStrength = (password: string): number => {
    let strength = 0;
    if (password.length >= 8) strength += 1;
    if (/[a-z]/.test(password)) strength += 1;
    if (/[A-Z]/.test(password)) strength += 1;
    if (/[0-9]/.test(password)) strength += 1;
    if (/[^A-Za-z0-9]/.test(password)) strength += 1;
    return strength;
  };

  const getPasswordStrengthColor = (strength: number): string => {
    if (strength <= 2) return "bg-red-500";
    if (strength <= 3) return "bg-orange-500";
    if (strength <= 4) return "bg-yellow-500";
    return "bg-green-500";
  };

  const getPasswordStrengthText = (strength: number): string => {
    if (strength <= 2) return "Faible";
    if (strength <= 3) return "Moyen";
    if (strength <= 4) return "Bon";
    return "Très fort";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.motDePasse || !formData.confirmation) {
      toast.error("Champs manquants", {
        description: "Veuillez remplir tous les champs",
      });
      return;
    }

    if (formData.motDePasse !== formData.confirmation) {
      toast.error("Mots de passe différents", {
        description: "Les mots de passe ne correspondent pas",
      });
      return;
    }

    if (formData.motDePasse.length < 8) {
      toast.error("Mot de passe trop court", {
        description: "Le mot de passe doit contenir au moins 8 caractères",
      });
      return;
    }

    if (passwordStrength < 3) {
      toast.error("Mot de passe faible", {
        description: "Veuillez renforcer votre mot de passe",
      });
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token: token || "DEMO_TOKEN_VALIDE",
          nouveauMotDePasse: formData.motDePasse,
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success("Réinitialisation réussie", {
          description: "Votre mot de passe a été modifié avec succès",
          duration: 5000,
        });

        setTimeout(() => router.push("/login"), 3000);
      } else {
        toast.error("Erreur de réinitialisation", {
          description:
            data.error || "Une erreur est survenue lors de la réinitialisation",
          duration: 5000,
        });
      }
    } catch (error) {
      console.error("Erreur réseau:", error);
      toast.error("Erreur de connexion", {
        description: "Veuillez vérifier votre connexion et réessayer",
        duration: 4000,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  if (isTokenValid === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <div className="space-y-2">
            <Building2 className="w-8 h-8 text-blue-600 mx-auto" />
            <p className="text-gray-600 font-medium">
              Vérification du lien de sécurité...
            </p>
            <p className="text-sm text-gray-500">Cabinet du Gouverneur</p>
          </div>
        </div>
      </div>
    );
  }

  if (!isTokenValid) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
        <div className="max-w-md w-full text-center space-y-8 p-8">
          <div className="space-y-4">
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto shadow-lg">
              <Shield className="w-10 h-10 text-red-600" />
            </div>
            <div className="space-y-2">
              <Building2 className="w-8 h-8 text-red-600 mx-auto" />
              <h2 className="text-2xl font-bold text-gray-900">
                Lien de sécurité invalide
              </h2>
              <p className="text-gray-600 leading-relaxed">
                Ce lien de réinitialisation est invalide, expiré ou a déjà été
                utilisé. Veuillez demander un nouveau lien de réinitialisation.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <Link
              href="/mot-de-passe-oublie"
              className="inline-flex items-center justify-center w-full px-6 py-3 border border-transparent rounded-xl shadow-lg text-white bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 transition-all duration-300 font-semibold transform hover:scale-[1.02]"
            >
              Demander un nouveau lien
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center justify-center w-full px-6 py-3 border border-gray-300 rounded-xl shadow-sm text-gray-700 bg-white hover:bg-gray-50 transition-colors font-medium"
            >
              Retour à la connexion
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <div className="flex items-center justify-center space-x-3 mb-6">
            <div className="p-3 bg-green-600 rounded-xl shadow-lg">
              <CheckCircle className="w-8 h-8 text-white" />
            </div>
            <Building2 className="w-8 h-8 text-blue-600" />
          </div>

          <h2 className="text-3xl font-bold text-gray-900 mb-3">
            Nouveau mot de passe
          </h2>
          <p className="text-gray-600 text-lg leading-relaxed">
            Créez un nouveau mot de passe sécurisé pour votre compte
          </p>
        </div>

        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-200/50 p-8">
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div className="space-y-5">
              <div className="space-y-2">
                <label
                  htmlFor="motDePasse"
                  className="block text-sm font-semibold text-gray-700"
                >
                  Nouveau mot de passe
                </label>
                <div className="relative group">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-blue-500 transition-colors" />
                  <input
                    id="motDePasse"
                    name="motDePasse"
                    type={showPassword ? "text" : "password"}
                    required
                    value={formData.motDePasse}
                    onChange={handleChange}
                    className="block w-full pl-11 pr-12 py-3.5 border border-gray-300 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 placeholder-gray-400 bg-white/50 backdrop-blur-sm"
                    placeholder="Votre nouveau mot de passe sécurisé"
                    disabled={isLoading}
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-lg hover:bg-gray-100"
                  >
                    {showPassword ? (
                      <EyeOff className="w-5 h-5" />
                    ) : (
                      <Eye className="w-5 h-5" />
                    )}
                  </button>
                </div>

                {formData.motDePasse && (
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-gray-600">
                        Force du mot de passe:
                      </span>
                      <span
                        className={`font-medium ${
                          passwordStrength <= 2
                            ? "text-red-600"
                            : passwordStrength <= 3
                            ? "text-orange-600"
                            : passwordStrength <= 4
                            ? "text-yellow-600"
                            : "text-green-600"
                        }`}
                      >
                        {getPasswordStrengthText(passwordStrength)}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all duration-300 ${getPasswordStrengthColor(
                          passwordStrength
                        )}`}
                        style={{ width: `${(passwordStrength / 5) * 100}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="confirmation"
                  className="block text-sm font-semibold text-gray-700"
                >
                  Confirmation du mot de passe
                </label>
                <div className="relative group">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-blue-500 transition-colors" />
                  <input
                    id="confirmation"
                    name="confirmation"
                    type={showConfirmation ? "text" : "password"}
                    required
                    value={formData.confirmation}
                    onChange={handleChange}
                    className="block w-full pl-11 pr-12 py-3.5 border border-gray-300 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 placeholder-gray-400 bg-white/50 backdrop-blur-sm"
                    placeholder="Retapez votre mot de passe"
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmation(!showConfirmation)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-lg hover:bg-gray-100"
                  >
                    {showConfirmation ? (
                      <EyeOff className="w-5 h-5" />
                    ) : (
                      <Eye className="w-5 h-5" />
                    )}
                  </button>
                </div>

                {formData.confirmation && (
                  <div
                    className={`text-xs font-medium ${
                      formData.motDePasse === formData.confirmation
                        ? "text-green-600"
                        : "text-red-600"
                    }`}
                  >
                    {formData.motDePasse === formData.confirmation
                      ? "✓ Les mots de passe correspondent"
                      : "✗ Les mots de passe ne correspondent pas"}
                  </div>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={
                isLoading ||
                formData.motDePasse !== formData.confirmation ||
                passwordStrength < 3
              }
              className="group relative w-full flex justify-center items-center py-3.5 px-6 border border-transparent rounded-xl shadow-lg text-white bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 font-semibold transform hover:scale-[1.02] active:scale-[0.98]"
            >
              {isLoading ? (
                <div className="flex items-center space-x-3">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Réinitialisation en cours...</span>
                </div>
              ) : (
                <>
                  <CheckCircle className="w-5 h-5 mr-3 group-hover:scale-110 transition-transform" />
                  Confirmer la réinitialisation
                </>
              )}
            </button>
          </form>
        </div>

        <div className="bg-blue-50/80 backdrop-blur-sm rounded-xl border border-blue-200 p-6">
          <div className="flex items-start space-x-4">
            <Shield className="w-6 h-6 text-blue-600 mt-0.5 flex-shrink-0" />
            <div className="space-y-3">
              <h3 className="font-semibold text-blue-900 text-sm">
                Exigences de sécurité
              </h3>
              <ul className="text-sm text-blue-800 space-y-2">
                <li className="flex items-center space-x-2">
                  <div
                    className={`w-2 h-2 rounded-full ${
                      formData.motDePasse.length >= 8
                        ? "bg-green-500"
                        : "bg-gray-300"
                    }`}
                  />
                  <span>Minimum 8 caractères</span>
                </li>
                <li className="flex items-center space-x-2">
                  <div
                    className={`w-2 h-2 rounded-full ${
                      /[a-z]/.test(formData.motDePasse)
                        ? "bg-green-500"
                        : "bg-gray-300"
                    }`}
                  />
                  <span>Une lettre minuscule</span>
                </li>
                <li className="flex items-center space-x-2">
                  <div
                    className={`w-2 h-2 rounded-full ${
                      /[A-Z]/.test(formData.motDePasse)
                        ? "bg-green-500"
                        : "bg-gray-300"
                    }`}
                  />
                  <span>Une lettre majuscule</span>
                </li>
                <li className="flex items-center space-x-2">
                  <div
                    className={`w-2 h-2 rounded-full ${
                      /[0-9]/.test(formData.motDePasse)
                        ? "bg-green-500"
                        : "bg-gray-300"
                    }`}
                  />
                  <span>Un chiffre</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="text-center pt-6 border-t border-gray-200/50">
          <p className="text-xs text-gray-500">
            © {new Date().getFullYear()} Cabinet du Gouverneur - Maniema
            <br />
            <span className="opacity-70">
              Système sécurisé de gestion administrative
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
          <div className="text-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-gray-600">Chargement...</p>
          </div>
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
