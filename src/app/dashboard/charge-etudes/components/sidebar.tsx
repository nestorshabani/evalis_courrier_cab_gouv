// src/app/dashboard/charge-etudes/components/sidebar.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  FolderOpen,
  Clock,
  CheckCircle,
  AlertTriangle,
  Brain,
  BarChart3,
  Calendar,
  User,
  Settings,
  LogOut,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { cn, getInitials } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";

interface ChargeEtudesSidebarProps {
  onClose?: () => void;
}

interface NavigationItem {
  name: string;
  href?: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  children?: NavigationItem[];
}

export default function ChargeEtudesSidebar({ onClose }: ChargeEtudesSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useAuth();
  const [expandedMenus, setExpandedMenus] = useState<string[]>(['dossiers']);

  const navigationItems: NavigationItem[] = [
    {
      name: "Tableau de Bord",
      href: "/dashboard/charge-etudes",
      icon: LayoutDashboard,
    },
    {
      name: "Gestion des Dossiers",
      icon: FolderOpen,
      children: [
        {
          name: "Mes Dossiers",
          href: "/dashboard/charge-etudes/mes-dossiers",
          icon: FileText,
        },
        {
          name: "En traitement",
          href: "/dashboard/charge-etudes/mes-dossiers?statut=EN_TRAITEMENT",
          icon: Clock,
        },
        {
          name: "En validation",
          href: "/dashboard/charge-etudes/mes-dossiers?statut=EN_VALIDATION",
          icon: AlertTriangle,
        },
        {
          name: "Validés",
          href: "/dashboard/charge-etudes/mes-dossiers?statut=VALIDE",
          icon: CheckCircle,
        },
      ],
    },
    {
      name: "Études & Analyses",
      icon: Brain,
      children: [
        {
          name: "Documents d'études",
          href: "/dashboard/charge-etudes/documents-etudes",
          icon: FileText,
        },
        {
          name: "Nouvelle étude",
          href: "/dashboard/charge-etudes/documents-etudes/nouvelle",
          icon: Brain,
        },
      ],
    },
    {
      name: "Calendrier",
      href: "/dashboard/charge-etudes/calendrier",
      icon: Calendar,
    },
    {
      name: "Rapports",
      href: "/dashboard/charge-etudes/rapports",
      icon: BarChart3,
    },
  ];

  const isActive = (href: string) => {
    if (!href) return false;
    if (href === "/dashboard/charge-etudes") {
      return pathname === "/dashboard/charge-etudes";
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

  const handleLinkClick = () => {
    if (onClose) {
      onClose();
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
            ? "bg-blue-50 text-blue-700 border-blue-200 shadow-sm"
            : "text-gray-700 hover:bg-gray-50 hover:text-gray-900 hover:border-gray-200",
          level > 0 && "ml-3"
        )}
        onClick={() => {
          if (hasChildren) {
            toggleMenu(item.name);
          } else if (item.href) {
            router.push(item.href);
            handleLinkClick();
          }
        }}
      >
        <div className="flex items-center space-x-3 flex-1 min-w-0">
          <Icon
            className={cn(
              "flex-shrink-0 transition-colors",
              "w-5 h-5",
              (isItemActive || hasActiveChild) && !hasChildren
                ? "text-blue-600"
                : "text-gray-400 group-hover:text-gray-600"
            )}
          />

          <span className="flex-1 text-left truncate">{item.name}</span>

          {item.badge && (
            <span
              className={cn(
                "px-2 py-1 text-xs rounded-full font-semibold min-w-6 text-center",
                isItemActive || hasActiveChild
                  ? "bg-blue-100 text-blue-700"
                  : "bg-gray-100 text-gray-600"
              )}
            >
              {item.badge > 99 ? "99+" : item.badge}
            </span>
          )}

          {hasChildren && (
            isExpanded ? (
              <ChevronDown className="w-4 h-4 text-gray-400 transition-transform duration-200 flex-shrink-0" />
            ) : (
              <ChevronRight className="w-4 h-4 text-gray-400 transition-transform duration-200 flex-shrink-0" />
            )
          )}
        </div>
      </div>
    );

    return (
      <div key={item.name}>
        {item.href && !hasChildren ? (
          <Link href={item.href} onClick={handleLinkClick}>
            {itemContent}
          </Link>
        ) : (
          itemContent
        )}

        {hasChildren && isExpanded && (
          <div className="mt-1 space-y-1">
            {item.children?.map((child) => renderNavigationItem(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col bg-white border-r border-gray-200 h-full w-80 shadow-sm">
      {/* Header */}
      <div className="flex items-center space-x-3 p-6 border-b border-gray-200">
        <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-800 rounded-xl flex items-center justify-center shadow-lg">
          <Brain className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-gray-900">Chargé d'Études</h1>
          <p className="text-sm text-gray-500 font-medium">Cabinet du Gouverneur</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-2">
        {navigationItems.map((item) => renderNavigationItem(item))}
      </nav>

      {/* User footer */}
      <div className="p-4 border-t border-gray-200">
        <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-xl">
          <div className="w-10 h-10 bg-gradient-to-br from-gray-600 to-gray-800 rounded-full flex items-center justify-center shadow-md">
            <span className="text-sm font-semibold text-white">
              {user ? getInitials(user.nom, user.prenom) : "CE"}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-gray-900 truncate">
              {user ? (user.prenom ? `${user.prenom} ${user.nom}` : user.nom) : "Chargé d'Études"}
            </p>
            <p className="text-xs text-gray-500 truncate">
              {user?.email || "chargé.etudes@gouvernement.cd"}
            </p>
          </div>
        </div>

        <div className="flex space-x-2 mt-3">
          <button
            onClick={() => router.push("/dashboard/charge-etudes/mon-profil")}
            className="flex-1 flex items-center justify-center p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            title="Profil"
          >
            <User className="w-4 h-4" />
          </button>
          <button
            onClick={() => router.push("/dashboard/charge-etudes/parametres")}
            className="flex-1 flex items-center justify-center p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            title="Paramètres"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              localStorage.clear();
              router.push("/login");
            }}
            className="flex-1 flex items-center justify-center p-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
            title="Déconnexion"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}