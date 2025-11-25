// src/app/dashboard/personnel/[id]/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import {
  ArrowLeft,
  Edit,
  Mail,
  Phone,
  Building,
  Shield,
  CheckCircle,
  XCircle,
  BarChart3,
  FileText,
  UserCheck,
  UserX,
  Loader2,
} from "lucide-react";
import { RoleUtilisateur } from "@prisma/client";

// Types pour l'utilisateur connecté
interface CurrentUser {
  id: string;
  email: string;
  nom: string;
  prenom: string | null;
  telephone: string | null;
  role: RoleUtilisateur;
  coordination?: {
    id: string;
    nom: string;
  } | null;
  estActif: boolean;
  derniereConnexion: string | null;
  dateCreation: string;
  coordinationsResponsable?: Array<{
    id: string;
    nom: string;
  }>;
}

// Modifiez l'interface UtilisateurDetails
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
    description?: string | null; // Rendre optionnelle
  } | null;
  estActif: boolean;
  derniereConnexion: string | null;
  dateCreation: string;
  coordinationsResponsable: Array<{
    id: string;
    nom: string;
  }>;
}

interface StatistiquesUtilisateur {
  dossiersTraites: number;
  dossiersEnCours: number;
  dossiersEnRetard: number;
  delaiMoyenTraitement: number;
  tauxReussite: number;
  scorePerformance: number;
}

