// src/app/dashboard/charge-etudes/mon-profil/editer/page.tsx

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  User,
  Mail,
  Phone,
  Save,
  Shield,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/hooks/useApi";
import { useAuth } from "@/hooks/useAuth";

interface ProfilData {
  nom: string;
  prenom?: string;
  email: string;
  telephone?: string;
  motDePasseActuel?: string;
  nouveauMotDePasse?: string;
  confirmerMotDePasse?: string;
}

interface DonneesSauvegarde {
  nom: string;
  prenom?: string;
  email: string;
  telephone?: string;
  motDePasseActuel?: string;
  nouveauMotDePasse?: string;
}

export default function EditerProfilPage() {
  const router = useRouter();
  const { apiCall } = useApi();
  const { refreshUser } = useAuth();

  const [profil, setProfil] = useState<ProfilData>({
    nom: "",
    prenom: "",
    email: "",
    telephone: "",
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const chargerProfil = async () => {
    try {
      setIsLoading(true);
      const response = await apiCall("/api/utilisateurs/mon-profil");

      if (response.success && response.data) {
        setProfil(response.data as ProfilData);
      } else {
        throw new Error(response.error || "Erreur lors du chargement");
      }
    } catch (error) {
      console.error("Erreur chargement profil:", error);
      toast.error("Erreur lors du chargement du profil");
    } finally {
      setIsLoading(false);
    }
  };

  const validerFormulaire = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!profil.nom.trim()) {
      newErrors.nom = "Le nom est obligatoire";
    }

    if (!profil.email.trim()) {
      newErrors.email = "L'email est obligatoire";
    } else if (!/\S+@\S+\.\S+/.test(profil.email)) {
      newErrors.email = "Format d'email invalide";
    }

    if (
      profil.telephone &&
      !/^[+]?[0-9\s\-\(\)]{10,}$/.test(profil.telephone)
    ) {
      newErrors.telephone = "Format de téléphone invalide";
    }

    if (
      profil.motDePasseActuel ||
      profil.nouveauMotDePasse ||
      profil.confirmerMotDePasse
    ) {
      if (!profil.motDePasseActuel) {
        newErrors.motDePasseActuel = "Le mot de passe actuel est requis";
      }

      if (!profil.nouveauMotDePasse) {
        newErrors.nouveauMotDePasse = "Le nouveau mot de passe est requis";
      } else if (profil.nouveauMotDePasse.length < 8) {
        newErrors.nouveauMotDePasse = "Minimum 8 caractères requis";
      }

      if (profil.nouveauMotDePasse !== profil.confirmerMotDePasse) {
        newErrors.confirmerMotDePasse =
          "Les mots de passe ne correspondent pas";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const sauvegarderProfil = async () => {
    if (!validerFormulaire()) {
      toast.error("Veuillez corriger les erreurs dans le formulaire");
      return;
    }

    try {
      setIsSaving(true);

      const donneesSauvegarde: DonneesSauvegarde = {
        nom: profil.nom,
        prenom: profil.prenom,
        email: profil.email,
        telephone: profil.telephone,
      };

      if (profil.motDePasseActuel) {
        donneesSauvegarde.motDePasseActuel = profil.motDePasseActuel;
        donneesSauvegarde.nouveauMotDePasse = profil.nouveauMotDePasse;
      }

      if (profil.motDePasseActuel) {
        donneesSauvegarde.motDePasseActuel = profil.motDePasseActuel;
        donneesSauvegarde.nouveauMotDePasse = profil.nouveauMotDePasse;
      }

      const response = await apiCall("/api/utilisateurs/mon-profil", {
        method: "PUT",
        body: JSON.stringify(donneesSauvegarde),
      });

      if (response.success) {
        toast.success("Profil mis à jour avec succès");
        await refreshUser();

        // Réinitialiser les champs mot de passe
        setProfil((prev) => ({
          ...prev,
          motDePasseActuel: "",
          nouveauMotDePasse: "",
          confirmerMotDePasse: "",
        }));
      } else {
        throw new Error(response.error || "Erreur lors de la sauvegarde");
      }
    } catch (error) {
      console.error("Erreur sauvegarde profil:", error);
      toast.error("Erreur lors de la sauvegarde du profil");
    } finally {
      setIsSaving(false);
    }
  };

  const handleChange = (champ: keyof ProfilData, valeur: string) => {
    setProfil((prev) => ({
      ...prev,
      [champ]: valeur,
    }));

    // Effacer l'erreur quand l'utilisateur corrige
    if (errors[champ]) {
      setErrors((prev) => ({
        ...prev,
        [champ]: "",
      }));
    }
  };

  useEffect(() => {
    chargerProfil();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50/50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600 text-lg font-medium">
            Chargement du profil...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50/50">
      <div className="space-y-6 p-6">
        {/* En-tête */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() =>
                  router.push("/dashboard/charge-etudes/mon-profil")
                }
                className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
                <span className="font-medium">Retour</span>
              </button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Modifier mon profil
                </h1>
                <p className="text-gray-600 mt-1">
                  Mettez à jour vos informations personnelles
                </p>
              </div>
            </div>

            <button
              onClick={sauvegarderProfil}
              disabled={isSaving}
              className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:bg-blue-400 transition-all duration-200"
            >
              {isSaving ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Save className="w-5 h-5" />
              )}
              <span className="font-semibold">
                {isSaving ? "Sauvegarde..." : "Sauvegarder"}
              </span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Informations personnelles */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <div className="flex items-center space-x-3 mb-6">
                <User className="w-6 h-6 text-blue-600" />
                <h2 className="text-lg font-semibold text-gray-900">
                  Informations personnelles
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nom *
                  </label>
                  <input
                    type="text"
                    value={profil.nom}
                    onChange={(e) => handleChange("nom", e.target.value)}
                    className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      errors.nom ? "border-red-300" : "border-gray-300"
                    }`}
                  />
                  {errors.nom && (
                    <p className="text-red-600 text-sm mt-1">{errors.nom}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Prénom
                  </label>
                  <input
                    type="text"
                    value={profil.prenom || ""}
                    onChange={(e) => handleChange("prenom", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email *
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <input
                      type="email"
                      value={profil.email}
                      onChange={(e) => handleChange("email", e.target.value)}
                      className={`w-full pl-10 pr-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        errors.email ? "border-red-300" : "border-gray-300"
                      }`}
                    />
                  </div>
                  {errors.email && (
                    <p className="text-red-600 text-sm mt-1">{errors.email}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Téléphone
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <input
                      type="tel"
                      value={profil.telephone || ""}
                      onChange={(e) =>
                        handleChange("telephone", e.target.value)
                      }
                      className={`w-full pl-10 pr-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        errors.telephone ? "border-red-300" : "border-gray-300"
                      }`}
                      placeholder="+243 XX XXX XX XX"
                    />
                  </div>
                  {errors.telephone && (
                    <p className="text-red-600 text-sm mt-1">
                      {errors.telephone}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Mot de passe */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <div className="flex items-center space-x-3 mb-6">
                <Shield className="w-6 h-6 text-green-600" />
                <h2 className="text-lg font-semibold text-gray-900">
                  Modifier le mot de passe
                </h2>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Mot de passe actuel
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={profil.motDePasseActuel || ""}
                      onChange={(e) =>
                        handleChange("motDePasseActuel", e.target.value)
                      }
                      className={`w-full px-3 py-2 pr-10 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        errors.motDePasseActuel
                          ? "border-red-300"
                          : "border-gray-300"
                      }`}
                      placeholder="••••••••"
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
                  {errors.motDePasseActuel && (
                    <p className="text-red-600 text-sm mt-1">
                      {errors.motDePasseActuel}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nouveau mot de passe
                    </label>
                    <input
                      type={showPassword ? "text" : "password"}
                      value={profil.nouveauMotDePasse || ""}
                      onChange={(e) =>
                        handleChange("nouveauMotDePasse", e.target.value)
                      }
                      className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        errors.nouveauMotDePasse
                          ? "border-red-300"
                          : "border-gray-300"
                      }`}
                      placeholder="••••••••"
                    />
                    {errors.nouveauMotDePasse && (
                      <p className="text-red-600 text-sm mt-1">
                        {errors.nouveauMotDePasse}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Confirmer le mot de passe
                    </label>
                    <input
                      type={showPassword ? "text" : "password"}
                      value={profil.confirmerMotDePasse || ""}
                      onChange={(e) =>
                        handleChange("confirmerMotDePasse", e.target.value)
                      }
                      className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        errors.confirmerMotDePasse
                          ? "border-red-300"
                          : "border-gray-300"
                      }`}
                      placeholder="••••••••"
                    />
                    {errors.confirmerMotDePasse && (
                      <p className="text-red-600 text-sm mt-1">
                        {errors.confirmerMotDePasse}
                      </p>
                    )}
                  </div>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-start space-x-3">
                    <CheckCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-blue-900">
                        Recommandations de sécurité
                      </p>
                      <ul className="text-sm text-blue-700 mt-2 space-y-1">
                        <li>• Minimum 8 caractères</li>
                        <li>• Combinez lettres et chiffres</li>
                        <li>• Évitez les mots de passe courants</li>
                        <li>• Changez régulièrement</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Informations complémentaires */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Rôle et permissions
              </h3>
              <div className="space-y-3">
                <div className="flex items-center space-x-3 p-3 bg-blue-50 rounded-lg">
                  <User className="w-5 h-5 text-blue-600" />
                  <div>
                    <p className="font-medium text-blue-900">Chargé d'Études</p>
                    <p className="text-sm text-blue-700">
                      Spécialiste technique
                    </p>
                  </div>
                </div>

                <div className="space-y-2 text-sm text-gray-600">
                  <p className="font-medium">Permissions :</p>
                  <ul className="space-y-1">
                    <li>• Gestion des dossiers assignés</li>
                    <li>• Création de documents d'études</li>
                    <li>• Analyse technique</li>
                    <li>• Consultation des rapports</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-6">
              <div className="flex items-start space-x-3">
                <Shield className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h3 className="text-sm font-semibold text-yellow-900">
                    Sécurité du compte
                  </h3>
                  <p className="text-sm text-yellow-700 mt-1">
                    Vos informations sont sécurisées et cryptées. Seules les
                    personnes autorisées peuvent accéder à vos données.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
