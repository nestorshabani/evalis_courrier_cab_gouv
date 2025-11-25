// src/app/dashboard/components/quick-actions-grid.tsx
"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect, useCallback } from "react";
import {
  Plus,
  UserPlus,
  Calendar,
  Building,
  Mail,
  Users,
  FolderOpen,
  TrendingUp,
  Shield,
} from "lucide-react";
import { RoleUtilisateur } from "@prisma/client";
import { cn } from "@/lib/utils";
import { useApi } from "@/hooks/useApi";

interface MesDossiersCountResponse {
  success?: boolean;
  count: number;
  retardCount: number;
  data?: {
    count: number;
    retardCount: number;
  };
}

interface CourriersCountResponse {
  success?: boolean;
  count: number;
  data?: {
    count: number;
  };
}

interface QuickActionsGridProps {
  user: {
    id: string;
    nom: string;
    prenom?: string | null;
    email: string;
    role: RoleUtilisateur;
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
  roles: RoleUtilisateur[];
  badgeCount?: number;
}

export default function QuickActionsGrid({ user }: QuickActionsGridProps) {
  const router = useRouter();
  const [stats, setStats] = useState({
    mesDossiersCount: 0,
    courriersEnAttente: 0,
    dossiersEnRetard: 0,
  });
  const [clickedAction, setClickedAction] = useState<string | null>(null);
  const { get } = useApi();

  const loadActionStats = useCallback(async () => {
    try {
      const mesDossiersResult = (await get(
        "/api/dossiers/mes-dossiers/count"
      )) as unknown as MesDossiersCountResponse;

      let mesDossiersCount = 0;
      let dossiersEnRetard = 0;

      if (mesDossiersResult?.success && mesDossiersResult.data) {
        mesDossiersCount = mesDossiersResult.data.count || 0;
        dossiersEnRetard = mesDossiersResult.data.retardCount || 0;
      } else if (mesDossiersResult?.count !== undefined) {
        mesDossiersCount = mesDossiersResult.count;
        dossiersEnRetard = mesDossiersResult.retardCount || 0;
      }

      const courriersResult = (await get(
        "/api/courriers/en-attente/count"
      )) as unknown as CourriersCountResponse;

      let courriersEnAttente = 0;

      if (courriersResult?.success && courriersResult.data) {
        courriersEnAttente = courriersResult.data.count || 0;
      } else if (courriersResult?.count !== undefined) {
        courriersEnAttente = courriersResult.count;
      }

      setStats({
        mesDossiersCount,
        courriersEnAttente,
        dossiersEnRetard,
      });
    } catch (error) {
      console.error("Erreur chargement stats actions:", error);
    }
  }, [get]);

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

  const quickActions: QuickAction[] = [
    {
      label: "Nouveau Dossier",
      description: "Créer un nouveau dossier administratif",
      icon: Plus,
      href: "/dashboard/dossiers/nouveau",
      bgColor: "bg-blue-50 dark:bg-blue-950/30",
      iconColor: "text-blue-600 dark:text-blue-400",
      textColor: "text-gray-900 dark:text-white",
      borderColor: "border-blue-200 dark:border-blue-800",
      badgeColor: "bg-blue-500 text-white",
      roles: [
        RoleUtilisateur.SUPER_ADMIN,
        RoleUtilisateur.DIRECTEUR_CABINET,
        RoleUtilisateur.AGENT_RECEPTION,
      ],
    },
    {
      label: "Mes Dossiers",
      description: "Voir mes dossiers assignés",
      icon: FolderOpen,
      href: "/dashboard/mes-dossiers",
      bgColor: "bg-indigo-50 dark:bg-indigo-950/30",
      iconColor: "text-indigo-600 dark:text-indigo-400",
      textColor: "text-gray-900 dark:text-white",
      borderColor: "border-indigo-200 dark:border-indigo-800",
      badgeColor: "bg-indigo-500 text-white",
      roles: [
        RoleUtilisateur.SUPER_ADMIN,
        RoleUtilisateur.DIRECTEUR_CABINET,
        RoleUtilisateur.MINISTRE_FINANCES,
        RoleUtilisateur.CONSEILLER,
        RoleUtilisateur.CHARGE_ETUDES,
      ],
      badgeCount: stats.mesDossiersCount,
    },
    {
      label: "Réception Courriers",
      description: "Enregistrer de nouveaux courriers",
      icon: Mail,
      href: "/dashboard/courriers/reception",
      bgColor: "bg-cyan-50 dark:bg-cyan-950/30",
      iconColor: "text-cyan-600 dark:text-cyan-400",
      textColor: "text-gray-900 dark:text-white",
      borderColor: "border-cyan-200 dark:border-cyan-800",
      badgeColor: "bg-cyan-500 text-white",
      roles: [
        RoleUtilisateur.SUPER_ADMIN,
        RoleUtilisateur.DIRECTEUR_CABINET,
        RoleUtilisateur.AGENT_RECEPTION,
      ],
      badgeCount: stats.courriersEnAttente,
    },
    {
      label: "Calendrier",
      description: "Voir le calendrier des échéances",
      icon: Calendar,
      href: "/dashboard/calendrier",
      bgColor: "bg-purple-50 dark:bg-purple-950/30",
      iconColor: "text-purple-600 dark:text-purple-400",
      textColor: "text-gray-900 dark:text-white",
      borderColor: "border-purple-200 dark:border-purple-800",
      badgeColor: "bg-purple-500 text-white",
      roles: [
        RoleUtilisateur.SUPER_ADMIN,
        RoleUtilisateur.DIRECTEUR_CABINET,
        RoleUtilisateur.MINISTRE_FINANCES,
        RoleUtilisateur.CONSEILLER,
      ],
    },
    {
      label: "Rapport Instantané",
      description: "Générer un rapport d'activité rapide",
      icon: TrendingUp,
      href: "/dashboard/rapports/instantane",
      bgColor: "bg-orange-50 dark:bg-orange-950/30",
      iconColor: "text-orange-600 dark:text-orange-400",
      textColor: "text-gray-900 dark:text-white",
      borderColor: "border-orange-200 dark:border-orange-800",
      badgeColor: "bg-orange-500 text-white",
      roles: [
        RoleUtilisateur.SUPER_ADMIN,
        RoleUtilisateur.DIRECTEUR_CABINET,
        RoleUtilisateur.MINISTRE_FINANCES,
      ],
    },
    {
      label: "Nouvel Utilisateur",
      description: "Ajouter un nouveau membre du personnel",
      icon: UserPlus,
      href: "/dashboard/personnel/nouveau",
      bgColor: "bg-green-50 dark:bg-green-950/30",
      iconColor: "text-green-600 dark:text-green-400",
      textColor: "text-gray-900 dark:text-white",
      borderColor: "border-green-200 dark:border-green-800",
      badgeColor: "bg-green-500 text-white",
      roles: [RoleUtilisateur.SUPER_ADMIN],
    },
    {
      label: "Coordonnations",
      description: "Gérer les coordinations",
      icon: Building,
      href: "/dashboard/coordonnations",
      bgColor: "bg-gray-50 dark:bg-gray-800/30",
      iconColor: "text-gray-600 dark:text-gray-400",
      textColor: "text-gray-900 dark:text-white",
      borderColor: "border-gray-200 dark:border-gray-700",
      badgeColor: "bg-gray-500 text-white",
      roles: [RoleUtilisateur.SUPER_ADMIN, RoleUtilisateur.DIRECTEUR_CABINET],
    },
    {
      label: "Performance Équipe",
      description: "Analyser les performances du personnel",
      icon: Users,
      href: "/dashboard/personnel/performance",
      bgColor: "bg-pink-50 dark:bg-pink-950/30",
      iconColor: "text-pink-600 dark:text-pink-400",
      textColor: "text-gray-900 dark:text-white",
      borderColor: "border-pink-200 dark:border-pink-800",
      badgeColor: "bg-pink-500 text-white",
      roles: [RoleUtilisateur.SUPER_ADMIN, RoleUtilisateur.DIRECTEUR_CABINET],
    },
    {
      label: "Audit & Sécurité",
      description: "Consulter les journaux de sécurité",
      icon: Shield,
      href: "/dashboard/audit",
      bgColor: "bg-red-50 dark:bg-red-950/30",
      iconColor: "text-red-600 dark:text-red-400",
      textColor: "text-gray-900 dark:text-white",
      borderColor: "border-red-200 dark:border-red-800",
      badgeColor: "bg-red-500 text-white",
      roles: [RoleUtilisateur.SUPER_ADMIN],
    },
  ];

  const userActions = quickActions.filter((action) =>
    action.roles.includes(user.role)
  );

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3 p-1">
      {userActions.map((action) => {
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
              <Icon className={cn(
                "w-6 h-6 transition-transform duration-200",
                action.iconColor,
                isClicked ? "scale-90" : "group-hover:scale-110"
              )} />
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
                <div className={cn("w-3 h-3 border-2 border-t-transparent rounded-full animate-spin", action.iconColor)} />
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}