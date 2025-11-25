//src/app/dashboard/components/quick-stats-grid.tsx
"use client";

import { useState, useEffect } from "react";
import { Users, UserCheck, UserX, Building } from "lucide-react";

interface PersonnelStats {
  total: number;
  actifs: number;
  inactifs: number;
  conseillers: number;
  chargesEtudes: number;
}

interface StatCard {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  color: "blue" | "green" | "red" | "purple" | "orange";
}

export default function QuickStatsGrid() {
  const [stats, setStats] = useState<PersonnelStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // CHARGEMENT DYNAMIQUE DES STATS
  useEffect(() => {
    loadPersonnelStats();
  }, []);

  const loadPersonnelStats = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const token = localStorage.getItem("auth-token");

      const response = await fetch("/api/personnel/stats", {
        headers: {
          "Authorization": "Bearer " + token,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Erreur ${response.status}`);
      }

      const data = await response.json();
      setStats(data);
    } catch (err) {
      console.error("Erreur chargement stats personnel:", err);
      setError("Impossible de charger les statistiques");
    } finally {
      setIsLoading(false);
    }
  };

  const getColorClasses = (color: StatCard["color"]) => {
    const colorMap: Record<StatCard["color"], { bg: string; text: string }> = {
      blue: { bg: "bg-blue-50", text: "text-blue-600" },
      green: { bg: "bg-green-50", text: "text-green-600" },
      red: { bg: "bg-red-50", text: "text-red-600" },
      purple: { bg: "bg-purple-50", text: "text-purple-600" },
      orange: { bg: "bg-orange-50", text: "text-orange-600" },
    };
    return colorMap[color];
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {[...Array(5)].map((_, i) => (
          <div
            key={i}
            className="bg-white rounded-2xl border border-gray-200 p-6 animate-pulse"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="h-4 bg-gray-200 rounded w-20 mb-2"></div>
                <div className="h-8 bg-gray-200 rounded w-12"></div>
              </div>
              <div className="w-12 h-12 bg-gray-200 rounded-xl"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-6 text-center">
        <div className="text-red-500 mb-2">❌ {error}</div>
        <button
          onClick={loadPersonnelStats}
          className="text-blue-600 hover:text-blue-700 text-sm font-medium"
        >
          Réessayer
        </button>
      </div>
    );
  }

  const statCards: StatCard[] = stats
    ? [
        {
          label: "Total Personnel",
          value: stats.total,
          icon: Users,
          color: "blue",
        },
        {
          label: "Comptes Actifs",
          value: stats.actifs,
          icon: UserCheck,
          color: "green",
        },
        {
          label: "Comptes Inactifs",
          value: stats.inactifs,
          icon: UserX,
          color: "red",
        },
        {
          label: "Conseillers",
          value: stats.conseillers,
          icon: Building,
          color: "purple",
        },
        {
          label: "Chargés d'Études",
          value: stats.chargesEtudes,
          icon: Users,
          color: "orange",
        },
      ]
    : [];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
      {statCards.map((card) => {
        const Icon = card.icon;
        const colorClasses = getColorClasses(card.color);

        return (
          <div
            key={card.label}
            className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow duration-200"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  {card.label}
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {card.value}
                </p>
              </div>
              <div
                className={`p-3 rounded-xl ${colorClasses.bg} ${colorClasses.text}`}
              >
                <Icon className="w-6 h-6" />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
