//src/app/dashboard/agent-reception/mon-profil/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Mail,
  Phone,
  Building,
  Shield,
  CheckCircle,
  XCircle,
  UserCheck,
  UserX,
  Loader2,
  ArrowLeft,
  Edit,
} from "lucide-react";
import { RoleUtilisateur } from "@prisma/client";

interface UtilisateurDetails {
  id: string;
  email: string;
  nom: string;
  prenom: string | null;
  telephone: string | null;
  role: RoleUtilisateur;
  coordination: {
    id: string;
    nom: string;
    description: string | null;
  } | null;
  estActif: boolean;
  derniereConnexion: string | null;
  dateCreation: string;
}

export default function MonProfilPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [utilisateur, setUtilisateur] = useState<UtilisateurDetails | null>(
    null
  );

  // Charger les données de l'utilisateur connecté
  useEffect(() => {
    const chargerDonnees = async () => {
      try {
        setIsLoading(true);
        const token = localStorage.getItem("auth-token");

        // Charger les données via l'API de profil
        const response = await fetch("/api/auth/me", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const result = await response.json();
          if (result.success && result.user) {
            setUtilisateur({
              id: result.user.id,
              email: result.user.email,
              nom: result.user.nom,
              prenom: result.user.prenom,
              telephone: result.user.telephone,
              role: result.user.role,
              coordination: result.user.coordination || null,
              estActif: result.user.estActif,
              derniereConnexion: result.user.derniereConnexion,
              dateCreation:
                result.user.dateCreation || new Date().toISOString(), // Fallback
            });
          } else {
            throw new Error(
              result.error || "Erreur lors du chargement du profil"
            );
          }
        } else {
          throw new Error("Erreur lors du chargement du profil");
        }
      } catch (error) {
        console.error("Erreur chargement profil:", error);
      } finally {
        setIsLoading(false);
      }
    };

    chargerDonnees();
  }, []);

  const handleBack = () => {
    router.push("/dashboard/agent-reception");
  };

  const handleEdit = () => {
    // Rediriger vers la page de modification
    router.push("/dashboard/agent-reception/mon-profil/editer");
  };

  const formatDate = (dateString: string | null): string => {
    if (!dateString) return "Jamais connecté";
    return new Date(dateString).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getRoleColor = (role: RoleUtilisateur): string => {
    const colorMap: Record<RoleUtilisateur, string> = {
      [RoleUtilisateur.SUPER_ADMIN]: "bg-purple-100 text-purple-800",
      [RoleUtilisateur.DIRECTEUR_CABINET]: "bg-blue-100 text-blue-800",
      [RoleUtilisateur.MINISTRE_FINANCES]: "bg-green-100 text-green-800",
      [RoleUtilisateur.CONSEILLER]: "bg-orange-100 text-orange-800",
      [RoleUtilisateur.CHARGE_ETUDES]: "bg-yellow-100 text-yellow-800",
      [RoleUtilisateur.AGENT_RECEPTION]: "bg-gray-100 text-gray-800",
    };
    return colorMap[role];
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!utilisateur) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <UserX className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg">
            Erreur de chargement du profil
          </p>
          <button
            onClick={handleBack}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Retour au tableau de bord
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête de page */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={handleBack}
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Retour</span>
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Mon Profil</h1>
            <p className="text-gray-600 mt-1">
              Informations personnelles et coordonnées
            </p>
          </div>
        </div>

        <button
          onClick={handleEdit}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all duration-200 shadow-sm hover:shadow-md"
        >
          <Edit className="w-4 h-4" />
          <span className="font-medium">Modifier</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Colonne gauche - Informations personnelles */}
        <div className="lg:col-span-2 space-y-6">
          {/* Carte informations personnelles */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="border-b border-gray-200 bg-gray-50 px-6 py-4">
              <h2 className="text-lg font-semibold text-gray-900">
                Informations Personnelles
              </h2>
            </div>
            <div className="p-6">
              <div className="flex items-start space-x-6">
                {/* Avatar et statut */}
                <div className="flex-shrink-0">
                  <div className="relative">
                    <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center shadow-lg">
                      <span className="text-2xl font-bold text-white">
                        {/* ✅ CORRECTION : Vérification de sécurité */}
                        {utilisateur?.prenom?.charAt(0) ||
                          utilisateur?.nom?.charAt(0) ||
                          "U"}
                      </span>
                    </div>
                    <div
                      className={`absolute -bottom-2 -right-2 w-6 h-6 rounded-full border-2 border-white ${
                        utilisateur?.estActif ? "bg-green-500" : "bg-red-500"
                      }`}
                    />
                  </div>
                </div>

                {/* Détails utilisateur */}
                <div className="flex-1 space-y-4">
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">
                      {/* ✅ CORRECTION : Vérification de sécurité */}
                      {utilisateur?.prenom || ""} {utilisateur?.nom || ""}
                    </h3>
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium mt-2 ${getRoleColor(
                        utilisateur?.role || RoleUtilisateur.AGENT_RECEPTION
                      )}`}
                    >
                      <Shield className="w-3 h-3 mr-1" />
                      {formatRole(
                        utilisateur?.role || RoleUtilisateur.AGENT_RECEPTION
                      )}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-center space-x-3 text-sm text-gray-600">
                      <Mail className="w-4 h-4" />
                      <span>{utilisateur?.email || "Non renseigné"}</span>
                    </div>
                    {utilisateur?.telephone && (
                      <div className="flex items-center space-x-3 text-sm text-gray-600">
                        <Phone className="w-4 h-4" />
                        <span>{utilisateur.telephone}</span>
                      </div>
                    )}
                    <div className="flex items-center space-x-3 text-sm text-gray-600">
                      <Building className="w-4 h-4" />
                      <span>
                        {utilisateur?.coordination?.nom ||
                          "Aucune coordination"}
                      </span>
                    </div>
                    <div className="flex items-center space-x-3 text-sm text-gray-600">
                      {utilisateur?.estActif ? (
                        <UserCheck className="w-4 h-4 text-green-500" />
                      ) : (
                        <UserX className="w-4 h-4 text-red-500" />
                      )}
                      <span>
                        Compte {utilisateur?.estActif ? "Actif" : "Inactif"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Colonne droite - Métadonnées */}
        <div className="space-y-6">
          {/* Carte statut et dates */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="border-b border-gray-200 bg-gray-50 px-6 py-4">
              <h2 className="text-lg font-semibold text-gray-900">
                Statut et Historique
              </h2>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Statut du compte</span>
                {utilisateur?.estActif ? (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    <CheckCircle className="w-3 h-3 mr-1" />
                    Actif
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                    <XCircle className="w-3 h-3 mr-1" />
                    Inactif
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">
                  Dernière connexion
                </span>
                <span className="text-sm text-gray-900">
                  {formatDate(utilisateur?.derniereConnexion || null)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Compte créé le</span>
                <span className="text-sm text-gray-900">
                  {formatDate(utilisateur?.dateCreation || null)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">ID Utilisateur</span>
                <span className="text-sm font-mono text-gray-900">
                  {utilisateur?.id?.slice(0, 8) || "N/A"}...
                </span>
              </div>
            </div>
          </div>

          {/* Carte coordination */}
          {utilisateur?.coordination && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="border-b border-gray-200 bg-gray-50 px-6 py-4">
                <h2 className="text-lg font-semibold text-gray-900">
                  Coordination
                </h2>
              </div>
              <div className="p-6">
                <div className="flex items-center space-x-3 mb-3">
                  <Building className="w-5 h-5 text-blue-600" />
                  <span className="font-medium text-gray-900">
                    {utilisateur.coordination.nom}
                  </span>
                </div>
                {utilisateur.coordination.description && (
                  <p className="text-sm text-gray-600">
                    {utilisateur.coordination.description}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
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
