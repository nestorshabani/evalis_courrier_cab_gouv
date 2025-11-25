// src/app/dashboard/personnel/nouveau/page.tsx - VERSION FINALE
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  UserPlus,
  Mail,
  Phone,
  Building,
  Shield,
  Lock,
  Eye,
  EyeOff,
} from "lucide-react";
import { toast } from "sonner";
import { RoleUtilisateur } from "@prisma/client";
import { useApi } from "@/hooks/useApi";
import { useAuth } from "@/hooks/useAuth";

interface CoordinationOption {
  id: string;
  nom: string;
}

export default function NouvelUtilisateurPage() {
  const router = useRouter();
  const { apiCall } = useApi();
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [coordinations, setCoordinations] = useState<CoordinationOption[]>([]);
  const [isLoadingCoordinations, setIsLoadingCoordinations] = useState(true);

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

// ✅ Vérification manuelle des permissions - SOLUTION CORRIGÉE
useEffect(() => {
  console.log("🔍 NouvelUtilisateurPage - État auth:", {
    authLoading,
    isAuthenticated,
    user: user?.role
  });

  if (authLoading) {
    console.log("🔄 NouvelUtilisateurPage - Auth en cours...");
    return;
  }
  
  // Le middleware gère déjà l'authentification générale
  // On vérifie seulement le rôle spécifique
  if (user && user.role !== "SUPER_ADMIN") {
    console.log("🔒 NouvelUtilisateurPage - Accès refusé - Rôle requis: SUPER_ADMIN, actuel:", user.role);
    router.replace("/dashboard");
  }
}, [authLoading, user, router, isAuthenticated]); // ✅ Ajout de isAuthenticated

  // ✅ Charger les coordinations seulement si SUPER_ADMIN authentifié
  useEffect(() => {
    console.log("🔍 NouvelUtilisateurPage - Chargement coordinations:", {
      authLoading,
      isAuthenticated,
      userRole: user?.role,
    });

    // ⛔ ARRÊTER si encore en chargement d'authentification
    if (authLoading) {
      return;
    }

    // ⛔ ARRÊTER si non authentifié ou pas SUPER_ADMIN
    if (!isAuthenticated || user?.role !== "SUPER_ADMIN") {
      console.log(
        "⛔ NouvelUtilisateurPage - Conditions non remplies pour charger coordinations"
      );
      return;
    }

    // ✅ SEULEMENT ICI : L'utilisateur est SUPER_ADMIN authentifié
    const loadCoordinations = async () => {
      try {
        setIsLoadingCoordinations(true);
        console.log(
          "🔄 NouvelUtilisateurPage - Chargement des coordinations pour création utilisateur"
        );

        const response = await apiCall("/api/coordinations");

        if (response.success && Array.isArray(response.data)) {
          // Transformer les données de l'API en format attendu par le select
          interface ApiCoordination {
            id: string;
            nom: string;
            description: string;
            responsableId?: string;
            responsable?: {
              id: string;
              nom: string;
              prenom?: string;
              email: string;
              role: string;
            };
            nombreMembres: number;
            dossiersActifs: number;
            performance: number;
            dateCreation: string;
            estActive: boolean;
            couleur?: string;
            ordreAffichage?: number;
          }

          const coordinationsOptions: CoordinationOption[] = response.data.map(
            (coord: ApiCoordination) => ({
              id: coord.id,
              nom: coord.nom,
            })
          );
          setCoordinations(coordinationsOptions);
          console.log(
            "✅ NouvelUtilisateurPage - Coordinations chargées:",
            coordinationsOptions.length
          );
        } else {
          throw new Error(response.error || "Format de données invalide");
        }
      } catch (error) {
        console.error(
          "❌ NouvelUtilisateurPage - Erreur chargement coordinations:",
          error
        );
        toast.error("Erreur lors du chargement des coordinations");
        // Fallback sur données mockées en cas d'erreur API
        const mockCoordinations: CoordinationOption[] = [
          { id: "coord_1", nom: "Cabinet du Gouverneur" },
          { id: "coord_2", nom: "Direction du Cabinet" },
          { id: "coord_3", nom: "Coordination Développement Économique" },
          { id: "coord_4", nom: "Coordination Politique & Administrative" },
          { id: "coord_5", nom: "Coordination de Mobilisation" },
          { id: "coord_6", nom: "Réception Générale" },
        ];
        setCoordinations(mockCoordinations);
        console.log(
          "🔄 NouvelUtilisateurPage - Utilisation coordinations mockées"
        );
      } finally {
        setIsLoadingCoordinations(false);
      }
    };

    loadCoordinations();
  }, [apiCall, authLoading, isAuthenticated, user]);

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const validateForm = (): boolean => {
    if (
      !formData.nom ||
      !formData.email ||
      !formData.role ||
      !formData.motDePasse
    ) {
      toast.error("Veuillez remplir tous les champs obligatoires");
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      toast.error("Veuillez entrer une adresse email valide");
      return false;
    }

    if (formData.motDePasse.length < 8) {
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
      console.log("🔄 NouvelUtilisateurPage - Création utilisateur...");
      const response = await apiCall("/api/admin/utilisateurs", {
        method: "POST",
        body: JSON.stringify({
          nom: formData.nom,
          prenom: formData.prenom,
          email: formData.email,
          telephone: formData.telephone,
          role: formData.role,
          coordinationId: formData.coordinationId || null,
          motDePasse: formData.motDePasse,
          estActif: formData.estActif,
        }),
      });

      if (!response.success) {
        throw new Error(response.error || "Erreur lors de la création");
      }

      toast.success("Utilisateur créé avec succès !");
      console.log("✅ NouvelUtilisateurPage - Utilisateur créé avec succès");

      // Redirection vers la liste après succès
      setTimeout(() => {
        router.push("/dashboard/personnel");
      }, 1000);
    } catch (error) {
      console.error(
        "❌ NouvelUtilisateurPage - Erreur création utilisateur:",
        error
      );
      toast.error(
        error instanceof Error
          ? error.message
          : "Erreur lors de la création de l'utilisateur"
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

  // ✅ GESTION COHÉRENTE DES ÉTATS DE CHARGEMENT
  if (authLoading) {
    console.log("🔄 NouvelUtilisateurPage - Affichage loading auth");
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Vérification des permissions...</p>
        </div>
      </div>
    );
  }

  // ✅ SI non authentifié ou pas SUPER_ADMIN
  if (!isAuthenticated || user?.role !== "SUPER_ADMIN") {
    console.log("❌ NouvelUtilisateurPage - Affichage accès refusé");
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="bg-red-100 border border-red-400 text-red-700 px-6 py-4 rounded-lg mb-4">
            <strong>❌ Accès refusé</strong>
            <p className="mt-1">Rôle: {user?.role || "Non connecté"}</p>
            <p className="mt-1 text-sm">
              Seuls les SUPER_ADMIN peuvent accéder à cette page
            </p>
          </div>
          <button
            onClick={() => router.push("/dashboard")}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Retour au tableau de bord
          </button>
        </div>
      </div>
    );
  }

  console.log(
    "✅ NouvelUtilisateurPage - Affichage formulaire pour SUPER_ADMIN"
  );

  return (
    <div className="space-y-6 p-6">
      {/* En-tête de page */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={handleCancel}
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Retour</span>
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Nouvel Utilisateur
            </h1>
            <p className="text-gray-600 mt-1">
              Ajouter un nouveau membre au personnel du cabinet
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
              {isSubmitting ? "Création..." : "Créer l'utilisateur"}
            </span>
          </button>
        </div>
      </div>

      {/* Formulaire */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="border-b border-gray-200 bg-gray-50 px-6 py-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <UserPlus className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                Informations Personnelles
              </h2>
              <p className="text-sm text-gray-600">
                Renseignez les informations de base du nouvel utilisateur
              </p>
            </div>
          </div>
        </div>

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
                  disabled={isLoadingCoordinations}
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
                Mot de passe <span className="text-red-500">*</span>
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
                  placeholder="Minimum 8 caractères"
                  required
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
                          : passwordStrength.color === "red"
                          ? "bg-red-500"
                          : "bg-gray-300"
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
                Confirmation mot de passe{" "}
                <span className="text-red-500">*</span>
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
                  placeholder="Confirmez le mot de passe"
                  required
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
              Compte actif (l'utilisateur pourra se connecter immédiatement)
            </label>
          </div>

          {/* Informations importantes */}
          <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex items-start space-x-3">
              <div className="p-1 bg-blue-100 rounded">
                <UserPlus className="w-4 h-4 text-blue-600" />
              </div>
              <div>
                <h3 className="text-sm font-medium text-blue-900">
                  Informations importantes
                </h3>
                <ul className="mt-1 text-xs text-blue-700 space-y-1">
                  <li>• Un email de bienvenue sera envoyé à l'utilisateur</li>
                  <li>
                    • L'utilisateur pourra changer son mot de passe depuis son
                    profil
                  </li>
                  <li>• Les mots de passe sont chiffrés et sécurisés</li>
                  <li>• Vérifiez les permissions du rôle attribué</li>
                </ul>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

// Fonction helper pour formater les rôles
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
