//src/app/dashboard/directeur-cabinet/courriers/components/filtres-courriers.tsx
"use client";

import { Filter, Search, Calendar, X, RotateCcw } from "lucide-react";
import { useState, useEffect } from "react";
import { StatutCourrier, TypeExpediteur } from "@prisma/client";

interface Coordination {
  id: string;
  nom: string;
  couleur?: string;
}

interface Filtres {
  statut: StatutCourrier | "TOUS";
  typeExpediteur: TypeExpediteur | "TOUS";
  coordination: string;
  dateDebut?: string;
  dateFin?: string;
  recherche: string;
}

interface Props {
  onFiltreChange: (filtres: Filtres) => void;
  coordinations: Coordination[];
  typeFiltres?: "attente" | "tous";
  nombreResultats?: number;
}

// Fonctions de conversion sécurisées sans 'any'
const toStatutCourrier = (value: string): StatutCourrier | "TOUS" => {
  const statutsValides: readonly (StatutCourrier | "TOUS")[] = [
    "TOUS",
    "EN_ATTENTE",
    "ENREGISTRE",
    "TRAITE",
    "ARCHIVE",
  ] as const;

  return statutsValides.find((statut) => statut === value) || "TOUS";
};

const toTypeExpediteur = (value: string): TypeExpediteur | "TOUS" => {
  const typesValides: readonly (TypeExpediteur | "TOUS")[] = [
    "TOUS",
    "CITOYEN",
    "ENTREPRISE",
    "ONG",
    "COMMERCANT",
    "ADMINISTRATION",
    "AUTRE",
  ] as const;

  return typesValides.find((type) => type === value) || "TOUS";
};

// Type guard pour vérifier les clés de Filtres
const isFiltreKey = (key: string): key is keyof Filtres => {
  return [
    "statut",
    "typeExpediteur",
    "coordination",
    "dateDebut",
    "dateFin",
    "recherche",
  ].includes(key);
};

