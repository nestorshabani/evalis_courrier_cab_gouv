//src/app/dashboard/directeur-cabinet/personnel/components/quick-stats-grid.tsx
"use client";

import { useState, useEffect } from "react";
import {
  Users,
  UserCheck,
  UserX,
  Building,
  BarChart3,
  Clock,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface StatsData {
  total: number;
  actifs: number;
  inactifs: number;
  parRole: {
    CONSEILLER: number;
    CHARGE_ETUDES: number;
    AGENT_RECEPTION: number;
  };
}

interface StatCard {
  label: string;
  value: number;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  bgColor: string;
  iconColor: string;
  textColor: string;
  borderColor: string;
  suffix?: string;
}

export default function QuickStatsGrid() {
  const [stats, setStats] = useState<StatsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const chargerStats = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const token = localStorage.getItem("auth-token");

        // ✅ UTILISATION DE LA NOUVELLE API COHÉRENTE
        const response = await fetch("/api/personnel", {
          headers: {
            Authorization: "Bearer " + token,
          },
        });

        if (!response.ok) {
          throw new Error("Erreur lors du chargement des statistiques");
        }

        const result = await response.json();

        if (result.success && result.stats) {
          setStats(result.stats);
        } else {
          throw new Error(
            result.error || "Données statistiques non disponibles"
          );
        }
      } catch (error) {
        console.error("Erreur chargement stats personnel:", error);
        setError("Impossible de charger les statistiques");
        // ❌ PLUS DE DONNÉES MOCKÉES - Tout doit être dynamique
      } finally {
        setIsLoading(false);
      }
    };

    chargerStats();
  }, []);

  const formatRole = (role: string): string => {
    const roleMap: Record<string, string> = {
      SUPER_ADMIN: "Super Admin",
      DIRECTEUR_CABINET: "Directeur Cabinet",
      MINISTRE_FINANCES: "Ministre Finances",
      CONSEILLER: "Conseiller",
      CHARGE_ETUDES: "Chargé d'Études",
      AGENT_RECEPTION: "Agent Réception",
    };
    return roleMap[role] || role;
  };

  // ✅ CALCUL DYNAMIQUE DES STATS
  const tauxActivation = stats
    ? Math.round((stats.actifs / stats.total) * 100)
    : 0;

  const statCards: StatCard[] = [
    {
      label: "Total Équipe",
      value: stats?.total || 0,
      description: "Membres du cabinet",
      icon: Users,
      bgColor: "bg-blue-50 dark:bg-blue-950/30",
      iconColor: "text-blue-600 dark:text-blue-400",
      textColor: "text-gray-900 dark:text-white",
      borderColor: "border-blue-200 dark:border-blue-800",
    },
    {
      label: "Personnel Actif",
      value: stats?.actifs || 0,
      description: `${tauxActivation}% d'activation`,
      icon: UserCheck,
      bgColor: "bg-green-50 dark:bg-green-950/30",
      iconColor: "text-green-600 dark:text-green-400",
      textColor: "text-gray-900 dark:text-white",
      borderColor: "border-green-200 dark:border-green-800",
    },
    {
      label: "Personnel Inactif",
      value: stats?.inactifs || 0,
      description: "Comptes désactivés",
      icon: UserX,
      bgColor: "bg-orange-50 dark:bg-orange-950/30",
      iconColor: "text-orange-600 dark:text-orange-400",
      textColor: "text-gray-900 dark:text-white",
      borderColor: "border-orange-200 dark:border-orange-800",
    },
    {
      label: "Taux Activation",
      value: tauxActivation,
      description: "Performance équipe",
      icon: TrendingUp,
      bgColor: "bg-purple-50 dark:bg-purple-950/30",
      iconColor: "text-purple-600 dark:text-purple-400",
      textColor: "text-gray-900 dark:text-white",
      borderColor: "border-purple-200 dark:border-purple-800",
      suffix: "%",
    },
  ];

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-1">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className={cn(
              "min-h-[100px] rounded-xl border bg-gray-100 dark:bg-gray-800/30 border-gray-200 dark:border-gray-700 p-4 animate-pulse"
            )}
          >
            <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded mb-2 w-3/4"></div>
            <div className="h-6 bg-gray-300 dark:bg-gray-600 rounded w-1/2 mb-2"></div>
            <div className="h-3 bg-gray-300 dark:bg-gray-600 rounded w-2/3"></div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-xl p-4 text-center">
        <p className="text-red-700 dark:text-red-400 text-sm">{error}</p>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="bg-yellow-50 dark:bg-yellow-950/30 border border-yellow-200 dark:border-yellow-800 rounded-xl p-4 text-center">
        <p className="text-yellow-700 dark:text-yellow-400 text-sm">
          Aucune donnée statistique disponible
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Cartes de statistiques principales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-1">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className={cn(
                "group relative flex flex-col items-center p-4 rounded-xl border transition-all duration-200",
                "transform-gpu will-change-auto shadow-sm",
                stat.bgColor,
                stat.borderColor,
                stat.textColor,
                "min-h-[100px] w-full"
              )}
            >
              {/* Icône */}
              <div className="relative mb-2 flex-shrink-0">
                <Icon
                  className={cn(
                    "w-6 h-6 transition-transform duration-200",
                    stat.iconColor
                  )}
                />
              </div>

              {/* Contenu texte */}
              <div className="text-center space-y-0.5 flex-1 flex flex-col justify-center w-full">
                <span className="font-semibold text-[13px] leading-tight block tracking-tight">
                  {stat.label}
                </span>
                <span className="text-lg font-bold leading-tight block">
                  {stat.value}
                  {stat.suffix}
                </span>
                <span className="text-[11px] opacity-70 leading-tight block">
                  {stat.description}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Statistiques détaillées */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 p-1">
        {/* Répartition par Rôle */}
        <div
          className={cn(
            "group relative flex flex-col p-4 rounded-xl border transition-all duration-200",
            "transform-gpu will-change-auto shadow-sm min-h-[200px] w-full",
            "bg-white dark:bg-gray-800/30 border-gray-200 dark:border-gray-700"
          )}
        >
          <div className="flex items-center space-x-2 mb-4">
            <BarChart3 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <span className="font-semibold text-[13px] text-gray-900 dark:text-white">
              Répartition par Rôle
            </span>
          </div>
          <div className="space-y-2 flex-1">
            {Object.entries(stats.parRole).map(([role, count]) => (
              <div
                key={role}
                className="flex items-center justify-between text-[12px]"
              >
                <span className="text-gray-600 dark:text-gray-300">
                  {formatRole(role)}
                </span>
                <div className="flex items-center space-x-2">
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {count}
                  </span>
                  <span className="text-[11px] text-gray-400">
                    ({Math.round((count / stats.total) * 100)}%)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Note sur les coordinations */}
        <div
          className={cn(
            "group relative flex flex-col p-4 rounded-xl border transition-all duration-200",
            "transform-gpu will-change-auto shadow-sm min-h-[200px] w-full",
            "bg-white dark:bg-gray-800/30 border-gray-200 dark:border-gray-700"
          )}
        >
          <div className="flex items-center space-x-2 mb-4">
            <Building className="w-5 h-5 text-green-600 dark:text-green-400" />
            <span className="font-semibold text-[13px] text-gray-900 dark:text-white">
              Informations Coordinations
            </span>
          </div>
          <div className="flex-1 flex items-center justify-center">
            <p className="text-gray-500 dark:text-gray-400 text-sm text-center">
              Les statistiques par coordination sont disponibles
              <br />
              dans la vue détaillée des coordinations
            </p>
          </div>
        </div>
      </div>

      {/* Pied de page avec horodatage */}
      <div className="flex items-center justify-end text-[11px] text-gray-500 dark:text-gray-400 px-1">
        <Clock className="w-3 h-3 mr-1" />
        <span>Dernière mise à jour: {new Date().toLocaleString("fr-FR")}</span>
      </div>
    </div>
  );
}