export default function ProfilUtilisateurPage() {
  const router = useRouter();
  const params = useParams();
  const userId = Array.isArray(params.id) ? params.id[0] : params.id;

  const [isLoading, setIsLoading] = useState(true);
  const [utilisateur, setUtilisateur] = useState<UtilisateurDetails | null>(
    null
  );
  const [statistiques, setStatistiques] =
    useState<StatistiquesUtilisateur | null>(null);
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);

  // Fonction utilitaire pour récupérer les cookies
  const getCookie = useCallback((_name: string): string | null => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("auth-token");
  }, []);

  const formatDate = useCallback((dateString: string | null): string => {
    if (!dateString) return "Jamais connecté";
    return new Date(dateString).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }, []);

  const getRoleColor = useCallback((role: RoleUtilisateur): string => {
    const colorMap: Record<RoleUtilisateur, string> = {
      [RoleUtilisateur.SUPER_ADMIN]: "bg-purple-100 text-purple-800",
      [RoleUtilisateur.DIRECTEUR_CABINET]: "bg-blue-100 text-blue-800",
      [RoleUtilisateur.MINISTRE_FINANCES]: "bg-green-100 text-green-800",
      [RoleUtilisateur.CONSEILLER]: "bg-orange-100 text-orange-800",
      [RoleUtilisateur.CHARGE_ETUDES]: "bg-yellow-100 text-yellow-800",
      [RoleUtilisateur.AGENT_RECEPTION]: "bg-gray-100 text-gray-800",
    };
    return colorMap[role];
  }, []);

  const getPerformanceColor = useCallback((score: number): string => {
    if (score >= 90) return "text-green-600 bg-green-50";
    if (score >= 75) return "text-blue-600 bg-blue-50";
    if (score >= 60) return "text-yellow-600 bg-yellow-50";
    return "text-red-600 bg-red-50";
  }, []);

  const chargerStatistiques = useCallback(
    async (userId: string) => {
      try {
        const token = getCookie("auth-token");
        const response = await fetch(
          `/api/statistiques/utilisateurs/${userId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (response.ok) {
          const result = await response.json();
          if (result.success) {
            setStatistiques(result.data);
            return;
          }
        }

        // Fallback si l'API échoue
        setStatistiques({
          dossiersTraites: 0,
          dossiersEnCours: 0,
          dossiersEnRetard: 0,
          delaiMoyenTraitement: 0,
          tauxReussite: 0,
          scorePerformance: 0,
        });
      } catch (error) {
        console.error("Erreur chargement statistiques:", error);
      }
    },
    [getCookie]
  );

  const chargerDonneesProfil = useCallback(
    async (targetUserId: string, currentUserData: CurrentUser) => {
      try {
        setIsLoading(true);
        const token = getCookie("auth-token");

        console.log("🔍 DEBUG - Token:", token ? "PRÉSENT" : "ABSENT");
        console.log("🔍 DEBUG - Target User ID:", targetUserId);
        console.log(
          "🔍 DEBUG - API URL:",
          `/api/utilisateurs/${targetUserId}/profil`
        );

        const responseUser = await fetch(
          `/api/admin/utilisateurs/${targetUserId}/profil`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        console.log("🔍 DEBUG - Response status:", responseUser.status);

        if (!responseUser.ok) {
          const errorText = await responseUser.text();
          console.log("🔍 DEBUG - Error response:", errorText);
          throw new Error("Erreur lors du chargement du profil");
        }

        const resultUser = await responseUser.json();
        console.log("🔍 DEBUG - API Response:", resultUser);

        if (resultUser.success && resultUser.data) {
          setUtilisateur(resultUser.data);
          await chargerStatistiques(targetUserId);
        } else {
          throw new Error(resultUser.error || "Profil non trouvé");
        }
      } catch (error) {
        console.error("🔍 DEBUG - Erreur complète:", error);
        // CORRECTION : Fallback sécurisé sans coordination
        if (currentUserData && currentUserData.id === userId) {
          const utilisateurFallback: UtilisateurDetails = {
            id: currentUserData.id,
            email: currentUserData.email,
            nom: currentUserData.nom,
            prenom: currentUserData.prenom,
            telephone: currentUserData.telephone,
            role: currentUserData.role,
            coordination: null,
            estActif: currentUserData.estActif,
            derniereConnexion: currentUserData.derniereConnexion,
            dateCreation: currentUserData.dateCreation,
            coordinationsResponsable: [],
          };
          setUtilisateur(utilisateurFallback);
        }
      } finally {
        setIsLoading(false);
      }
    },
    [userId, getCookie, chargerStatistiques]
  );
  const chargerUtilisateurConnecte = useCallback(async () => {
    try {
      const token = getCookie("auth-token");
      if (token) {
        const response = await fetch("/api/auth/me", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const userData = await response.json();
          setCurrentUser(userData);

          console.log("🔍 DEBUG Permission:", {
            currentUserId: userData.id,
            targetUserId: userId,
            currentUserRole: userData.role,
            isSameUser: userData.id === userId,
            isSuperAdmin: userData.role === "SUPER_ADMIN",
            shouldBlock:
              userData.id !== userId && userData.role !== "SUPER_ADMIN",
          });

          // // Vérifier si l'utilisateur peut accéder à ce profil
          // if (userData.id !== userId && userData.role !== "SUPER_ADMIN") {
          //   console.log("🚫 Accès non autorisé au profil");
          //   router.push("/non-autorise");
          //   return;
          // }

          // Charger les données du profil
          await chargerDonneesProfil(
            userData.id === userId ? userData.id : userId,
            userData
          );
        }
      }
    } catch (error) {
      console.error("Erreur chargement utilisateur:", error);
      router.push("/login");
    }
  }, [userId, router, getCookie, chargerDonneesProfil]);

  // Charger l'utilisateur connecté et les données
  useEffect(() => {
    if (userId) {
      chargerUtilisateurConnecte();
    }
  }, [userId, chargerUtilisateurConnecte]);

  const handleEdit = () => {
    if (utilisateur) {
      router.push(`/dashboard/personnel/${utilisateur.id}/modifier`);
    }
  };

  const handleBack = () => {
    router.push("/dashboard/personnel");
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!utilisateur) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <UserX className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg">Profil non trouvé</p>
          <button
            onClick={handleBack}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Retour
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
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {currentUser?.id === userId ? "Mon Profil" : "Profil Utilisateur"}
            </h1>
            <p className="text-gray-600 mt-1">
              Informations détaillées et statistiques de {utilisateur.prenom}{" "}
              {utilisateur.nom}
            </p>
          </div>
        </div>

        {currentUser?.id === userId && (
          <button
            onClick={handleEdit}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all duration-200 shadow-sm hover:shadow-md"
          >
            <Edit className="w-4 h-4" />
            <span className="font-medium">Modifier</span>
          </button>
        )}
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
                        {utilisateur.prenom?.charAt(0) ||
                          utilisateur.nom.charAt(0)}
                      </span>
                    </div>
                    <div
                      className={`absolute -bottom-2 -right-2 w-6 h-6 rounded-full border-2 border-white ${
                        utilisateur.estActif ? "bg-green-500" : "bg-red-500"
                      }`}
                    />
                  </div>
                </div>

                {/* Détails utilisateur */}
                <div className="flex-1 space-y-4">
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">
                      {utilisateur.prenom} {utilisateur.nom}
                    </h3>
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium mt-2 ${getRoleColor(
                        utilisateur.role
                      )}`}
                    >
                      <Shield className="w-3 h-3 mr-1" />
                      {formatRole(utilisateur.role)}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-center space-x-3 text-sm text-gray-600">
                      <Mail className="w-4 h-4" />
                      <span>{utilisateur.email}</span>
                    </div>
                    {utilisateur.telephone && (
                      <div className="flex items-center space-x-3 text-sm text-gray-600">
                        <Phone className="w-4 h-4" />
                        <span>{utilisateur.telephone}</span>
                      </div>
                    )}
                    <div className="flex items-center space-x-3 text-sm text-gray-600">
                      <Building className="w-4 h-4" />
                      <span>
                        {utilisateur.coordination?.nom || "Aucune coordination"}
                      </span>
                    </div>
                    <div className="flex items-center space-x-3 text-sm text-gray-600">
                      {utilisateur.estActif ? (
                        <UserCheck className="w-4 h-4 text-green-500" />
                      ) : (
                        <UserX className="w-4 h-4 text-red-500" />
                      )}
                      <span>
                        Compte {utilisateur.estActif ? "Actif" : "Inactif"}
                      </span>
                    </div>
                  </div>

                  {/* Coordinations responsables */}
                  {utilisateur.coordinationsResponsable.length > 0 && (
                    <div className="pt-4 border-t border-gray-200">
                      <h4 className="text-sm font-medium text-gray-700 mb-2">
                        Coordinations responsables
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {utilisateur.coordinationsResponsable.map((coord) => (
                          <span
                            key={coord.id}
                            className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800"
                          >
                            <Building className="w-3 h-3 mr-1" />
                            {coord.nom}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Carte statistiques de performance */}
          {statistiques && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="border-b border-gray-200 bg-gray-50 px-6 py-4">
                <h2 className="text-lg font-semibold text-gray-900">
                  Statistiques de Performance
                </h2>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div className="text-center p-4 bg-gray-50 rounded-xl">
                    <div className="text-2xl font-bold text-gray-900">
                      {statistiques.dossiersTraites}
                    </div>
                    <div className="text-sm text-gray-600 mt-1">
                      Dossiers traités
                    </div>
                  </div>
                  <div className="text-center p-4 bg-gray-50 rounded-xl">
                    <div className="text-2xl font-bold text-gray-900">
                      {statistiques.dossiersEnCours}
                    </div>
                    <div className="text-sm text-gray-600 mt-1">En cours</div>
                  </div>
                  <div className="text-center p-4 bg-gray-50 rounded-xl">
                    <div className="text-2xl font-bold text-gray-900">
                      {statistiques.dossiersEnRetard}
                    </div>
                    <div className="text-sm text-gray-600 mt-1">En retard</div>
                  </div>
                  <div className="text-center p-4 bg-gray-50 rounded-xl">
                    <div className="text-2xl font-bold text-gray-900">
                      {statistiques.delaiMoyenTraitement}h
                    </div>
                    <div className="text-sm text-gray-600 mt-1">
                      Délai moyen
                    </div>
                  </div>
                  <div className="text-center p-4 bg-gray-50 rounded-xl">
                    <div className="text-2xl font-bold text-gray-900">
                      {statistiques.tauxReussite}%
                    </div>
                    <div className="text-sm text-gray-600 mt-1">
                      Taux de réussite
                    </div>
                  </div>
                  <div className="text-center p-4 bg-gray-50 rounded-xl">
                    <div className="text-2xl font-bold text-gray-900">
                      {statistiques.scorePerformance}/100
                    </div>
                    <div className="text-sm text-gray-600 mt-1">
                      Score performance
                    </div>
                  </div>
                </div>

                {/* Graphique simple de performance */}
                <div className="mt-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">
                      Performance globale
                    </span>
                    <span
                      className={`text-sm font-medium ${getPerformanceColor(
                        statistiques.scorePerformance
                      )} px-2 py-1 rounded-full`}
                    >
                      {statistiques.scorePerformance >= 90
                        ? "Excellent"
                        : statistiques.scorePerformance >= 75
                        ? "Bon"
                        : statistiques.scorePerformance >= 60
                        ? "Moyen"
                        : "À améliorer"}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div
                      className={`h-3 rounded-full ${
                        statistiques.scorePerformance >= 90
                          ? "bg-green-500"
                          : statistiques.scorePerformance >= 75
                          ? "bg-blue-500"
                          : statistiques.scorePerformance >= 60
                          ? "bg-yellow-500"
                          : "bg-red-500"
                      }`}
                      style={{ width: `${statistiques.scorePerformance}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Colonne droite - Métadonnées et actions */}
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
                {utilisateur.estActif ? (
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
                  {formatDate(utilisateur.derniereConnexion)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Compte créé le</span>
                <span className="text-sm text-gray-900">
                  {formatDate(utilisateur.dateCreation)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">ID Utilisateur</span>
                <span className="text-sm font-mono text-gray-900">
                  {utilisateur.id.slice(0, 8)}...
                </span>
              </div>
            </div>
          </div>

          {/* Carte coordination */}
          {utilisateur.coordination && (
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

          {/* Carte actions rapides */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="border-b border-gray-200 bg-gray-50 px-6 py-4">
              <h2 className="text-lg font-semibold text-gray-900">Actions</h2>
            </div>
            <div className="p-6 space-y-3">
              <button
                onClick={handleEdit}
                className="w-full flex items-center space-x-3 px-4 py-3 text-left text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
              >
                <Edit className="w-4 h-4" />
                <span>Modifier le profil</span>
              </button>
              <button className="w-full flex items-center space-x-3 px-4 py-3 text-left text-gray-700 hover:bg-gray-50 rounded-lg transition-colors">
                <BarChart3 className="w-4 h-4" />
                <span>Voir les performances détaillées</span>
              </button>
              <button className="w-full flex items-center space-x-3 px-4 py-3 text-left text-gray-700 hover:bg-gray-50 rounded-lg transition-colors">
                <FileText className="w-4 h-4" />
                <span>Historique des activités</span>
              </button>
            </div>
          </div>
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
