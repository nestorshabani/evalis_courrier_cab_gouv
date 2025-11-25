// src/app/dashboard/ministre-finances/components/sidebar.tsx
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  FileText,
  CheckCircle,
  Settings,
  LogOut,
  User,
  TrendingUp,
  DollarSign,
  Building,
  Clock,
  Shield,
  Bell,
} from "lucide-react";
import { cn, formatUserRole } from "@/lib/utils";

interface User {
  id: string;
  nom: string;
  prenom?: string | null;
  email: string;
  role: string;
  coordinationId?: string | null;
}

interface SidebarProps {
  user: User;
  onClose?: () => void;
}

interface NavigationItem {
  name: string;
  href?: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: string[];
  badge?: number;
  children?: NavigationItem[];
}

export default function MinistreFinancesSidebar({
  user,
  onClose,
}: SidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [expandedMenus, setExpandedMenus] = useState<string[]>([]);
  const [dossiersEnAttente, setDossiersEnAttente] = useState(0);
  const pathname = usePathname();
  const router = useRouter();

  // 🔄 DYNAMIQUE : Récupérer le nombre de dossiers en attente
  useEffect(() => {
    const fetchDossiersEnAttente = async () => {
      try {
        const token = localStorage.getItem("auth-token");
        const response = await fetch("/api/dossiers/en-validation/count", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success) {
            setDossiersEnAttente(data.count || 0);
          }
        }
      } catch (error) {
        console.error("Erreur chargement dossiers en attente:", error);
      }
    };

    fetchDossiersEnAttente();

    // Recharger toutes les 30 secondes
    const interval = setInterval(fetchDossiersEnAttente, 30000);
    return () => clearInterval(interval);
  }, []);

  // Navigation SPÉCIFIQUE au ministre des finances selon ses permissions
  const navigationItems: NavigationItem[] = [
    {
      name: "Tableau de Bord",
      href: "/dashboard/ministre-finances",
      icon: LayoutDashboard,
      roles: ["MINISTRE_FINANCES"],
    },
    {
      name: "Validation des Dossiers",
      icon: CheckCircle,
      roles: ["MINISTRE_FINANCES"],
      children: [
        {
          name: "En Attente de Validation",
          href: "/dashboard/ministre-finances/dossiers-validation",
          icon: Clock,
          roles: ["MINISTRE_FINANCES"],
          badge: dossiersEnAttente, // 🔄 DYNAMIQUE
        },
        {
          name: "Dossiers Validés",
          href: "/dashboard/ministre-finances/dossiers-validation/valides",
          icon: CheckCircle,
          roles: ["MINISTRE_FINANCES"],
        },
        {
          name: "Historique des Validations",
          href: "/dashboard/ministre-finances/dossiers-validation/historique",
          icon: FileText,
          roles: ["MINISTRE_FINANCES"],
        },
      ],
    },
    {
      name: "Rapports Financiers",
      icon: DollarSign,
      roles: ["MINISTRE_FINANCES"],
      children: [
        {
          name: "Rapports Sectoriels",
          href: "/dashboard/ministre-finances/rapports-sectoriels",
          icon: BarChart3,
          roles: ["MINISTRE_FINANCES"],
        },
        {
          name: "Indicateurs Budget",
          href: "/dashboard/ministre-finances/rapports-sectoriels/budget",
          icon: TrendingUp,
          roles: ["MINISTRE_FINANCES"],
        },
        {
          name: "Performance Financière",
          href: "/dashboard/ministre-finances/rapports-sectoriels/performance",
          icon: TrendingUp,
          roles: ["MINISTRE_FINANCES"],
        },
      ],
    },
    {
      name: "Ma Coordination",
      icon: Building,
      roles: ["MINISTRE_FINANCES"],
      children: [
        {
          name: "Vue d'Ensemble",
          href: "/dashboard/ministre-finances/coordination",
          icon: Building,
          roles: ["MINISTRE_FINANCES"],
        },
        {
          name: "Équipe Finances",
          href: "/dashboard/ministre-finances/coordination/equipe",
          icon: User,
          roles: ["MINISTRE_FINANCES"],
        },
        {
          name: "Indicateurs Coordination",
          href: "/dashboard/ministre-finances/coordination/indicateurs",
          icon: BarChart3,
          roles: ["MINISTRE_FINANCES"],
        },
      ],
    },
    {
      name: "Tableaux de Bord",
      icon: TrendingUp,
      roles: ["MINISTRE_FINANCES"],
      children: [
        {
          name: "Vue Stratégique",
          href: "/dashboard/ministre-finances/tableaux-bord",
          icon: LayoutDashboard,
          roles: ["MINISTRE_FINANCES"],
        },
        {
          name: "Alertes Budget",
          href: "/dashboard/ministre-finances/tableaux-bord/alertes",
          icon: Bell,
          roles: ["MINISTRE_FINANCES"],
        },
        {
          name: "Suivi des Délais",
          href: "/dashboard/ministre-finances/tableaux-bord/delais",
          icon: Clock,
          roles: ["MINISTRE_FINANCES"],
        },
      ],
    },
    {
      name: "Audit Financier",
      href: "/dashboard/ministre-finances/audit",
      icon: Shield,
      roles: ["MINISTRE_FINANCES"],
    },
  ];

  const filteredNavigation = navigationItems.filter((item) =>
    item.roles.includes(user.role)
  );

  const isActive = (href: string) => {
    if (!href) return false;
    if (href === "/dashboard/ministre-finances") {
      return pathname === "/dashboard/ministre-finances";
    }
    return pathname.startsWith(href);
  };

  const toggleMenu = (menuName: string) => {
    setExpandedMenus((prev) =>
      prev.includes(menuName)
        ? prev.filter((item) => item !== menuName)
        : [...prev, menuName]
    );
  };

  const isMenuExpanded = (menuName: string) => {
    return expandedMenus.includes(menuName);
  };

  const handleLogout = async () => {
    try {
      const token = localStorage.getItem("auth-token");
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });
      localStorage.clear();
      window.location.href = "/login?logout=success";
    } catch (error) {
      console.error("Erreur lors de la déconnexion:", error);
      localStorage.clear();
      window.location.href = "/login";
    }
  };

  const handleNavigation = (href?: string) => {
    if (href) {
      router.push(href);
      // Fermer le sidebar sur mobile après navigation
      if (onClose && window.innerWidth < 1024) {
        onClose();
      }
    }
  };

  const renderNavigationItem = (item: NavigationItem, level = 0) => {
    const Icon = item.icon;
    const hasChildren = item.children && item.children.length > 0;
    const isExpanded = isMenuExpanded(item.name);
    const isItemActive = item.href ? isActive(item.href) : false;
    const hasActiveChild = item.children?.some(
      (child) => child.href && isActive(child.href)
    );

    const itemContent = (
      <div
        className={cn(
          "flex items-center justify-between px-3 py-3 text-sm font-medium rounded-xl transition-all duration-200 group cursor-pointer border border-transparent",
          (isItemActive || hasActiveChild) && !hasChildren
            ? "bg-green-50 text-green-700 border-green-200 shadow-sm"
            : "text-gray-700 hover:bg-gray-50 hover:text-gray-900 hover:border-gray-200",
          level > 0 && "ml-3"
        )}
        onClick={() => {
          if (hasChildren) {
            toggleMenu(item.name);
          } else {
            handleNavigation(item.href);
          }
        }}
      >
        <div className="flex items-center space-x-3 flex-1 min-w-0">
          <Icon
            className={cn(
              "flex-shrink-0 transition-colors",
              isCollapsed ? "w-5 h-5" : "w-5 h-5",
              (isItemActive || hasActiveChild) && !hasChildren
                ? "text-green-600"
                : "text-gray-400 group-hover:text-gray-600"
            )}
          />

          {!isCollapsed && (
            <>
              <span className="flex-1 text-left truncate">{item.name}</span>

              {item.badge !== undefined && item.badge > 0 && (
                <span
                  className={cn(
                    "px-2 py-1 text-xs rounded-full font-semibold min-w-6 text-center",
                    isItemActive || hasActiveChild
                      ? "bg-green-100 text-green-700"
                      : "bg-red-100 text-red-700"
                  )}
                >
                  {item.badge > 99 ? "99+" : item.badge}
                </span>
              )}

              {hasChildren && (
                <ChevronDown
                  className={cn(
                    "w-4 h-4 text-gray-400 transition-transform duration-200 flex-shrink-0",
                    isExpanded && "transform rotate-180"
                  )}
                />
              )}
            </>
          )}
        </div>
      </div>
    );

    return (
      <div key={item.name}>
        {item.href && !hasChildren ? (
          <Link href={item.href} className="block">
            {itemContent}
          </Link>
        ) : (
          itemContent
        )}

        {!isCollapsed && hasChildren && isExpanded && (
          <div className="mt-1 space-y-1">
            {item.children
              ?.filter((child) => child.roles.includes(user.role))
              .map((child) => renderNavigationItem(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className={cn(
        "flex flex-col bg-white border-r border-gray-100 transition-all duration-300 h-full shadow-sm lg:w-80",
        isCollapsed ? "w-20" : "w-80"
      )}
    >
      {/* En-tête Sidebar */}
      <div className="flex items-center justify-between p-6 border-b border-gray-100">
        {!isCollapsed && (
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-green-600 to-green-800 rounded-xl flex items-center justify-center shadow-lg">
              <DollarSign className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">
                Ministre des Finances
              </h1>
              <p className="text-sm text-gray-500 font-medium">
                Coordination Finances
              </p>
            </div>
          </div>
        )}

        {isCollapsed && (
          <div className="w-10 h-10 bg-gradient-to-br from-green-600 to-green-800 rounded-xl flex items-center justify-center shadow-lg mx-auto">
            <DollarSign className="w-5 h-5 text-white" />
          </div>
        )}

        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-2 rounded-lg hover:bg-gray-50 transition-colors border border-gray-200 hidden lg:block"
        >
          {isCollapsed ? (
            <ChevronRight className="w-4 h-4 text-gray-600" />
          ) : (
            <ChevronLeft className="w-4 h-4 text-gray-600" />
          )}
        </button>

        {/* Bouton fermer mobile */}
        {onClose && (
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-50 transition-colors border border-gray-200 lg:hidden"
          >
            <ChevronLeft className="w-4 h-4 text-gray-600" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
        {filteredNavigation.map((item) => renderNavigationItem(item))}
      </nav>

      {/* Pied de sidebar */}
      <div className="p-4 border-t border-gray-100 space-y-3">
        {!isCollapsed ? (
          <>
            <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-xl">
              <div className="w-10 h-10 bg-gradient-to-br from-green-600 to-green-800 rounded-full flex items-center justify-center shadow-md">
                <span className="text-sm font-semibold text-white">
                  {user.prenom?.charAt(0).toUpperCase() ||
                    user.nom.charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900 truncate">
                  {user.prenom ? `${user.prenom} ${user.nom}` : user.nom}
                </p>
                <p className="text-xs text-gray-500 truncate">
                  {formatUserRole(user.role)}
                </p>
              </div>
            </div>

            <div className="flex space-x-2">
              <button
                onClick={() =>
                  handleNavigation(
                    "/dashboard/ministre-finances/mon-profil/editer"
                  )
                }
                className="flex-1 flex items-center justify-center p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-lg transition-colors"
                title="Profil"
              >
                <User className="w-4 h-4" />
              </button>
              <button
                onClick={() =>
                  handleNavigation("/dashboard/ministre-finances/parametres")
                }
                className="flex-1 flex items-center justify-center p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-lg transition-colors"
                title="Paramètres"
              >
                <Settings className="w-4 h-4" />
              </button>
              <button
                onClick={handleLogout}
                className="flex-1 flex items-center justify-center p-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                title="Déconnexion"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center space-y-2">
            <div className="w-10 h-10 bg-gradient-to-br from-green-600 to-green-800 rounded-full flex items-center justify-center shadow-md">
              <span className="text-sm font-semibold text-white">
                {user.prenom?.charAt(0).toUpperCase() ||
                  user.nom.charAt(0).toUpperCase()}
              </span>
            </div>
            <button
              onClick={() =>
                handleNavigation(
                  "/dashboard/ministre-finances/mon-profil/editer"
                )
              }
              className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-lg transition-colors"
              title="Profil"
            >
              <User className="w-4 h-4" />
            </button>
            <button
              onClick={() =>
                handleNavigation("/dashboard/ministre-finances/parametres")
              }
              className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-lg transition-colors"
              title="Paramètres"
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              onClick={handleLogout}
              className="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
              title="Déconnexion"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
