// src/app/dashboard/directeur-cabinet/dossiers/components/quick-actions-grid.tsx

"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect, useCallback } from "react";
import {
  Users,
  Calendar,
  Building,
  FolderOpen,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface DossierApi {
  id: string;
  delaiDepuisReception: number;
}

interface ApiResponse {
  dossiers?: DossierApi[];
}

interface QuickActionsGridProps {
  _user?: {
    id: string;
    nom: string;
    prenom?: string | null;
    email: string;
    role: string;
    coordinationId?: string | null;
  };
}

interface QuickAction {
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  href: string;
  bgColor: string;
  iconColor: string;
  textColor: string;
  borderColor: string;
  badgeColor: string;
  badgeCount?: number;
}

export default function QuickActionsGrid({ _user }: QuickActionsGridProps) {
  const router = useRouter();
  const [stats, setStats] = useState({
    dossiersEnAttente: 0,
    dossiersEnValidation: 0,
    dossiersEnRetard: 0,
  });
  const [clickedAction, setClickedAction] = useState<string | null>(null);

  const loadActionStats = useCallback(async () => {
    try {
      const token = localStorage.getItem("auth-token");

      if (!token) {
        return;
      }

      const headers = {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      };

      // Charger les dossiers en attente d'attribution
      const dossiersAttenteResponse = await fetch("/api/dossiers/en-attente", {
        headers,
      });

      const dossiersAttenteData: ApiResponse = dossiersAttenteResponse.ok
        ? await dossiersAttenteResponse.json()
        : { dossiers: [] };

      // Charger les dossiers en attente de validation
      const dossiersValidationResponse = await fetch(
        "/api/dossiers/en-validation",
        { headers }
      );

      const dossiersValidationData: ApiResponse = dossiersValidationResponse.ok
        ? await dossiersValidationResponse.json()
        : { dossiers: [] };

      const dossiersEnRetard = (dossiersAttenteData.dossiers || []).filter(
        (dossier: DossierApi) => dossier.delaiDepuisReception > 3
      ).length;

      setStats({
        dossiersEnAttente: dossiersAttenteData.dossiers?.length || 0,
        dossiersEnValidation: dossiersValidationData.dossiers?.length || 0,
        dossiersEnRetard,
      });
    } catch (error) {
      console.error("Erreur chargement stats actions DC:", error);
    }
  }, []);

  useEffect(() => {
    loadActionStats();
  }, [loadActionStats]);

  const handleActionClick = (action: QuickAction) => {
    if (clickedAction === action.label) return;

    setClickedAction(action.label);

    setTimeout(() => {
      router.push(action.href);
      setTimeout(() => setClickedAction(null), 1000);
    }, 150);
  };

  // ACTIONS SPÉCIFIQUES DIRECTEUR CABINET
  const quickActions: QuickAction[] = [
    {
      label: "Dossiers en Attente",
      description: "Attribuer les dossiers non assignés",
      icon: Clock,
      href: "/dashboard/directeur-cabinet/dossiers/en-attente",
      bgColor: "bg-yellow-50 dark:bg-yellow-950/30",
      iconColor: "text-yellow-600 dark:text-yellow-400",
      textColor: "text-gray-900 dark:text-white",
      borderColor: "border-yellow-200 dark:border-yellow-800",
      badgeColor: "bg-yellow-500 text-white",
      badgeCount: stats.dossiersEnAttente,
    },
    {
      label: "Validation Dossiers",
      description: "Valider ou rejeter les dossiers soumis",
      icon: CheckCircle,
      href: "/dashboard/directeur-cabinet/dossiers/validation",
      bgColor: "bg-green-50 dark:bg-green-950/30",
      iconColor: "text-green-600 dark:text-green-400",
      textColor: "text-gray-900 dark:text-white",
      borderColor: "border-green-200 dark:border-green-800",
      badgeColor: "bg-green-500 text-white",
      badgeCount: stats.dossiersEnValidation,
    },
    {
      label: "Supervision Équipes",
      description: "Superviser le travail des équipes",
      icon: Users,
      href: "/dashboard/directeur-cabinet/supervision",
      bgColor: "bg-blue-50 dark:bg-blue-950/30",
      iconColor: "text-blue-600 dark:text-blue-400",
      textColor: "text-gray-900 dark:text-white",
      borderColor: "border-blue-200 dark:border-blue-800",
      badgeColor: "bg-blue-500 text-white",
    },
    {
      label: "Rapports Performance",
      description: "Analyser les performances globales",
      icon: TrendingUp,
      href: "/dashboard/directeur-cabinet/rapports",
      bgColor: "bg-purple-50 dark:bg-purple-950/30",
      iconColor: "text-purple-600 dark:text-purple-400",
      textColor: "text-gray-900 dark:text-white",
      borderColor: "border-purple-200 dark:border-purple-800",
      badgeColor: "bg-purple-500 text-white",
    },
    {
      label: "Gestion Coordinations",
      description: "Gérer les départements et responsables",
      icon: Building,
      href: "/dashboard/directeur-cabinet/coordonnations",
      bgColor: "bg-indigo-50 dark:bg-indigo-950/30",
      iconColor: "text-indigo-600 dark:text-indigo-400",
      textColor: "text-gray-900 dark:text-white",
      borderColor: "border-indigo-200 dark:border-indigo-800",
      badgeColor: "bg-indigo-500 text-white",
    },
    {
      label: "Dossiers en Retard",
      description: "Suivre les dossiers dépassant les délais",
      icon: AlertTriangle,
      href: "/dashboard/directeur-cabinet/dossiers?filtre=retard",
      bgColor: "bg-red-50 dark:bg-red-950/30",
      iconColor: "text-red-600 dark:text-red-400",
      textColor: "text-gray-900 dark:text-white",
      borderColor: "border-red-200 dark:border-red-800",
      badgeColor: "bg-red-500 text-white",
      badgeCount: stats.dossiersEnRetard,
    },
    {
      label: "Vue Ensemble Dossiers",
      description: "Tous les dossiers du cabinet",
      icon: FolderOpen,
      href: "/dashboard/directeur-cabinet/dossiers",
      bgColor: "bg-gray-50 dark:bg-gray-800/30",
      iconColor: "text-gray-600 dark:text-gray-400",
      textColor: "text-gray-900 dark:text-white",
      borderColor: "border-gray-200 dark:border-gray-700",
      badgeColor: "bg-gray-500 text-white",
    },
    {
      label: "Calendrier des Échéances",
      description: "Suivi des délais et échéances",
      icon: Calendar,
      href: "/dashboard/directeur-cabinet/calendrier",
      bgColor: "bg-orange-50 dark:bg-orange-950/30",
      iconColor: "text-orange-600 dark:text-orange-400",
      textColor: "text-gray-900 dark:text-white",
      borderColor: "border-orange-200 dark:border-orange-800",
      badgeColor: "bg-orange-500 text-white",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3 p-1">
      {quickActions.map((action) => {
        const Icon = action.icon;
        const isClicked = clickedAction === action.label;

        return (
          <button
            key={action.label}
            onClick={() => handleActionClick(action)}
            disabled={isClicked}
            className={cn(
              // Base styling - couleurs douces et visibles
              "group relative flex flex-col items-center p-4 rounded-xl border transition-all duration-200",
              "focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500/50",
              "transform-gpu will-change-auto",
              action.bgColor,
              action.borderColor,
              action.textColor,

              // Taille réduite
              "min-h-[100px] w-full",

              // États interactifs
              isClicked
                ? "scale-95 opacity-80 cursor-not-allowed"
                : "hover:scale-[1.02] active:scale-[0.98] hover:shadow-md",

              // Effet de profondeur
              "shadow-sm"
            )}
          >
            {/* Badge de compteur */}
            {action.badgeCount !== undefined && action.badgeCount > 0 && (
              <div
                className={cn(
                  "absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold z-10",
                  action.badgeColor,
                  "transition-all duration-200 shadow-lg",
                  isClicked ? "scale-90" : "group-hover:scale-105"
                )}
              >
                {action.badgeCount > 99 ? "99+" : action.badgeCount}
              </div>
            )}

            {/* Icône avec couleur spécifique */}
            <div className="relative mb-2 flex-shrink-0">
              <Icon
                className={cn(
                  "w-6 h-6 transition-transform duration-200",
                  action.iconColor,
                  isClicked ? "scale-90" : "group-hover:scale-110"
                )}
              />
            </div>

            {/* Contenu texte */}
            <div className="text-center space-y-0.5 flex-1 flex flex-col justify-center w-full">
              <span className="font-semibold text-[13px] leading-tight block tracking-tight">
                {action.label}
              </span>
              <span className="text-[11px] opacity-70 leading-tight block line-clamp-2 px-1">
                {action.description}
              </span>
            </div>

            {/* Indicateur de chargement */}
            {isClicked && (
              <div className="absolute inset-0 bg-white/50 dark:bg-black/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                <div
                  className={cn(
                    "w-3 h-3 border-2 border-t-transparent rounded-full animate-spin",
                    action.iconColor
                  )}
                />
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
