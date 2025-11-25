// src/app/dashboard/components/stat-card.tsx
// Carte de statistique avec tendance - Version cohérente et professionnelle

import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: {
    value: number;
    type: "positive" | "negative" | "neutral";
    period?: string;
  };
  description?: string;
  variant?: "default" | "primary" | "success" | "warning" | "error";
  onClick?: () => void;
  loading?: boolean;
}

export default function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  description,
  variant = "default",
  onClick,
  loading = false,
}: StatCardProps) {
  // Couleurs cohérentes avec notre charte graphique
  const variantConfig = {
    default: {
      bg: "bg-white border-gray-200",
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
      value: "text-gray-900",
      title: "text-gray-600",
    },
    primary: {
      bg: "bg-blue-50 border-blue-200",
      iconBg: "bg-blue-100",
      iconColor: "text-blue-700",
      value: "text-blue-900",
      title: "text-blue-700",
    },
    success: {
      bg: "bg-green-50 border-green-200",
      iconBg: "bg-green-100",
      iconColor: "text-green-700",
      value: "text-green-900",
      title: "text-green-700",
    },
    warning: {
      bg: "bg-orange-50 border-orange-200",
      iconBg: "bg-orange-100",
      iconColor: "text-orange-700",
      value: "text-orange-900",
      title: "text-orange-700",
    },
    error: {
      bg: "bg-red-50 border-red-200",
      iconBg: "bg-red-100",
      iconColor: "text-red-700",
      value: "text-red-900",
      title: "text-red-700",
    },
  };

  const trendConfig = {
    positive: {
      icon: TrendingUp,
      color: "text-green-600",
      bg: "bg-green-100",
    },
    negative: {
      icon: TrendingDown,
      color: "text-red-600",
      bg: "bg-red-100",
    },
    neutral: {
      icon: Minus,
      color: "text-gray-600",
      bg: "bg-gray-100",
    },
  };

  const config = variantConfig[variant];
  const trendData = trend ? trendConfig[trend.type] : null;
  const TrendIcon = trendData?.icon;

  return (
    <div
      onClick={onClick}
      className={cn(
        "relative rounded-2xl border-2 p-6 transition-all duration-300 hover:shadow-lg hover:scale-[1.02]",
        config.bg,
        onClick && "cursor-pointer hover:border-gray-300",
        loading && "opacity-70"
      )}
    >
      <div className="flex items-start justify-between">
        {/* Contenu principal */}
        <div className="flex-1 min-w-0">
          {/* Titre */}
          <p
            className={cn(
              "text-sm font-semibold uppercase tracking-wide mb-2",
              config.title
            )}
          >
            {title}
          </p>

          {/* Valeur */}
          {loading ? (
            <div className="h-8 bg-gray-200 rounded-lg animate-pulse mb-2" />
          ) : (
            <p className={cn("text-3xl font-bold truncate", config.value)}>
              {value}
            </p>
          )}

          {/* Description et tendance */}
          <div className="flex items-center space-x-3 mt-3">
            {trend && TrendIcon && (
              <div
                className={cn(
                  "flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-semibold",
                  trendData.bg,
                  trendData.color
                )}
              >
                <TrendIcon className="w-3 h-3" />
                <span>
                  {trend.type === "positive" && "+"}
                  {trend.value}%
                </span>
                {trend.period && (
                  <span className="text-gray-500 ml-1">vs {trend.period}</span>
                )}
              </div>
            )}

            {description && !loading && (
              <span
                className={cn(
                  "text-sm truncate",
                  variant === "default" ? "text-gray-500" : config.title
                )}
              >
                {description}
              </span>
            )}

            {loading && (
              <div className="h-4 bg-gray-200 rounded animate-pulse w-20" />
            )}
          </div>
        </div>

        {/* Icône */}
        <div className={cn("p-3 rounded-xl flex-shrink-0 ml-4", config.iconBg)}>
          {loading ? (
            <div className="w-6 h-6 bg-gray-300 rounded animate-pulse" />
          ) : (
            <Icon className={cn("w-6 h-6", config.iconColor)} />
          )}
        </div>
      </div>

      {/* Indicateur de chargement pour toute la carte */}
      {loading && (
        <div className="absolute inset-0 bg-white/50 rounded-2xl flex items-center justify-center">
          <div className="animate-spin rounded-full h-6 w-6 border-2 border-blue-600 border-t-transparent" />
        </div>
      )}
    </div>
  );
}
