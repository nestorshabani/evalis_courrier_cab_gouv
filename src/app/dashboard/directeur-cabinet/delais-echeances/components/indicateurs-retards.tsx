//src/app/dashboard/directeur-cabinet/delais-echeances/components/indicateurs-retards.tsx

"use client";

import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface IndicateurRetard {
  label: string;
  valeur: number;
  variation?: number;
  couleur: "vert" | "rouge" | "jaune" | "bleu";
  icon: React.ComponentType<{ className?: string }>;
}

interface Props {
  indicateurs: IndicateurRetard[];
}

export default function IndicateursRetards({ indicateurs }: Props) {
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
    return variation > 0 ? "text-red-600" : "text-green-600";
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {indicateurs.map((indicateur, index) => {
        const Icon = indicateur.icon;
        return (
          <div
            key={index}
            className={`p-6 rounded-2xl border-2 ${getCouleurClasses(
              indicateur.couleur
            )}`}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-white rounded-lg">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-semibold">{indicateur.label}</h3>
              </div>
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
              <span className="text-3xl font-bold">{indicateur.valeur}</span>
            </div>

            {indicateur.variation !== undefined && (
              <div className="mt-2 text-sm opacity-75">
                {indicateur.variation > 0 ? "Augmentation" : "Diminution"} sur
                la période
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
