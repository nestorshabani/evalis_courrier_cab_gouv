// src/app/dashboard/directeur-cabinet/personnel/components/personnel-filters.tsx
"use client";

import { useState, useEffect } from "react";
import { RoleUtilisateur } from "@prisma/client";

// Type strict pour les filtres
interface PersonnelFilters {
  role: string;
  coordination: string;
  statut: string;
}

interface PersonnelFiltersProps {
  filters: PersonnelFilters;
  onFiltersChange: (filters: PersonnelFilters) => void;
}

interface Coordination {
  id: string;
  nom: string;
}

export default function PersonnelFilters({
  filters,
  onFiltersChange,
}: PersonnelFiltersProps) {
  const [coordinations, setCoordinations] = useState<Coordination[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Charger les coordinations depuis l'API
  useEffect(() => {
    const chargerCoordinations = async () => {
      try {
        const token = localStorage.getItem("auth-token");
        const response = await fetch("/api/coordinations", {
          headers: {
            Authorization: "Bearer " + token,
          },
        });

        if (response.ok) {
          const data = await response.json();
          setCoordinations(data.data || []);
        }
      } catch (error) {
        console.error("Erreur chargement coordinations:", error);
      } finally {
        setIsLoading(false);
      }
    };

    chargerCoordinations();
  }, []);

  const handleFilterChange = (key: keyof PersonnelFilters, value: string) => {
    onFiltersChange({
      ...filters,
      [key]: value,
    });
  };

  const handleReset = () => {
    onFiltersChange({
      role: "",
      coordination: "",
      statut: "",
    });
  };

  return (
    <div className="flex items-center space-x-4 p-4 bg-gray-50 rounded-xl">
      {/* Filtre par Rôle */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Rôle
        </label>
        <select
          value={filters.role}
          onChange={(e) => handleFilterChange("role", e.target.value)}
          className="w-40 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="">Tous les rôles</option>
          {Object.values(RoleUtilisateur).map((role) => (
            <option key={role} value={role}>
              {formatRole(role)}
            </option>
          ))}
        </select>
      </div>

      {/* Filtre par Coordination */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Coordination
        </label>
        <select
          value={filters.coordination}
          onChange={(e) => handleFilterChange("coordination", e.target.value)}
          className="w-48 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          disabled={isLoading}
        >
          <option value="">Toutes les coordinations</option>
          {coordinations.map((coordination) => (
            <option key={coordination.id} value={coordination.id}>
              {coordination.nom}
            </option>
          ))}
        </select>
      </div>

      {/* Filtre par Statut */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Statut
        </label>
        <select
          value={filters.statut}
          onChange={(e) => handleFilterChange("statut", e.target.value)}
          className="w-32 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="">Tous</option>
          <option value="actif">Actif</option>
          <option value="inactif">Inactif</option>
        </select>
      </div>

      {/* Bouton Réinitialiser */}
      <div className="flex items-end">
        <button
          onClick={handleReset}
          className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 transition-colors"
        >
          Réinitialiser
        </button>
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
