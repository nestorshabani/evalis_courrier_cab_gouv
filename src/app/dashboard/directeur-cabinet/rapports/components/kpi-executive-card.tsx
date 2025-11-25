// src/app/dashboard/directeur-cabinet/rapports/components/kpi-executive-card.tsx
"use client";

import { LucideIcon } from "lucide-react";

interface KPIExecutiveCardProps {
  label: string;
  value: number;
  evolution: number;
  target: number;
  icon: LucideIcon;
  color: "blue" | "green" | "orange" | "purple" | "red";
}

export default function KPIExecutiveCard({
  label,
  value,
  evolution,
  target,
  icon: Icon,
  color,
}: KPIExecutiveCardProps) {
  const getCouleurEvolution = (evolution: number) => {
    return evolution >= 0
      ? "text-green-600 bg-green-100"
      : "text-red-600 bg-red-100";
  };

  const getColorClasses = () => {
    switch (color) {
      case "blue":
        return {
          bg: "bg-blue-100",
          text: "text-blue-600",
          progress: "bg-blue-600",
        };
      case "green":
        return {
          bg: "bg-green-100",
          text: "text-green-600",
          progress: "bg-green-600",
        };
      case "orange":
        return {
          bg: "bg-orange-100",
          text: "text-orange-600",
          progress: "bg-orange-600",
        };
      case "purple":
        return {
          bg: "bg-purple-100",
          text: "text-purple-600",
          progress: "bg-purple-600",
        };
      case "red":
        return {
          bg: "bg-red-100",
          text: "text-red-600",
          progress: "bg-red-600",
        };
      default:
        return {
          bg: "bg-gray-100",
          text: "text-gray-600",
          progress: "bg-gray-600",
        };
    }
  };

  const colorClasses = getColorClasses();
  const progressPercentage = Math.min((value / target) * 100, 100);

  // Formater la valeur selon le type de KPI
  const formatValue = () => {
    if (label.includes("Taux") || label.includes("Respect")) {
      return `${value.toFixed(1)}%`;
    }
    if (label === "Délai Moyen") {
      return `${value.toFixed(1)} jours`;
    }
    return value.toLocaleString("fr-FR");
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-4">
        <div className={`p-3 rounded-xl ${colorClasses.bg}`}>
          <Icon className={`w-6 h-6 ${colorClasses.text}`} />
        </div>
        <div
          className={`px-2 py-1 rounded-full text-xs font-medium ${getCouleurEvolution(
            evolution
          )}`}
        >
          {evolution >= 0 ? "+" : ""}
          {evolution.toFixed(1)}%
        </div>
      </div>

      <div className="space-y-3">
        <div className="text-2xl font-bold text-gray-900">{formatValue()}</div>
        <div className="text-sm font-medium text-gray-600">{label}</div>

        {/* Barre de progression */}
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className={`${colorClasses.progress} h-2 rounded-full transition-all duration-500`}
            style={{ width: `${progressPercentage}%` }}
          ></div>
        </div>

        <div className="flex justify-between text-xs text-gray-500">
          <span>
            Objectif: {target}
            {label.includes("Taux") || label.includes("Respect") ? "%" : ""}
            {label === "Délai Moyen" ? " jours" : ""}
          </span>
          <span>{Math.round(progressPercentage)}%</span>
        </div>
      </div>
    </div>
  );
}
