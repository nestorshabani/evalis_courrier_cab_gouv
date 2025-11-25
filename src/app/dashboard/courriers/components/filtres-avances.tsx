// src/app/dashboard/courriers/components/filtres-avances.tsx
"use client";

import { useState } from "react";
import { X, Calendar, Search, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { StatutCourrier, PrioriteCourrier, TypeCourrier } from "@prisma/client";

interface Coordination {
  id: string;
  nom: string;
  couleur?: string;
}

interface FiltresAvancesProps {
  coordinations: Coordination[];
  onFiltresChange: (filtres: FiltresCourrier) => void;
  className?: string;
}

export interface FiltresCourrier {
  search?: string;
  type?: TypeCourrier;
  statut?: StatutCourrier;
  priorite?: PrioriteCourrier;
  coordinationId?: string;
  dateDebut?: string;
  dateFin?: string;
}

export default function FiltresAvances({
  coordinations,
  onFiltresChange,
  className,
}: FiltresAvancesProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [filtres, setFiltres] = useState<FiltresCourrier>({});
  const [searchTerm, setSearchTerm] = useState("");

  const appliquerFiltres = (nouveauxFiltres: FiltresCourrier) => {
    const filtresComplets = {
      ...nouveauxFiltres,
      search: searchTerm || undefined,
    };
    setFiltres(filtresComplets);
    onFiltresChange(filtresComplets);
  };

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    appliquerFiltres({ ...filtres, search: value || undefined });
  };

  const handleFiltreChange = (
    champ: keyof FiltresCourrier,
    valeur: string | undefined
  ) => {
    const nouveauxFiltres = { ...filtres, [champ]: valeur };
    appliquerFiltres(nouveauxFiltres);
  };

  const reinitialiserFiltres = () => {
    setSearchTerm("");
    setFiltres({});
    onFiltresChange({});
  };

  const nombreFiltresActifs =
    Object.values(filtres).filter(
      (v) => v !== undefined && v !== "" && v !== searchTerm
    ).length + (searchTerm ? 1 : 0);

  return (
    <div className={className}>
      {/* Barre de recherche et bouton filtres */}
      <div className="flex items-center space-x-4">
        {/* Barre de recherche */}
        <div className="flex-1 max-w-md">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <input
              type="text"
              placeholder="Rechercher par numéro, objet, expéditeur..."
              value={searchTerm}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Bouton filtres */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={cn(
            "flex items-center space-x-2 px-4 py-2 border rounded-xl transition-colors",
            nombreFiltresActifs > 0
              ? "bg-blue-50 border-blue-200 text-blue-700"
              : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
          )}
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span>Filtres</span>
          {nombreFiltresActifs > 0 && (
            <span className="inline-flex items-center px-2 py-1 bg-blue-600 text-white text-xs rounded-full">
              {nombreFiltresActifs}
            </span>
          )}
        </button>

        {/* Bouton réinitialiser */}
        {nombreFiltresActifs > 0 && (
          <button
            onClick={reinitialiserFiltres}
            className="flex items-center space-x-2 px-3 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            <X className="w-4 h-4" />
            <span className="text-sm">Réinitialiser</span>
          </button>
        )}
      </div>

      {/* Panneau des filtres avancés */}
      {isOpen && (
        <div className="mt-4 bg-white border border-gray-200 rounded-xl shadow-lg p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Type de courrier */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Type
              </label>
              <select
                value={filtres.type || ""}
                onChange={(e) =>
                  handleFiltreChange("type", e.target.value || undefined)
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Tous les types</option>
                <option value="ENTRANT">Courriers entrants</option>
                <option value="SORTANT">Courriers sortants</option>
              </select>
            </div>

            {/* Statut */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Statut
              </label>
              <select
                value={filtres.statut || ""}
                onChange={(e) =>
                  handleFiltreChange("statut", e.target.value || undefined)
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Tous les statuts</option>
                <option value="EN_ATTENTE">En attente</option>
                <option value="ENREGISTRE">Enregistré</option>
                <option value="TRAITE">Traité</option>
                <option value="ARCHIVE">Archivé</option>
              </select>
            </div>

            {/* Priorité */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Priorité
              </label>
              <select
                value={filtres.priorite || ""}
                onChange={(e) =>
                  handleFiltreChange("priorite", e.target.value || undefined)
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Toutes les priorités</option>
                <option value="URGENT">Urgent</option>
                <option value="NORMAL">Normal</option>
                <option value="FAIBLE">Faible</option>
              </select>
            </div>

            {/* Coordination */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Coordination
              </label>
              <select
                value={filtres.coordinationId || ""}
                onChange={(e) =>
                  handleFiltreChange(
                    "coordinationId",
                    e.target.value || undefined
                  )
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Toutes les coordinations</option>
                {coordinations.map((coord) => (
                  <option key={coord.id} value={coord.id}>
                    {coord.nom}
                  </option>
                ))}
              </select>
            </div>

            {/* Période - Date de début */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Date de début
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <input
                  type="date"
                  value={filtres.dateDebut || ""}
                  onChange={(e) =>
                    handleFiltreChange("dateDebut", e.target.value || undefined)
                  }
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Période - Date de fin */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Date de fin
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <input
                  type="date"
                  value={filtres.dateFin || ""}
                  onChange={(e) =>
                    handleFiltreChange("dateFin", e.target.value || undefined)
                  }
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>

          {/* Filtres actifs */}
          {nombreFiltresActifs > 0 && (
            <div className="mt-6 pt-4 border-t border-gray-200">
              <h4 className="text-sm font-medium text-gray-700 mb-3">
                Filtres actifs :
              </h4>
              <div className="flex flex-wrap gap-2">
                {filtres.type && (
                  <span className="inline-flex items-center px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full">
                    Type: {filtres.type === "ENTRANT" ? "Entrant" : "Sortant"}
                    <button
                      onClick={() => handleFiltreChange("type", undefined)}
                      className="ml-2 hover:text-blue-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                {filtres.statut && (
                  <span className="inline-flex items-center px-3 py-1 bg-green-100 text-green-800 text-sm rounded-full">
                    Statut: {filtres.statut}
                    <button
                      onClick={() => handleFiltreChange("statut", undefined)}
                      className="ml-2 hover:text-green-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                {filtres.priorite && (
                  <span className="inline-flex items-center px-3 py-1 bg-orange-100 text-orange-800 text-sm rounded-full">
                    Priorité: {filtres.priorite}
                    <button
                      onClick={() => handleFiltreChange("priorite", undefined)}
                      className="ml-2 hover:text-orange-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                {filtres.coordinationId && (
                  <span className="inline-flex items-center px-3 py-1 bg-purple-100 text-purple-800 text-sm rounded-full">
                    Coordination:{" "}
                    {
                      coordinations.find((c) => c.id === filtres.coordinationId)
                        ?.nom
                    }
                    <button
                      onClick={() =>
                        handleFiltreChange("coordinationId", undefined)
                      }
                      className="ml-2 hover:text-purple-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                {(filtres.dateDebut || filtres.dateFin) && (
                  <span className="inline-flex items-center px-3 py-1 bg-gray-100 text-gray-800 text-sm rounded-full">
                    Période: {filtres.dateDebut}{" "}
                    {filtres.dateFin && `au ${filtres.dateFin}`}
                    <button
                      onClick={() => {
                        handleFiltreChange("dateDebut", undefined);
                        handleFiltreChange("dateFin", undefined);
                      }}
                      className="ml-2 hover:text-gray-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
