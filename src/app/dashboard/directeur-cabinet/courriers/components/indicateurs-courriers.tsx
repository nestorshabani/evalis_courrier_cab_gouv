//src/app/dashboard/directeur-cabinet/courriers/components/indicateurs-courriers.tsx
"use client";

import { TrendingUp, LucideIcon } from "lucide-react";

// Types stricts pour éviter les 'any'
type CouleurIndicateur =
  | "rouge"
  | "jaune"
  | "vert"
  | "bleu"
  | "violet"
  | "orange";
type VariationDirection = "positive" | "negative" | "neutre";

interface IndicateurCourrier {
  label: string;
  valeur: number | string;
  variation: number;
  couleur: CouleurIndicateur;
  icon: LucideIcon; // Type spécifique Lucide au lieu de ComponentType générique
  description?: string;
}

interface Props {
  indicateurs: IndicateurCourrier[];
}

// Configuration des couleurs centralisée
const COULEURS_CONFIG: Record<
  CouleurIndicateur,
  {
    bg: string;
    border: string;
    text: string;
    variationPositive: string;
    variationNegative: string;
  }
> = {
  rouge: {
    bg: "bg-red-50",
    border: "border-red-200",
    text: "text-red-800",
    variationPositive: "text-red-600",
    variationNegative: "text-green-600",
  },
  jaune: {
    bg: "bg-yellow-50",
    border: "border-yellow-200",
    text: "text-yellow-800",
    variationPositive: "text-yellow-600",
    variationNegative: "text-green-600",
  },
  vert: {
    bg: "bg-green-50",
    border: "border-green-200",
    text: "text-green-800",
    variationPositive: "text-green-600",
    variationNegative: "text-red-600",
  },
  bleu: {
    bg: "bg-blue-50",
    border: "border-blue-200",
    text: "text-blue-800",
    variationPositive: "text-blue-600",
    variationNegative: "text-red-600",
  },
  violet: {
    bg: "bg-purple-50",
    border: "border-purple-200",
    text: "text-purple-800",
    variationPositive: "text-purple-600",
    variationNegative: "text-red-600",
  },
  orange: {
    bg: "bg-orange-50",
    border: "border-orange-200",
    text: "text-orange-800",
    variationPositive: "text-orange-600",
    variationNegative: "text-red-600",
  },
};

export default function IndicateursCourriers({ indicateurs }: Props) {
  const getVariationDirection = (variation: number): VariationDirection => {
    if (variation > 0) return "positive";
    if (variation < 0) return "negative";
    return "neutre";
  };

  const getVariationColor = (
    couleur: CouleurIndicateur,
    direction: VariationDirection
  ): string => {
    const config = COULEURS_CONFIG[couleur];
    if (direction === "positive") return config.variationPositive;
    if (direction === "negative") return config.variationNegative;
    return "text-gray-600";
  };

  const getVariationIcon = (direction: VariationDirection) => {
    if (direction === "positive") return <TrendingUp className="w-4 h-4" />;
    if (direction === "negative")
      return <TrendingUp className="w-4 h-4 rotate-180" />;
    return <span className="w-4 h-4">−</span>;
  };

  const getVariationText = (
    direction: VariationDirection,
    variation: number
  ): string => {
    if (direction === "positive")
      return `+${Math.abs(variation)}% augmentation`;
    if (direction === "negative") return `${Math.abs(variation)}% diminution`;
    return "Stable";
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {indicateurs.map((indicateur, index) => {
        const Icon = indicateur.icon;
        const variationDirection = getVariationDirection(indicateur.variation);
        const couleurConfig = COULEURS_CONFIG[indicateur.couleur];
        const variationColor = getVariationColor(
          indicateur.couleur,
          variationDirection
        );

        return (
          <div
            key={index}
            className={`p-6 rounded-2xl border-2 ${couleurConfig.bg} ${couleurConfig.border} ${couleurConfig.text}`}
          >
            {/* En-tête avec icône et variation */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-white rounded-lg shadow-sm">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-sm">{indicateur.label}</h3>
              </div>

              {indicateur.variation !== 0 && (
                <div
                  className={`flex items-center space-x-1 ${variationColor}`}
                >
                  {getVariationIcon(variationDirection)}
                  <span className="text-sm font-medium">
                    {Math.abs(indicateur.variation)}%
                  </span>
                </div>
              )}
            </div>

            {/* Valeur principale */}
            <div className="flex items-end justify-between mb-2">
              <span className="text-3xl font-bold">{indicateur.valeur}</span>
            </div>

            {/* Description et variation */}
            <div className="text-sm opacity-75">
              {indicateur.description ||
                getVariationText(variationDirection, indicateur.variation)}
            </div>

            {/* Indicateur visuel de variation */}
            {indicateur.variation !== 0 && (
              <div className="mt-3 w-full bg-white bg-opacity-50 rounded-full h-1.5">
                <div
                  className={`h-1.5 rounded-full transition-all duration-500 ${
                    variationDirection === "positive"
                      ? "bg-current"
                      : "bg-current"
                  }`}
                  style={{
                    width: `${Math.min(Math.abs(indicateur.variation), 100)}%`,
                    opacity: 0.6,
                  }}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
