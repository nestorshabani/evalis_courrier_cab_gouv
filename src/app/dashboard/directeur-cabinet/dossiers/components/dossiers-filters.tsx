// src/app/dashboard/directeur-cabinet/dossiers/components/dossiers-filters.tsx
"use client";

import { useState } from "react";
import { Filter, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface Filters {
  statut: string;
  priorite: string;
  coordination: string;
  typeExpediteur: string;
}

interface DossiersFiltersProps {
  filters: Filters;
  onFiltersChange: (filters: Filters) => void;
}

export default function DossiersFilters({
  filters,
  onFiltersChange,
}: DossiersFiltersProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const filterOptions = {
    statut: [
      { value: "", label: "Tous les statuts" },
      { value: "ENREGISTRE", label: "Enregistré" },
      { value: "ATTENTE_ATTRIBUTION", label: "Attente attribution" },
      { value: "ATTRIBUE", label: "Assigné" },
      { value: "EN_TRAITEMENT", label: "En traitement" },
      { value: "EN_VALIDATION", label: "En validation" },
      { value: "VALIDE", label: "Validé" },
      { value: "CLOTURE", label: "Clôturé" },
    ],
    priorite: [
      { value: "", label: "Toutes priorités" },
      { value: "URGENT", label: "Urgent" },
      { value: "ELEVEE", label: "Élevée" },
      { value: "NORMAL", label: "Normale" },
      { value: "BASSE", label: "Basse" },
    ],
    coordination: [
      { value: "", label: "Toutes coordinations" },
      { value: "Développement Économique", label: "Développement Économique" },
      {
        value: "Politique & Administrative",
        label: "Politique & Administrative",
      },
      {
        value: "Mobilisation des Ressources",
        label: "Mobilisation des Ressources",
      },
    ],
    typeExpediteur: [
      { value: "", label: "Tous expéditeurs" },
      { value: "CITOYEN", label: "Citoyen" },
      { value: "ENTREPRISE", label: "Entreprise" },
      { value: "ONG", label: "ONG" },
      { value: "COMMERCANT", label: "Commerçant" },
      { value: "AUTRE", label: "Autre" },
    ],
  };

  const handleFilterChange = (key: keyof Filters, value: string) => {
    onFiltersChange({
      ...filters,
      [key]: value,
    });
  };

  const clearFilters = () => {
    onFiltersChange({
      statut: "",
      priorite: "",
      coordination: "",
      typeExpediteur: "",
    });
  };

  const hasActiveFilters = Object.values(filters).some((value) => value !== "");

  return (
    <div className="border border-gray-200 rounded-xl bg-white">
      {/* En-tête filtres */}
      <div
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors rounded-xl cursor-pointer"
      >
        <div className="flex items-center space-x-3">
          <Filter className="w-4 h-4 text-gray-600" />
          <span className="font-medium text-gray-900">Filtres avancés</span>
          {hasActiveFilters && (
            <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded-full">
              Filtres actifs
            </span>
          )}
        </div>
        <div className="flex items-center space-x-2">
          {hasActiveFilters && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                clearFilters();
              }}
              className="text-sm text-red-600 hover:text-red-700 font-medium"
            >
              Effacer tout
            </button>
          )}
          <div
            className={cn(
              "w-5 h-5 transform transition-transform",
              isExpanded ? "rotate-180" : "rotate-0"
            )}
          >
            ▼
          </div>
        </div>
      </div>

      {/* Contenu filtres */}
      {isExpanded && (
        <div className="p-4 border-t border-gray-200 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Filtre Statut */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Statut
              </label>
              <select
                value={filters.statut}
                onChange={(e) => handleFilterChange("statut", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {filterOptions.statut.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Filtre Priorité */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Priorité
              </label>
              <select
                value={filters.priorite}
                onChange={(e) => handleFilterChange("priorite", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {filterOptions.priorite.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Filtre Coordination */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Coordination
              </label>
              <select
                value={filters.coordination}
                onChange={(e) =>
                  handleFilterChange("coordination", e.target.value)
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {filterOptions.coordination.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Filtre Type Expéditeur */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Type d'expéditeur
              </label>
              <select
                value={filters.typeExpediteur}
                onChange={(e) =>
                  handleFilterChange("typeExpediteur", e.target.value)
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {filterOptions.typeExpediteur.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Filtres actifs */}
          {hasActiveFilters && (
            <div className="flex items-center space-x-2 pt-4 border-t border-gray-200">
              <span className="text-sm text-gray-600">Filtres appliqués:</span>
              <div className="flex flex-wrap gap-2">
                {Object.entries(filters).map(([key, value]) => {
                  if (!value) return null;

                  const option = filterOptions[key as keyof Filters]?.find(
                    (opt) => opt.value === value
                  );
                  if (!option) return null;

                  return (
                    <span
                      key={key}
                      className="inline-flex items-center space-x-1 px-3 py-1 bg-blue-100 text-blue-700 text-sm rounded-full"
                    >
                      <span>{option.label}</span>
                      <button
                        onClick={() =>
                          handleFilterChange(key as keyof Filters, "")
                        }
                        className="hover:text-blue-900"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
