//src/app/dashboard/conseiller/components/conseiller-sidebar.tsx

"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  ChevronLeft,
  ChevronRight,
  Building,
  ChevronDown,
  Settings,
  LogOut,
  User,
  Edit,
  List,
  BarChart3,
} from "lucide-react";
import { RoleUtilisateur } from "@prisma/client";
import { cn, formatUserRole } from "@/lib/utils";

interface User {
  id: string;
  nom: string;
  prenom?: string | null;
  email: string;
  role: RoleUtilisateur;
  coordinationId?: string | null;
}

interface SidebarProps {
  user: User;
}

interface NavigationItem {
  name: string;
  href?: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  children?: NavigationItem[];
}

export default function ConseillerSidebar({ user }: SidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [expandedMenus, setExpandedMenus] = useState<string[]>([]);
  const pathname = usePathname();
  const router = useRouter();

  const navigationItems: NavigationItem[] = [
    {
      name: "Tableau de Bord",
      href: "/dashboard/conseiller",
      icon: LayoutDashboard,
    },
    {
      name: "Mes Dossiers",
      icon: FileText,
      children: [
        {
          name: "Tous mes dossiers",
          href: "/dashboard/conseiller/mes-dossiers",
          icon: List,
        },
        {
          name: "En traitement",
          href: "/dashboard/conseiller/mes-dossiers?statut=EN_TRAITEMENT",
          icon: Edit,
        },
        {
          name: "En validation",
          href: "/dashboard/conseiller/mes-dossiers?statut=EN_VALIDATION",
          icon: BarChart3,
        },
      ],
    },
    {
      name: "Notes Techniques",
      icon: Edit,
      children: [
        {
          name: "Rédiger une note",
          href: "/dashboard/conseiller/notes-techniques/nouvelle",
          icon: Edit,
        },
        {
          name: "Mes notes",
          href: "/dashboard/conseiller/notes-techniques",
          icon: List,
        },
      ],
    },
  ];

  const isActive = (href: string) => {
    if (!href) return false;
    if (href === "/dashboard/conseiller") {
      return pathname === "/dashboard/conseiller";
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
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
    } catch (error) {
      console.error("Erreur lors de la déconnexion:", error);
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
          }
        }}
      >
        <div className="flex items-center space-x-3 flex-1 min-w-0">
          <Icon
            className={cn(
              "flex-shrink-0 transition-colors",
              isCollapsed ? "w-5 h-5" : "w-5 h-5",
              (isItemActive || hasActiveChild) && !hasChildren
                ? "text-blue-600"
                : "text-gray-400 group-hover:text-gray-600"
            )}
          />

          {!isCollapsed && (
            <>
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
            {item.children?.map((child) =>
              renderNavigationItem(child, level + 1)
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className={cn(
        "flex flex-col bg-white border-r border-gray-100 transition-all duration-300 h-full shadow-sm",
        isCollapsed ? "w-20" : "w-80"
      )}
    >
      <div className="flex items-center justify-between p-6 border-b border-gray-100">
        {!isCollapsed && (
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-800 rounded-xl flex items-center justify-center shadow-lg">
              <Building className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">
                Cabinet du Gouverneur
              </h1>
              <p className="text-sm text-gray-500 font-medium">
                Service Conseil
              </p>
            </div>
          </div>
        )}

        {isCollapsed && (
          <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-800 rounded-xl flex items-center justify-center shadow-lg mx-auto">
            <Building className="w-5 h-5 text-white" />
          </div>
        )}

        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-2 rounded-lg hover:bg-gray-50 transition-colors border border-gray-200"
        >
          {isCollapsed ? (
            <ChevronRight className="w-4 h-4 text-gray-600" />
          ) : (
            <ChevronLeft className="w-4 h-4 text-gray-600" />
          )}
        </button>
      </div>

      <nav className="flex-1 px-4 py-6 space-y-2">
        {navigationItems.map((item) => renderNavigationItem(item))}
      </nav>

      <div className="p-4 border-t border-gray-100 space-y-3">
        {!isCollapsed ? (
          <>
            <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-xl">
              <div className="w-10 h-10 bg-gradient-to-br from-gray-600 to-gray-800 rounded-full flex items-center justify-center shadow-md">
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
                onClick={() => router.push(`/dashboard/conseiller/mon-profil`)}
                className="flex-1 flex items-center justify-center p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-lg transition-colors"
                title="Profil"
              >
                <User className="w-4 h-4" />
              </button>
              <button
                onClick={() => router.push("/dashboard/conseiller/parametres")}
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
            <div className="w-10 h-10 bg-gradient-to-br from-gray-600 to-gray-800 rounded-full flex items-center justify-center shadow-md">
              <span className="text-sm font-semibold text-white">
                {user.prenom?.charAt(0).toUpperCase() ||
                  user.nom.charAt(0).toUpperCase()}
              </span>
            </div>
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
