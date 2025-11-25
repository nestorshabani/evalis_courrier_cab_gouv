// src/app/dashboard/directeur-cabinet/personnel/components/personnel-table.tsx
"use client";

import { useRouter } from "next/navigation";
import {
  Mail,
  Phone,
  Building,
  UserCheck,
  UserX,
  MoreVertical,
  User,
  Eye,
} from "lucide-react";
import { toast } from "sonner";
import { RoleUtilisateur } from "@prisma/client";

interface PersonnelUser {
  id: string;
  email: string;
  nom: string;
  prenom: string | null;
  telephone: string | null;
  role: RoleUtilisateur;
  coordination: {
    id: string;
    nom: string;
  } | null;
  estActif: boolean;
  derniereConnexion: string | null;
  dateCreation: string;
}

interface PersonnelTableProps {
  personnel: PersonnelUser[];
}

export default function PersonnelTable({ personnel }: PersonnelTableProps) {
  const router = useRouter();

  // Actions limitées pour Directeur de Cabinet
  const handleViewProfile = (user: PersonnelUser) => {
    router.push(`/dashboard/directeur-cabinet/personnel/${user.id}`);
  };

  const handleViewPerformance = (user: PersonnelUser) => {
    toast.info(`Consultation des performances de ${user.prenom} ${user.nom}`);
    router.push(
      `/dashboard/directeur-cabinet/personnel/${user.id}/performance`
    );
  };

  const formatRole = (role: RoleUtilisateur): string => {
    const roleMap: Record<RoleUtilisateur, string> = {
      [RoleUtilisateur.SUPER_ADMIN]: "Super Admin",
      [RoleUtilisateur.DIRECTEUR_CABINET]: "Directeur de Cabinet",
      [RoleUtilisateur.MINISTRE_FINANCES]: "Ministre des Finances",
      [RoleUtilisateur.CONSEILLER]: "Conseiller",
      [RoleUtilisateur.CHARGE_ETUDES]: "Chargé d'Études",
      [RoleUtilisateur.AGENT_RECEPTION]: "Agent de Réception",
    };
    return roleMap[role];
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

  const getStatusColor = (estActif: boolean): string => {
    return estActif ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800";
  };

  const formatDate = (dateString: string | null): string => {
    if (!dateString) return "Jamais connecté";
    return new Date(dateString).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getUserInitials = (user: PersonnelUser): string => {
    return `${user.prenom?.charAt(0) || ""}${user.nom.charAt(0)}`.toUpperCase();
  };

  const getFullName = (user: PersonnelUser): string => {
    return `${user.prenom || ""} ${user.nom}`.trim();
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <table className="w-full">
        <thead className="bg-gray-50 border-b border-gray-200">
          <tr>
            <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
              Collaborateur
            </th>
            <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
              Rôle
            </th>
            <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
              Coordination
            </th>
            <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
              Contact
            </th>
            <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
              Statut
            </th>
            <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
              Dernière connexion
            </th>
            <th className="px-6 py-4 text-right text-sm font-semibold text-gray-900">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {personnel.map((user) => (
            <tr
              key={user.id}
              className="hover:bg-gray-50 transition-colors duration-150"
            >
              {/* Colonne Collaborateur */}
              <td className="px-6 py-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center shadow-sm">
                    <span className="text-sm font-semibold text-white">
                      {getUserInitials(user)}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">
                      {getFullName(user)}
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

              {/* Colonne Coordination */}
              <td className="px-6 py-4">
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                  <Building className="w-4 h-4" />
                  <span>{user.coordination?.nom || "Aucune coordination"}</span>
                </div>
              </td>

              {/* Colonne Contact */}
              <td className="px-6 py-4">
                <div className="space-y-1">
                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                    <Mail className="w-4 h-4" />
                    <span className="truncate max-w-[160px]">{user.email}</span>
                  </div>
                  {user.telephone && (
                    <div className="flex items-center space-x-2 text-sm text-gray-600">
                      <Phone className="w-4 h-4" />
                      <span>{user.telephone}</span>
                    </div>
                  )}
                </div>
              </td>

              {/* Colonne Statut - Lecture seule pour DC */}
              <td className="px-6 py-4">
                <div
                  className={`flex items-center space-x-2 px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(
                    user.estActif
                  )}`}
                >
                  {user.estActif ? (
                    <UserCheck className="w-4 h-4" />
                  ) : (
                    <UserX className="w-4 h-4" />
                  )}
                  <span>{user.estActif ? "Actif" : "Inactif"}</span>
                </div>
              </td>

              {/* Colonne Dernière connexion */}
              <td className="px-6 py-4 text-sm text-gray-600">
                {formatDate(user.derniereConnexion)}
              </td>

              {/* Colonne Actions - Limitées pour DC */}
              <td className="px-6 py-4">
                <div className="flex items-center justify-end space-x-2">
                  {/* Bouton Voir Profil */}
                  <button
                    onClick={() => handleViewProfile(user)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors duration-200"
                    title="Voir le profil détaillé"
                  >
                    <Eye className="w-4 h-4" />
                  </button>

                  {/* Bouton Performance - Uniquement pour conseillers et chargés d'études */}
                  {(user.role === RoleUtilisateur.CONSEILLER ||
                    user.role === RoleUtilisateur.CHARGE_ETUDES) && (
                    <button
                      onClick={() => handleViewPerformance(user)}
                      className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors duration-200"
                      title="Voir les performances"
                    >
                      <UserCheck className="w-4 h-4" />
                    </button>
                  )}

                  {/* Menu Plus limité */}
                  <button
                    className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-lg transition-colors duration-200"
                    title="Actions supplémentaires"
                    onClick={() => {
                      // Menu contextuel limité pour DC
                      toast.info(
                        `Actions disponibles pour ${getFullName(user)}`
                      );
                    }}
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* État vide */}
      {personnel.length === 0 && (
        <div className="text-center py-12">
          <User className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg">Aucun collaborateur trouvé</p>
          <p className="text-gray-400 text-sm mt-1">
            Aucun résultat ne correspond à vos critères de recherche
          </p>
        </div>
      )}
    </div>
  );
}