export default function FiltresCourriers({
  onFiltreChange,
  coordinations,
  typeFiltres = "attente",
  nombreResultats,
}: Props) {
  const [filtres, setFiltres] = useState<Filtres>({
    statut: typeFiltres === "attente" ? "EN_ATTENTE" : "TOUS",
    typeExpediteur: "TOUS",
    coordination: "TOUTES",
    dateDebut: "",
    dateFin: "",
    recherche: "",
  });

  const [filtresActifs, setFiltresActifs] = useState(0);

  useEffect(() => {
    // Compter le nombre de filtres actifs (hors valeurs par défaut)
    const actifs = Object.entries(filtres).filter(([key, value]) => {
      if (
        key === "statut" &&
        typeFiltres === "attente" &&
        value === "EN_ATTENTE"
      )
        return false;
      if (key === "statut" && value === "TOUS") return false;
      if (key === "typeExpediteur" && value === "TOUS") return false;
      if (key === "coordination" && value === "TOUTES") return false;
      if ((key === "dateDebut" || key === "dateFin") && !value) return false;
      if (key === "recherche" && !value) return false;
      return true;
    }).length;

    setFiltresActifs(actifs);
  }, [filtres, typeFiltres]);

  const handleFiltreChange = (champ: keyof Filtres, valeur: string) => {
    if (!isFiltreKey(champ)) return;

    let valeurTypée: string | StatutCourrier | TypeExpediteur | "TOUS" = valeur;

    // Conversion des types pour les enums
    if (champ === "statut") {
      valeurTypée = toStatutCourrier(valeur);
    } else if (champ === "typeExpediteur") {
      valeurTypée = toTypeExpediteur(valeur);
    }

    const nouveauxFiltres: Filtres = { ...filtres, [champ]: valeurTypée };
    setFiltres(nouveauxFiltres);
    onFiltreChange(nouveauxFiltres);
  };

  const reinitialiserFiltres = () => {
    const filtresInit: Filtres = {
      statut: typeFiltres === "attente" ? "EN_ATTENTE" : "TOUS",
      typeExpediteur: "TOUS",
      coordination: "TOUTES",
      dateDebut: "",
      dateFin: "",
      recherche: "",
    };
    setFiltres(filtresInit);
    onFiltreChange(filtresInit);
  };

  const getLabelTypeExpediteur = (type: TypeExpediteur | "TOUS"): string => {
    switch (type) {
      case "CITOYEN":
        return "Citoyen";
      case "ENTREPRISE":
        return "Entreprise";
      case "ONG":
        return "ONG";
      case "COMMERCANT":
        return "Commerçant";
      case "ADMINISTRATION":
        return "Administration";
      case "AUTRE":
        return "Autre";
      case "TOUS":
        return "Tous types";
      default:
        const _exhaustiveCheck: never = type;
        return _exhaustiveCheck;
    }
  };

  const getLabelStatut = (statut: StatutCourrier | "TOUS"): string => {
    switch (statut) {
      case "EN_ATTENTE":
        return "En attente d'attribution";
      case "ENREGISTRE":
        return "Enregistré";
      case "TRAITE":
        return "Traité";
      case "ARCHIVE":
        return "Archivé";
      case "TOUS":
        return "Tous les statuts";
      default:
        const _exhaustiveCheck: never = statut;
        return _exhaustiveCheck;
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6">
      {/* En-tête avec indicateurs */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2">
            <Filter className="w-5 h-5 text-blue-600" />
            <h3 className="font-semibold text-gray-900">Filtres avancés</h3>
          </div>

          {filtresActifs > 0 && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
              {filtresActifs} filtre{filtresActifs > 1 ? "s" : ""} actif
              {filtresActifs > 1 ? "s" : ""}
            </span>
          )}
        </div>

        <div className="flex items-center space-x-3">
          {nombreResultats !== undefined && (
            <span className="text-sm text-gray-600">
              {nombreResultats} résultat{nombreResultats !== 1 ? "s" : ""}
            </span>
          )}

          {filtresActifs > 0 && (
            <button
              onClick={reinitialiserFiltres}
              className="flex items-center space-x-1 px-3 py-1 text-sm text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Réinitialiser</span>
            </button>
          )}
        </div>
      </div>

      {/* Grille de filtres principaux */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Recherche */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Recherche
          </label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={filtres.recherche}
              onChange={(e) => handleFiltreChange("recherche", e.target.value)}
              className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              placeholder="Objet, numéro, expéditeur..."
            />
            {filtres.recherche && (
              <button
                onClick={() => handleFiltreChange("recherche", "")}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Statut */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Statut du courrier
          </label>
          <select
            value={filtres.statut}
            onChange={(e) => handleFiltreChange("statut", e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
          >
            <option value="TOUS">Tous les statuts</option>
            <option value="EN_ATTENTE">En attente d'attribution</option>
            <option value="ENREGISTRE">Enregistré</option>
            <option value="TRAITE">Traité</option>
            <option value="ARCHIVE">Archivé</option>
          </select>
        </div>

        {/* Coordination */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Coordination
          </label>
          <select
            value={filtres.coordination}
            onChange={(e) => handleFiltreChange("coordination", e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
          >
            <option value="TOUTES">Toutes les coordinations</option>
            <option value="SANS_COORDINATION">
              Sans coordination proposée
            </option>
            {coordinations.map((coord) => (
              <option key={coord.id} value={coord.id}>
                {coord.nom}
              </option>
            ))}
          </select>
        </div>

        {/* Type expéditeur */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Type d'expéditeur
          </label>
          <select
            value={filtres.typeExpediteur}
            onChange={(e) =>
              handleFiltreChange("typeExpediteur", e.target.value)
            }
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
          >
            <option value="TOUS">Tous les types</option>
            <option value="CITOYEN">Citoyen</option>
            <option value="ENTREPRISE">Entreprise</option>
            <option value="ONG">ONG</option>
            <option value="COMMERCANT">Commerçant</option>
            <option value="ADMINISTRATION">Administration</option>
            <option value="AUTRE">Autre</option>
          </select>
        </div>
      </div>

      {/* Filtres dates */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 pt-4 border-t border-gray-200">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-gray-500" />
              <span>Période - Début</span>
            </div>
          </label>
          <input
            type="date"
            value={filtres.dateDebut || ""}
            onChange={(e) => handleFiltreChange("dateDebut", e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-gray-500" />
              <span>Période - Fin</span>
            </div>
          </label>
          <input
            type="date"
            value={filtres.dateFin || ""}
            onChange={(e) => handleFiltreChange("dateFin", e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
          />
        </div>
      </div>

      {/* Résumé des filtres actifs */}
      {filtresActifs > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <div className="flex flex-wrap gap-2">
            {filtres.statut !== "TOUS" && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                Statut: {getLabelStatut(filtres.statut)}
              </span>
            )}

            {filtres.typeExpediteur !== "TOUS" && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                Type: {getLabelTypeExpediteur(filtres.typeExpediteur)}
              </span>
            )}

            {filtres.coordination !== "TOUTES" && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                {filtres.coordination === "SANS_COORDINATION"
                  ? "Sans coordination"
                  : `Coordination: ${
                      coordinations.find((c) => c.id === filtres.coordination)
                        ?.nom
                    }`}
              </span>
            )}

            {filtres.recherche && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                Recherche: "{filtres.recherche}"
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
