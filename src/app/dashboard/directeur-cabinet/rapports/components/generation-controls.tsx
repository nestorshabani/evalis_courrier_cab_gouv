// src/app/dashboard/directeur-cabinet/rapports/components/generation-controls.tsx
"use client";

import { TrendingUp, BarChart3, Table } from "lucide-react";

interface GenerationControlsProps {
  dateDebut: string;
  dateFin: string;
  periodeFiltre: string;
  modeVisualisation: "TABLEAU" | "GRAPHIQUE";
  onDateDebutChange: (date: string) => void;
  onDateFinChange: (date: string) => void;
  onPeriodeFiltreChange: (periode: string) => void;
  onModeVisualisationChange: (mode: "TABLEAU" | "GRAPHIQUE") => void;
  onGenererRapport: () => void;
  generating?: boolean;
}

export default function GenerationControls({
  dateDebut,
  dateFin,
  periodeFiltre,
  modeVisualisation,
  onDateDebutChange,
  onDateFinChange,
  onPeriodeFiltreChange,
  onModeVisualisationChange,
  onGenererRapport,
  generating = false,
}: GenerationControlsProps) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            Génération de Rapport
          </h2>
          <p className="text-gray-600 text-sm">
            Configurez et générez de nouveaux rapports périodiques
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <select
            value={periodeFiltre}
            onChange={(e) => onPeriodeFiltreChange(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="TOUTES">Toutes les périodes</option>
            <option value="HEBDOMADAIRE">Hebdomadaire</option>
            <option value="MENSUEL">Mensuel</option>
            <option value="TRIMESTRIEL">Trimestriel</option>
            <option value="ANNUEL">Annuel</option>
          </select>

          <div className="flex items-center space-x-2 bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => onModeVisualisationChange("TABLEAU")}
              className={`px-3 py-2 rounded-md transition-colors flex items-center space-x-2 ${
                modeVisualisation === "TABLEAU"
                  ? "bg-white text-blue-600 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <Table className="w-4 h-4" />
              <span>Tableau</span>
            </button>
            <button
              onClick={() => onModeVisualisationChange("GRAPHIQUE")}
              className={`px-3 py-2 rounded-md transition-colors flex items-center space-x-2 ${
                modeVisualisation === "GRAPHIQUE"
                  ? "bg-white text-blue-600 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>Graphique</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Date de début
          </label>
          <input
            type="date"
            value={dateDebut}
            onChange={(e) => onDateDebutChange(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Date de fin
          </label>
          <input
            type="date"
            value={dateFin}
            onChange={(e) => onDateFinChange(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        <div className="flex items-end">
          <button
            onClick={onGenererRapport}
            disabled={generating || !dateDebut || !dateFin}
            className="w-full px-6 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center space-x-2"
          >
            {generating ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Génération...</span>
              </>
            ) : (
              <>
                <TrendingUp className="w-5 h-5" />
                <span>Générer le Rapport</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Indicateur de période sélectionnée */}
      {dateDebut && dateFin && (
        <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
          <p className="text-sm text-blue-800">
            <span className="font-medium">Période sélectionnée :</span>{" "}
            {new Date(dateDebut).toLocaleDateString("fr-FR")} au{" "}
            {new Date(dateFin).toLocaleDateString("fr-FR")}
            {generating && " - Génération en cours..."}
          </p>
        </div>
      )}
    </div>
  );
}