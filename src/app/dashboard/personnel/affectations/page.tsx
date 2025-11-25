// src/app/dashboard/personnel/affectations/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  Users,
  Building,
  Search,
  UserCheck,
  UserX,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { RoleUtilisateur, Utilisateur, Coordination } from "@prisma/client";

interface PersonnelUser extends Utilisateur {
  coordination: {
    id: string;
    nom: string;
  } | null;
}

interface CoordinationWithResponsable extends Coordination {
  responsable: {
    id: string;
    nom: string;
    prenom: string | null;
    email: string;
    role: RoleUtilisateur;
  } | null;
}

export default function AffectationsPage() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCoordination, setSelectedCoordination] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [coordinations, setCoordinations] = useState<
    CoordinationWithResponsable[]
  >([]);
  const [personnel, setPersonnel] = useState<PersonnelUser[]>([]);
  const [pendingChanges, setPendingChanges] = useState<Map<string, string>>(
    new Map()
  );

  // Charger les coordinations - CORRIGÉ avec token
  useEffect(() => {
    const loadCoordinations = async () => {
      try {
        const token = localStorage.getItem("auth-token");
        const response = await fetch("/api/coordinations", {
          headers: {
            "Authorization": "Bearer " + token,
            "Content-Type": "application/json",
          },
        });

        if (response.ok) {
          const data = await response.json();
          setCoordinations(data.data || data.coordinations || []);
        } else {
          throw new Error("Erreur lors du chargement des coordinations");
        }
      } catch (error) {
        console.error("Erreur chargement coordinations:", error);
        toast.error("Erreur lors du chargement des coordinations");
      }
    };

    loadCoordinations();
  }, []);

  // Charger le personnel - CORRIGÉ avec token
  useEffect(() => {
    const loadPersonnel = async () => {
      try {
        setIsLoading(true);
        const token = localStorage.getItem("auth-token");
        const response = await fetch("/api/admin/utilisateurs", {
          headers: {
            "Authorization": "Bearer " + token,
            "Content-Type": "application/json",
          },
        });

        if (response.ok) {
          const data = await response.json();
          setPersonnel(
            data.data?.utilisateurs || data.data || data.utilisateurs || []
          );
        } else {
          throw new Error("Erreur lors du chargement du personnel");
        }
      } catch (error) {
        console.error("Erreur chargement personnel:", error);
        toast.error("Erreur lors du chargement du personnel");
      } finally {
        setIsLoading(false);
      }
    };

    loadPersonnel();
  }, []);

  // Filtrer le personnel
  const filteredPersonnel = personnel.filter((user) => {
    const matchesSearch =
      user.nom.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.prenom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCoordination =
      !selectedCoordination ||
      (user.coordination && user.coordination.id === selectedCoordination);

    return matchesSearch && matchesCoordination;
  });

  const handleCoordinationChange = (userId: string, coordinationId: string) => {
    const newChanges = new Map(pendingChanges);

    if (coordinationId === "") {
      // Si l'utilisateur sélectionne "Aucune coordination", on enlève la coordination
      newChanges.set(userId, "NULL");
    } else {
      newChanges.set(userId, coordinationId);
    }

    setPendingChanges(newChanges);
  };

  const handleSaveChanges = async () => {
    if (pendingChanges.size === 0) {
      toast.info("Aucune modification à sauvegarder");
      return;
    }

    try {
      setIsSaving(true);
      const token = localStorage.getItem("auth-token");

      // Préparer les données pour l'API
      const updates = Array.from(pendingChanges.entries()).map(
        ([userId, coordinationId]) => ({
          userId,
          coordinationId: coordinationId === "NULL" ? null : coordinationId,
        })
      );

      const response = await fetch(
        "/api/admin/utilisateurs/batch-affectation",
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + token,
          },
          body: JSON.stringify({ updates }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Erreur lors de la sauvegarde");
      }

      // Mettre à jour l'état local
      const updatedPersonnel = personnel.map((user) => {
        const newCoordinationId = pendingChanges.get(user.id);
        if (newCoordinationId) {
          if (newCoordinationId === "NULL") {
            return {
              ...user,
              coordination: null,
              coordinationId: null,
            };
          } else {
            const newCoordination = coordinations.find(
              (c) => c.id === newCoordinationId
            );
            return {
              ...user,
              coordination: newCoordination
                ? { id: newCoordination.id, nom: newCoordination.nom }
                : null,
              coordinationId: newCoordinationId,
            };
          }
        }
        return user;
      });

      setPersonnel(updatedPersonnel);
      setPendingChanges(new Map());

      toast.success(
        `${pendingChanges.size} affectation(s) mise(s) à jour avec succès`
      );
    } catch (error) {
      console.error("Erreur sauvegarde:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Erreur lors de la sauvegarde des affectations"
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setPendingChanges(new Map());
    toast.info("Modifications annulées");
  };

  const getPendingChange = (userId: string): string | undefined => {
    return pendingChanges.get(userId);
  };

  const hasChanges = pendingChanges.size > 0;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Chargement du personnel...</p>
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
            onClick={() => router.push("/dashboard/personnel")}
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Gestion des Affectations
            </h1>
            <p className="text-gray-600 mt-1">
              Affecter les membres du personnel aux différentes coordinations
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          {hasChanges && (
            <>
              <button
                onClick={handleCancel}
                disabled={isSaving}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all duration-200 disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                onClick={handleSaveChanges}
                disabled={isSaving}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all duration-200 shadow-sm hover:shadow-md disabled:opacity-50"
              >
                {isSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span className="font-medium">
                  {isSaving
                    ? "Sauvegarde..."
                    : `Sauvegarder (${pendingChanges.size})`}
                </span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Statistiques rapides */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">
                Total Personnel
              </p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {personnel.length}
              </p>
            </div>
            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
              <Users className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Coordinations</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {coordinations.length}
              </p>
            </div>
            <div className="p-3 bg-green-50 text-green-600 rounded-xl">
              <Building className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">
                Comptes Actifs
              </p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {personnel.filter((u) => u.estActif).length}
              </p>
            </div>
            <div className="p-3 bg-green-50 text-green-600 rounded-xl">
              <UserCheck className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Modifications</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {pendingChanges.size}
              </p>
            </div>
            <div className="p-3 bg-yellow-50 text-yellow-600 rounded-xl">
              <Save className="w-6 h-6" />
            </div>
          </div>
        </div>
      </div>

      {/* Barre de contrôle */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          {/* Recherche */}
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="text"
                placeholder="Rechercher un membre du personnel..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Filtre par coordination */}
          <div className="flex items-center space-x-4">
            <select
              value={selectedCoordination}
              onChange={(e) => setSelectedCoordination(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Toutes les coordinations</option>
              {coordinations.map((coord) => (
                <option key={coord.id} value={coord.id}>
                  {coord.nom}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Tableau des affectations */}
        <div className="overflow-hidden rounded-xl border border-gray-200">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                  Utilisateur
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                  Rôle
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                  Coordination Actuelle
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                  Nouvelle Coordination
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                  Statut
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredPersonnel.map((user) => {
                const pendingCoordinationId = getPendingChange(user.id);
                const hasPendingChange = !!pendingCoordinationId;

                return (
                  <tr
                    key={user.id}
                    className={`hover:bg-gray-50 transition-colors duration-150 ${
                      hasPendingChange ? "bg-blue-50" : ""
                    }`}
                  >
                    {/* Colonne Utilisateur */}
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center shadow-sm">
                          <span className="text-sm font-semibold text-white">
                            {user.prenom?.charAt(0) || user.nom.charAt(0)}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">
                            {user.prenom} {user.nom}
                          </p>
                          <p className="text-sm text-gray-500">{user.email}</p>
                        </div>
                      </div>
                    </td>

                    {/* Colonne Rôle */}
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRoleColor(
                          user.role
                        )}`}
                      >
                        {formatRole(user.role)}
                      </span>
                    </td>

                    {/* Colonne Coordination Actuelle */}
                    <td className="px-6 py-4">
                      {user.coordination ? (
                        <div className="flex items-center space-x-2 text-sm text-gray-600">
                          <Building className="w-4 h-4" />
                          <span>{user.coordination.nom}</span>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400 italic">
                          Aucune coordination
                        </span>
                      )}
                    </td>

                    {/* Colonne Nouvelle Coordination */}
                    <td className="px-6 py-4">
                      <select
                        value={
                          pendingCoordinationId || user.coordination?.id || ""
                        }
                        onChange={(e) =>
                          handleCoordinationChange(user.id, e.target.value)
                        }
                        className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                          hasPendingChange
                            ? "border-blue-300 bg-blue-50"
                            : "border-gray-300"
                        }`}
                      >
                        <option value="">Aucune coordination</option>
                        {coordinations.map((coord) => (
                          <option key={coord.id} value={coord.id}>
                            {coord.nom}
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* Colonne Statut */}
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        {hasPendingChange ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                            Modification en attente
                          </span>
                        ) : user.estActif ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            <UserCheck className="w-3 h-3 mr-1" />
                            Actif
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                            <UserX className="w-3 h-3 mr-1" />
                            Inactif
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* État vide */}
          {filteredPersonnel.length === 0 && (
            <div className="text-center py-12">
              <Users className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">Aucun utilisateur trouvé</p>
              <p className="text-gray-400 text-sm mt-1">
                Aucun résultat ne correspond à vos critères de recherche
              </p>
            </div>
          )}
        </div>

        {/* Pied de page avec actions */}
        {hasChanges && (
          <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Save className="w-4 h-4 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-blue-900">
                    {pendingChanges.size} modification(s) en attente
                  </p>
                  <p className="text-xs text-blue-700">
                    N'oubliez pas de sauvegarder vos modifications
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <button
                  onClick={handleCancel}
                  disabled={isSaving}
                  className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 transition-colors disabled:opacity-50"
                >
                  Tout annuler
                </button>
                <button
                  onClick={handleSaveChanges}
                  disabled={isSaving}
                  className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  {isSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>
                    {isSaving
                      ? "Sauvegarde..."
                      : "Sauvegarder les modifications"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Fonctions helpers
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

function getRoleColor(role: RoleUtilisateur): string {
  const colorMap: Record<RoleUtilisateur, string> = {
    [RoleUtilisateur.SUPER_ADMIN]: "bg-purple-100 text-purple-800",
    [RoleUtilisateur.DIRECTEUR_CABINET]: "bg-blue-100 text-blue-800",
    [RoleUtilisateur.MINISTRE_FINANCES]: "bg-green-100 text-green-800",
    [RoleUtilisateur.CONSEILLER]: "bg-orange-100 text-orange-800",
    [RoleUtilisateur.CHARGE_ETUDES]: "bg-yellow-100 text-yellow-800",
    [RoleUtilisateur.AGENT_RECEPTION]: "bg-gray-100 text-gray-800",
  };
  return colorMap[role];
}
