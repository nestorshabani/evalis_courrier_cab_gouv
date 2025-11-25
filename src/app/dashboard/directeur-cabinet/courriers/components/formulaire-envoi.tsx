//src/app/dashboard/directeur-cabinet/courriers/components/formulaire-courriers.tsx
"use client";

import { useState } from "react";
import { X, Save, Mail, Building, User, Paperclip } from "lucide-react";
import { TypeExpediteur, PrioriteCourrier } from "@prisma/client";

interface CourrierSortant {
  id?: string;
  objet: string;
  description: string;
  typeExpediteur: TypeExpediteur;
  nomDestinataire: string;
  contactDestinataire?: string;
  adresseDestinataire?: string;
  coordinationId?: string;
  priorite: PrioriteCourrier;
}

interface Coordination {
  id: string;
  nom: string;
  couleur?: string;
}

interface Props {
  courrier?: CourrierSortant;
  onSave: (courrier: CourrierSortant) => void;
  onCancel: () => void;
  mode: "create" | "edit";
  coordinations: Coordination[];
}

// Fonctions de conversion sécurisées sans 'any'
const toTypeExpediteur = (value: string): TypeExpediteur => {
  const typesValides: TypeExpediteur[] = [
    "CITOYEN",
    "ENTREPRISE",
    "ONG",
    "COMMERCANT",
    "ADMINISTRATION",
    "AUTRE",
  ];
  return typesValides.includes(value as TypeExpediteur)
    ? (value as TypeExpediteur)
    : "ADMINISTRATION";
};

const toPrioriteCourrier = (value: string): PrioriteCourrier => {
  const prioritesValides: PrioriteCourrier[] = ["URGENT", "NORMAL", "FAIBLE"];
  return prioritesValides.includes(value as PrioriteCourrier)
    ? (value as PrioriteCourrier)
    : "NORMAL";
};

const getLabelTypeExpediteur = (type: TypeExpediteur): string => {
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
    default:
      return type;
  }
};

const getLabelPriorite = (priorite: PrioriteCourrier): string => {
  switch (priorite) {
    case "URGENT":
      return "Urgent";
    case "NORMAL":
      return "Normal";
    case "FAIBLE":
      return "Faible";
    default:
      return priorite;
  }
};

export default function FormulaireEnvoi({
  courrier,
  onSave,
  onCancel,
  mode,
  coordinations,
}: Props) {
  const [formData, setFormData] = useState<CourrierSortant>(
    courrier || {
      objet: "",
      description: "",
      typeExpediteur: "ADMINISTRATION",
      nomDestinataire: "",
      contactDestinataire: "",
      adresseDestinataire: "",
      priorite: "NORMAL",
    }
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  const handleChange = (field: keyof CourrierSortant, value: string) => {
    let valeurTypée: string | TypeExpediteur | PrioriteCourrier = value;

    // Conversion des types pour les enums
    if (field === "typeExpediteur") {
      valeurTypée = toTypeExpediteur(value);
    } else if (field === "priorite") {
      valeurTypée = toPrioriteCourrier(value);
    }

    setFormData((prev) => ({ ...prev, [field]: valeurTypée }));
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <Mail className="w-6 h-6 text-blue-600" />
            <h2 className="text-xl font-semibold text-gray-900">
              {mode === "create"
                ? "Nouveau Courrier Sortant"
                : "Modifier le Courrier"}
            </h2>
          </div>
          <button
            onClick={onCancel}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Objet */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Objet du courrier *
            </label>
            <input
              type="text"
              required
              value={formData.objet}
              onChange={(e) => handleChange("objet", e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              placeholder="Objet du courrier..."
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => handleChange("description", e.target.value)}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              placeholder="Contenu du courrier..."
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Destinataire */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <div className="flex items-center space-x-2">
                  <User className="w-4 h-4" />
                  <span>Destinataire *</span>
                </div>
              </label>
              <input
                type="text"
                required
                value={formData.nomDestinataire}
                onChange={(e) =>
                  handleChange("nomDestinataire", e.target.value)
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                placeholder="Nom du destinataire..."
              />
            </div>

            {/* Type expéditeur */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Type d'expéditeur *
              </label>
              <select
                value={formData.typeExpediteur}
                onChange={(e) => handleChange("typeExpediteur", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              >
                {(
                  [
                    "ADMINISTRATION",
                    "ENTREPRISE",
                    "ONG",
                    "CITOYEN",
                    "COMMERCANT",
                    "AUTRE",
                  ] as TypeExpediteur[]
                ).map((type) => (
                  <option key={type} value={type}>
                    {getLabelTypeExpediteur(type)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Contact */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Contact destinataire
              </label>
              <input
                type="text"
                value={formData.contactDestinataire || ""}
                onChange={(e) =>
                  handleChange("contactDestinataire", e.target.value)
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                placeholder="Email ou téléphone..."
              />
            </div>

            {/* Priorité */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Priorité *
              </label>
              <select
                value={formData.priorite}
                onChange={(e) => handleChange("priorite", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              >
                {(["URGENT", "NORMAL", "FAIBLE"] as PrioriteCourrier[]).map(
                  (priorite) => (
                    <option key={priorite} value={priorite}>
                      {getLabelPriorite(priorite)}
                    </option>
                  )
                )}
              </select>
            </div>
          </div>

          {/* Adresse */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Adresse destinataire
            </label>
            <textarea
              value={formData.adresseDestinataire || ""}
              onChange={(e) =>
                handleChange("adresseDestinataire", e.target.value)
              }
              rows={2}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              placeholder="Adresse complète..."
            />
          </div>

          {/* Coordination */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <div className="flex items-center space-x-2">
                <Building className="w-4 h-4" />
                <span>Coordination responsable</span>
              </div>
            </label>
            <select
              value={formData.coordinationId || ""}
              onChange={(e) => handleChange("coordinationId", e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
            >
              <option value="">Aucune coordination spécifique</option>
              {coordinations.map((coord) => (
                <option key={coord.id} value={coord.id}>
                  {coord.nom}
                </option>
              ))}
            </select>
          </div>

          {/* Pièces jointes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <div className="flex items-center space-x-2">
                <Paperclip className="w-4 h-4" />
                <span>Pièces jointes</span>
              </div>
            </label>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
              <p className="text-gray-600">
                Glissez-déposez les fichiers ou cliquez pour parcourir
              </p>
              <input type="file" className="hidden" multiple />
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end space-x-3 pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>
                {mode === "create" ? "Créer le courrier" : "Modifier"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
