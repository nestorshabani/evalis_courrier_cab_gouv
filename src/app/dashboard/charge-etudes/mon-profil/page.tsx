// src/app/dashboard/charge-etudes/mon-profil/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  Mail,
  Phone,
  Building,
  Calendar,
  Edit,
  Shield,
  CheckCircle,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useApi } from "@/hooks/useApi";
import { toast } from "sonner";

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
  estActif: boolean;
}

export default function MonProfilPage() {
  const router = useRouter();
  const { user: currentUser } = useAuth();
  const { apiCall } = useApi();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadProfile = async () => {
      if (!currentUser) return;

      try {
        const response = (await apiCall(
          `/api/admin/utilisateurs/${currentUser.id}/profil`
        )) as {
          success: boolean;
          data: { user: UserProfile };
          error?: string;
        };

        if (response.success) {
          setProfile(response.data.user);
        } else {
          throw new Error(response.error);
        }
      } catch (_error) {
        toast.error("Erreur lors du chargement du profil");
      } finally {
        setIsLoading(false);
      }
    };

    loadProfile();
  }, [currentUser, apiCall]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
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
          Impossible de charger les informations du profil
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mon Profil</h1>
          <p className="text-gray-600 mt-1">
            Informations personnelles et professionnelles
          </p>
        </div>
        <button
          onClick={() =>
            router.push("/dashboard/charge-etudes/mon-profil/editer")
          }
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
        >
          <Edit className="w-4 h-4" />
          <span>Modifier</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Informations personnelles */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Informations Personnelles
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nom complet
                </label>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <User className="w-5 h-5 text-gray-400" />
                  <span className="text-gray-900">
                    {profile.prenom} {profile.nom}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email
                </label>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <Mail className="w-5 h-5 text-gray-400" />
                  <span className="text-gray-900">{profile.email}</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Téléphone
                </label>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <Phone className="w-5 h-5 text-gray-400" />
                  <span className="text-gray-900">
                    {profile.telephone || "Non renseigné"}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Rôle
                </label>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <Shield className="w-5 h-5 text-gray-400" />
                  <span className="text-gray-900">Chargé d'Études</span>
                </div>
              </div>
            </div>
          </div>

          {/* Informations professionnelles */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Informations Professionnelles
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Coordination
                </label>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <Building className="w-5 h-5 text-gray-400" />
                  <div>
                    <span className="text-gray-900 block">
                      {profile.coordination?.nom || "Non assigné"}
                    </span>
                    {profile.coordination?.description && (
                      <span className="text-sm text-gray-500">
                        {profile.coordination.description}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Date de création
                  </label>
                  <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                    <Calendar className="w-5 h-5 text-gray-400" />
                    <span className="text-gray-900">
                      {new Date(profile.dateCreation).toLocaleDateString(
                        "fr-FR"
                      )}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Dernière connexion
                  </label>
                  <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                    <Calendar className="w-5 h-5 text-gray-400" />
                    <span className="text-gray-900">
                      {profile.derniereConnexion
                        ? new Date(
                            profile.derniereConnexion
                          ).toLocaleDateString("fr-FR")
                        : "Jamais"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Statut et actions */}
        <div className="space-y-6">
          {/* Statut du compte */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Statut du Compte
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Statut</span>
                <div className="flex items-center space-x-2">
                  {profile.estActif ? (
                    <>
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      <span className="text-sm font-medium text-green-700">
                        Actif
                      </span>
                    </>
                  ) : (
                    <>
                      <Shield className="w-4 h-4 text-red-500" />
                      <span className="text-sm font-medium text-red-700">
                        Inactif
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Rôle</span>
                <span className="text-sm font-medium text-blue-700">
                  Chargé d'Études
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Accès</span>
                <span className="text-sm font-medium text-gray-700">
                  Restreint
                </span>
              </div>
            </div>
          </div>

          {/* Actions rapides */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Actions Rapides
            </h3>
            <div className="space-y-3">
              <button
                onClick={() =>
                  router.push("/dashboard/charge-etudes/mon-profil/editer")
                }
                className="w-full text-left p-3 text-sm text-gray-700 rounded-lg hover:bg-gray-50 border border-gray-200 transition-colors"
              >
                Modifier mes informations
              </button>
              <button
                onClick={() =>
                  router.push("/dashboard/charge-etudes/parametres")
                }
                className="w-full text-left p-3 text-sm text-gray-700 rounded-lg hover:bg-gray-50 border border-gray-200 transition-colors"
              >
                Paramètres du compte
              </button>
              <button
                onClick={() =>
                  router.push("/dashboard/charge-etudes/mes-dossiers")
                }
                className="w-full text-left p-3 text-sm text-gray-700 rounded-lg hover:bg-gray-50 border border-gray-200 transition-colors"
              >
                Voir mes dossiers
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
