//src/app/dashboard/directeur-cabinet/supervision/tableaux/components/indicateurs-performance.tsx

"use client";

import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface IndicateurPerformance {
  label: string;
  valeur: number;
  variation?: number;
  unite?: string;
  couleur: "vert" | "rouge" | "jaune" | "bleu";
}

interface Props {
  indicateurs: IndicateurPerformance[];
}

export default function IndicateursPerformance({ indicateurs }: Props) {
  const getCouleurClasses = (couleur: string) => {
    switch (couleur) {
      case "vert":
        return "bg-green-50 border-green-200 text-green-800";
      case "rouge":
        return "bg-red-50 border-red-200 text-red-800";
      case "jaune":
        return "bg-yellow-50 border-yellow-200 text-yellow-800";
      case "bleu":
        return "bg-blue-50 border-blue-200 text-blue-800";
      default:
        return "bg-gray-50 border-gray-200 text-gray-800";
    }
  };

  const getIconVariation = (variation?: number) => {
    if (!variation) return <Minus className="w-4 h-4" />;
    return variation > 0 ? (
      <TrendingUp className="w-4 h-4" />
    ) : (
      <TrendingDown className="w-4 h-4" />
    );
  };

  const getCouleurVariation = (variation?: number) => {
    if (!variation) return "text-gray-600";
    return variation > 0 ? "text-green-600" : "text-red-600";
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {indicateurs.map((indicateur, index) => (
        <div
          key={index}
          className={`p-6 rounded-2xl border-2 ${getCouleurClasses(
            indicateur.couleur
          )}`}
        >
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold text-lg">{indicateur.label}</h3>
            {indicateur.variation !== undefined && (
              <div
                className={`flex items-center space-x-1 ${getCouleurVariation(
                  indicateur.variation
                )}`}
              >
                {getIconVariation(indicateur.variation)}
                <span className="text-sm font-medium">
                  {Math.abs(indicateur.variation)}%
                </span>
              </div>
            )}
          </div>

          <div className="flex items-end justify-between">
            <span className="text-3xl font-bold">
              {indicateur.valeur}
              {indicateur.unite && (
                <span className="text-lg ml-1">{indicateur.unite}</span>
              )}
            </span>
          </div>

          {indicateur.variation !== undefined && (
            <div className="mt-3 text-sm opacity-75">
              {indicateur.variation > 0 ? "Augmentation" : "Diminution"} sur la
              période
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
