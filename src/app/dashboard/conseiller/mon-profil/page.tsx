//src/app/dashboard/conseiller/mon-profil/page.tsx

"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  Mail,
  Phone,
  Building,
  Calendar,
  Save,
  Edit,
  X,
  Loader,
  Shield,
} from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/hooks/useApi";
import { useAuth } from "@/hooks/useAuth";

interface UserProfile {
  id: string;
  email: string;
  nom: string;
  prenom?: string;
  telephone?: string;
  role: string;
  coordination?: {
    id: string;
    nom: string;
    description?: string;
  };
  dateCreation: string;
  derniereConnexion?: string;
}

interface UpdateProfileResponse {
  success: boolean;
  data?: {
    user: UserProfile;
  };
  error?: string;
}

export default function MonProfilPage() {
  const router = useRouter();
  const { apiCall } = useApi();
  const { user: authUser, refreshUser } = useAuth();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    prenom: "",
    telephone: "",
  });

  const loadProfile = useCallback(async () => {
    try {
      setIsLoading(true);

      if (authUser) {
        const response = (await apiCall(
          `/api/admin/utilisateurs/${authUser.id}/profil`
        )) as { success: boolean; data: { user: UserProfile } };

        if (response.success && response.data.user) {
          setProfile(response.data.user);
          setFormData({
            prenom: response.data.user.prenom || "",
            telephone: response.data.user.telephone || "",
          });
        }
      }
    } catch (error) {
      console.error("Erreur chargement profil:", error);
      toast.error("Erreur lors du chargement du profil");
    } finally {
      setIsLoading(false);
    }
  }, [authUser, apiCall]);

  useEffect(() => {
    if (authUser) {
      loadProfile();
    }
  }, [authUser, loadProfile]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!profile) return;

    try {
      setIsSubmitting(true);

      const response = (await apiCall(
        `/api/admin/utilisateurs/${profile.id}/profil`,
        {
          method: "PUT",
          body: JSON.stringify(formData),
        }
      )) as UpdateProfileResponse;

      if (response.success && response.data) {
        setProfile(response.data.user);
        setIsEditing(false);
        await refreshUser();
        toast.success("Profil mis à jour avec succès");
      } else {
        throw new Error(response.error || "Erreur lors de la mise à jour");
      }
    } catch (error) {
      console.error("Erreur mise à jour profil:", error);
      toast.error("Erreur lors de la mise à jour du profil");
    } finally {
      setIsSubmitting(false);
    }
  };

  const cancelEdit = () => {
    if (profile) {
      setFormData({
        prenom: profile.prenom || "",
        telephone: profile.telephone || "",
      });
    }
    setIsEditing(false);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatRole = (role: string) => {
    const roleMap: Record<string, string> = {
      CONSEILLER: "Conseiller",
      CHARGE_ETUDES: "Chargé d'Études",
      DIRECTEUR_CABINET: "Directeur de Cabinet",
      AGENT_RECEPTION: "Agent de Réception",
      SUPER_ADMIN: "Super Administrateur",
      MINISTRE_FINANCES: "Ministre des Finances",
    };
    return roleMap[role] || role;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <Loader className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Chargement du profil...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="text-center py-12">
        <User className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Profil non trouvé
        </h3>
        <p className="text-gray-600">
          Impossible de charger les informations du profil.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mon Profil</h1>
          <p className="text-gray-600 mt-1">
            Gérez vos informations personnelles et paramètres
          </p>
        </div>

        {!isEditing ? (
          <button
            onClick={() => setIsEditing(true)}
            className="flex items-center space-x-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
          >
            <Edit className="w-4 h-4" />
            <span>Modifier le profil</span>
          </button>
        ) : (
          <div className="flex space-x-3">
            <button
              onClick={cancelEdit}
              className="flex items-center space-x-2 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors"
            >
              <X className="w-4 h-4" />
              <span>Annuler</span>
            </button>

            <button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="flex items-center space-x-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors"
            >
              {isSubmitting ? (
                <Loader className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>{isSubmitting ? "Enregistrement..." : "Enregistrer"}</span>
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Colonne gauche - Informations personnelles */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">
              Informations personnelles
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Informations non modifiables */}
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">
                  Nom
                </label>
                <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <p className="text-gray-900">{profile.nom}</p>
                </div>
                <p className="text-xs text-gray-500">Non modifiable</p>
              </div>

              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">
                  Email
                </label>
                <div className="p-3 bg-gray-50 rounded-lg border border-gray-200 flex items-center space-x-2">
                  <Mail className="w-4 h-4 text-gray-400" />
                  <p className="text-gray-900">{profile.email}</p>
                </div>
                <p className="text-xs text-gray-500">Non modifiable</p>
              </div>

              {/* Informations modifiables */}
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">
                  Prénom
                </label>
                {isEditing ? (
                  <input
                    type="text"
                    name="prenom"
                    value={formData.prenom}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Votre prénom"
                  />
                ) : (
                  <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                    <p className="text-gray-900">
                      {profile.prenom || "Non renseigné"}
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">
                  Téléphone
                </label>
                {isEditing ? (
                  <input
                    type="tel"
                    name="telephone"
                    value={formData.telephone}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Votre numéro de téléphone"
                  />
                ) : (
                  <div className="p-3 bg-gray-50 rounded-lg border border-gray-200 flex items-center space-x-2">
                    <Phone className="w-4 h-4 text-gray-400" />
                    <p className="text-gray-900">
                      {profile.telephone || "Non renseigné"}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Colonne droite - Informations système */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Informations système
            </h3>

            <div className="space-y-4">
              <div className="flex items-center space-x-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                <Shield className="w-5 h-5 text-blue-600" />
                <div>
                  <p className="text-sm font-medium text-blue-900">Rôle</p>
                  <p className="text-sm text-blue-700">
                    {formatRole(profile.role)}
                  </p>
                </div>
              </div>

              {profile.coordination && (
                <div className="flex items-center space-x-3 p-3 bg-green-50 rounded-lg border border-green-200">
                  <Building className="w-5 h-5 text-green-600" />
                  <div>
                    <p className="text-sm font-medium text-green-900">
                      Coordination
                    </p>
                    <p className="text-sm text-green-700">
                      {profile.coordination.nom}
                    </p>
                    {profile.coordination.description && (
                      <p className="text-xs text-green-600 mt-1">
                        {profile.coordination.description}
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div className="flex items-center space-x-3 p-3 bg-purple-50 rounded-lg border border-purple-200">
                <Calendar className="w-5 h-5 text-purple-600" />
                <div>
                  <p className="text-sm font-medium text-purple-900">
                    Membre depuis
                  </p>
                  <p className="text-sm text-purple-700">
                    {formatDate(profile.dateCreation)}
                  </p>
                </div>
              </div>

              {profile.derniereConnexion && (
                <div className="flex items-center space-x-3 p-3 bg-orange-50 rounded-lg border border-orange-200">
                  <Calendar className="w-5 h-5 text-orange-600" />
                  <div>
                    <p className="text-sm font-medium text-orange-900">
                      Dernière connexion
                    </p>
                    <p className="text-sm text-orange-700">
                      {formatDate(profile.derniereConnexion)}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Actions rapides */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Actions
            </h3>

            <div className="space-y-3">
              <button
                onClick={() => router.push("/dashboard/conseiller/parametres")}
                className="w-full text-left p-3 text-sm text-gray-700 rounded-lg hover:bg-gray-50 transition-colors border border-gray-200"
              >
                <div className="flex items-center space-x-2">
                  <Settings className="w-4 h-4 text-gray-400" />
                  <span>Paramètres du compte</span>
                </div>
              </button>

              <button
                onClick={() =>
                  router.push("/dashboard/conseiller/notifications")
                }
                className="w-full text-left p-3 text-sm text-gray-700 rounded-lg hover:bg-gray-50 transition-colors border border-gray-200"
              >
                <div className="flex items-center space-x-2">
                  <Bell className="w-4 h-4 text-gray-400" />
                  <span>Préférences de notifications</span>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>

      {isEditing && (
        <div className="bg-blue-50 rounded-2xl border border-blue-200 p-6">
          <div className="flex items-start space-x-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Info className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-blue-900 mb-2">
                Modification du profil
              </h4>
              <p className="text-sm text-blue-700">
                Seuls le prénom et le numéro de téléphone peuvent être modifiés.
                Pour toute autre modification, veuillez contacter
                l'administrateur système.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Composant Info manquant
function Info({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  );
}

// Composant Bell manquant
function Bell({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M15 17h5l-5 5v-5zM10.24 8.56a5.97 5.97 0 01-4.66-7.11 1 1 0 00-1.14-1.14 7.97 7.97 0 00-5.18 11.89 7.97 7.97 0 0011.89 5.18 1 1 0 00-1.14-1.14 5.97 5.97 0 01-4.66-7.11z"
      />
    </svg>
  );
}

// Composant Settings manquant
function Settings({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
      />
    </svg>
  );
}
