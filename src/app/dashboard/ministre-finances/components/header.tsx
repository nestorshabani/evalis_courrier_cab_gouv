// src/app/dashboard/ministre-finances/components/header.tsx
"use client";

import { useState, useEffect } from "react";
import {
  Search,
  Bell,
  Sun,
  Moon,
  User,
  Settings,
  LogOut,
  FileText,
  BarChart3,
  Building,
  CheckCircle,
  TrendingUp,
  Loader2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { cn, formatUserRole, getInitials } from "@/lib/utils";
import { useNotifications } from "@/hooks/useNotifications";

interface HeaderProps {
  user: {
    id: string;
    nom: string;
    prenom?: string | null;
    email: string;
    role: string; 
    coordinationId?: string | null;
  };
  onMenuClick: () => void;
  sidebarOpen: boolean;
}

export default function MinistreFinancesHeader({
  user,
  onMenuClick,
  sidebarOpen,
}: HeaderProps) {
  const router = useRouter();
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Utilisation du hook notifications
  const {
    notifications,
    unreadCount,
    isLoading: notificationsLoading,
    marquerCommeLue,
    marquerToutesLues,
    isMarkingAll,
  } = useNotifications();

  // Gestion du mode sombre/clair
  useEffect(() => {
    const savedTheme = localStorage.getItem("theme");
    const prefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)"
    ).matches;

    const isDark = savedTheme === "dark" || (!savedTheme && prefersDark);
    setIsDarkMode(isDark);

    if (isDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, []);

  const toggleDarkMode = () => {
    const newDarkMode = !isDarkMode;
    setIsDarkMode(newDarkMode);

    if (newDarkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }

    toast.info(newDarkMode ? "Mode sombre activé" : "Mode clair activé");
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      toast.info("Recherche en cours", {
        description: `Recherche pour: "${searchQuery}"`,
      });
      // Rediriger vers la page de recherche
      router.push(
        `/dashboard/ministre-finances/search?q=${encodeURIComponent(
          searchQuery
        )}`
      );
    }
  };

  const handleNotificationClick = (
    notificationId: string,
    dossierId?: string
  ) => {
    // Marquer comme lue
    marquerCommeLue(notificationId);

    // Rediriger si c'est lié à un dossier
    if (dossierId) {
      router.push(
        `/dashboard/ministre-finances/dossiers-validation/${dossierId}`
      );
    }
  };

  const handleMarkAllAsRead = () => {
    marquerToutesLues();
    toast.success("Toutes les notifications marquées comme lues");
  };

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);

      // Appeler l'API de déconnexion
      const token = localStorage.getItem("auth-token");
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      // Nettoyer le localStorage
      localStorage.clear();
      sessionStorage.clear();

      // Redirection
      window.location.href = "/login?logout=success";
    } catch (error) {
      console.error("Erreur déconnexion:", error);
      // Déconnexion forcée même en cas d'erreur
      localStorage.clear();
      window.location.href = "/login";
    } finally {
      setIsLoggingOut(false);
    }
  };

  // Actions rapides spécifiques au ministre des finances
  const quickActions = [
    {
      label: "Dossiers à Valider",
      icon: CheckCircle,
      href: "/dashboard/ministre-finances/dossiers-validation",
      description: "Valider les dossiers soumis pour approbation financière",
    },
    {
      label: "Rapports Sectoriels",
      icon: BarChart3,
      href: "/dashboard/ministre-finances/rapports-sectoriels",
      description: "Analyser les indicateurs budgétaires et financiers",
    },
    {
      label: "Ma Coordination",
      icon: Building,
      href: "/dashboard/ministre-finances/coordination",
      description: "Gérer la coordination des finances et le budget",
    },
    {
      label: "Tableaux de Bord",
      icon: TrendingUp,
      href: "/dashboard/ministre-finances/tableaux-bord",
      description: "Tableaux de bord financiers et indicateurs de performance",
    },
  ];

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "bg-red-100 text-red-800 border-red-200";
      case "medium":
        return "bg-orange-100 text-orange-800 border-orange-200";
      case "low":
        return "bg-blue-100 text-blue-800 border-blue-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "validation":
        return CheckCircle;
      case "dossier":
        return FileText;
      case "alerte":
        return Bell;
      case "rapport":
        return BarChart3;
      default:
        return Bell;
    }
  };

  return (
    <header className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-6 py-4 shadow-sm">
      <div className="flex items-center justify-between">
        {/* Bouton menu mobile + Recherche */}
        <div className="flex items-center space-x-4 flex-1">
          {/* Bouton menu mobile */}
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            aria-label="Menu"
          >
            {sidebarOpen ? (
              <div className="w-6 h-6 text-gray-600 dark:text-gray-400">✕</div>
            ) : (
              <div className="w-6 h-6 text-gray-600 dark:text-gray-400">☰</div>
            )}
          </button>

          {/* Recherche */}
          <form onSubmit={handleSearch} className="flex-1 max-w-2xl">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 w-4 h-4" />
              <input
                type="text"
                placeholder="Rechercher un dossier, un rapport financier..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-4 py-3 border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 focus:bg-white dark:focus:bg-gray-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900 transition-all duration-200 placeholder-gray-500 dark:placeholder-gray-400 text-gray-900 dark:text-white"
              />
            </div>
          </form>
        </div>

        {/* Actions droite */}
        <div className="flex items-center space-x-3">
          {/* Mode clair/sombre */}
          <button
            onClick={toggleDarkMode}
            className="p-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 border border-gray-200 dark:border-gray-700 transition-colors"
            title={isDarkMode ? "Mode clair" : "Mode sombre"}
          >
            {isDarkMode ? (
              <Sun className="w-5 h-5 text-yellow-500" />
            ) : (
              <Moon className="w-5 h-5 text-gray-600 dark:text-gray-400" />
            )}
          </button>

          {/* Notifications */}
          <div className="relative group">
            <button
              className="p-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 border border-gray-200 dark:border-gray-700 transition-colors relative"
              title="Notifications"
            >
              <Bell className="w-5 h-5 text-gray-600 dark:text-gray-400" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-semibold border-2 border-white dark:border-gray-900">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {/* Dropdown Notifications */}
            <div className="absolute right-0 top-full mt-2 w-96 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
              {/* En-tête notifications */}
              <div className="p-4 border-b border-gray-100 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                      Notifications
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                      {unreadCount} non lue(s)
                    </p>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllAsRead}
                      disabled={isMarkingAll}
                      className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium disabled:opacity-50"
                    >
                      {isMarkingAll ? "..." : "Tout marquer comme lu"}
                    </button>
                  )}
                </div>
              </div>

              {/* Liste des notifications */}
              <div className="max-h-96 overflow-y-auto">
                {notificationsLoading ? (
                  <div className="p-8 text-center">
                    <Loader2 className="w-6 h-6 text-gray-400 dark:text-gray-500 animate-spin mx-auto" />
                    <p className="text-gray-500 dark:text-gray-400 font-medium mt-2">
                      Chargement...
                    </p>
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="p-8 text-center">
                    <Bell className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
                    <p className="text-gray-500 dark:text-gray-400 font-medium">
                      Aucune notification
                    </p>
                    <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
                      Vous serez alerté des nouvelles activités
                    </p>
                  </div>
                ) : (
                  notifications.map((notification) => {
                    const Icon = getNotificationIcon(notification.type);
                    return (
                      <div
                        key={notification.id}
                        className={cn(
                          "p-4 border-b border-gray-100 dark:border-gray-700 cursor-pointer transition-colors group/notif",
                          notification.read
                            ? "bg-white dark:bg-gray-800"
                            : "bg-blue-50 dark:bg-blue-900/20 border-l-4 border-l-blue-500"
                        )}
                        onClick={() =>
                          handleNotificationClick(
                            notification.id,
                            notification.dossierId
                          )
                        }
                      >
                        <div className="flex items-start space-x-3">
                          <div
                            className={cn(
                              "p-2 rounded-lg",
                              getPriorityColor(notification.priority)
                            )}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between">
                              <p
                                className={cn(
                                  "font-semibold",
                                  notification.read
                                    ? "text-gray-700 dark:text-gray-300"
                                    : "text-gray-900 dark:text-white"
                                )}
                              >
                                {notification.titre}
                              </p>
                              {!notification.read && (
                                <div className="w-2 h-2 bg-blue-500 rounded-full ml-2 mt-2 flex-shrink-0" />
                              )}
                            </div>
                            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 leading-relaxed">
                              {notification.message}
                            </p>
                            <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">
                              {notification.time}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Pied de notifications */}
              <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-b-xl">
                <button
                  onClick={() =>
                    router.push("/dashboard/ministre-finances/notifications")
                  }
                  className="w-full text-center text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-semibold py-2 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                >
                  Voir toutes les notifications
                </button>
              </div>
            </div>
          </div>

          {/* Profil utilisateur */}
          <div className="relative group">
            <button className="flex items-center space-x-3 p-2 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 border border-gray-200 dark:border-gray-700 transition-colors">
              <div className="w-10 h-10 bg-gradient-to-br from-green-600 to-green-800 rounded-full flex items-center justify-center shadow-md">
                <span className="text-sm font-semibold text-white">
                  {getInitials(user.nom, user.prenom)}
                </span>
              </div>
              <div className="text-left">
                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                  {user.prenom ? `${user.prenom} ${user.nom}` : user.nom}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {formatUserRole(user.role)}
                </p>
              </div>
            </button>

            {/* Dropdown Profil */}
            <div className="absolute right-0 top-full mt-2 w-80 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
              {/* En-tête profil */}
              <div className="p-6 border-b border-gray-100 dark:border-gray-700">
                <div className="flex items-center space-x-4">
                  <div className="w-14 h-14 bg-gradient-to-br from-green-600 to-green-800 rounded-full flex items-center justify-center shadow-lg">
                    <span className="text-lg font-bold text-white">
                      {getInitials(user.nom, user.prenom)}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-lg font-bold text-gray-900 dark:text-white truncate">
                      {user.prenom ? `${user.prenom} ${user.nom}` : user.nom}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400 truncate mt-1">
                      {user.email}
                    </p>
                    <div className="flex items-center space-x-2 mt-2">
                      <span className="px-2 py-1 bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 text-xs font-semibold rounded-full capitalize">
                        {formatUserRole(user.role)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Menu options spécifiques au ministre */}
              <div className="p-2">
                <button
                  onClick={() =>
                    router.push(
                      "/dashboard/ministre-finances/mon-profil/editer"
                    )
                  }
                  className="w-full flex items-center space-x-3 px-4 py-3 text-sm text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors group/menu"
                >
                  <User className="w-4 h-4 text-gray-400 group-hover/menu:text-gray-600 dark:group-hover/menu:text-gray-300" />
                  <span>Mon profil</span>
                </button>

                <button
                  onClick={() =>
                    router.push(
                      "/dashboard/ministre-finances/dossiers-validation"
                    )
                  }
                  className="w-full flex items-center space-x-3 px-4 py-3 text-sm text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors group/menu"
                >
                  <CheckCircle className="w-4 h-4 text-gray-400 group-hover/menu:text-gray-600 dark:group-hover/menu:text-gray-300" />
                  <span>Dossiers à valider</span>
                </button>

                <button
                  onClick={() =>
                    router.push(
                      "/dashboard/ministre-finances/rapports-sectoriels"
                    )
                  }
                  className="w-full flex items-center space-x-3 px-4 py-3 text-sm text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors group/menu"
                >
                  <BarChart3 className="w-4 h-4 text-gray-400 group-hover/menu:text-gray-600 dark:group-hover/menu:text-gray-300" />
                  <span>Rapports sectoriels</span>
                </button>

                <button
                  onClick={() =>
                    router.push("/dashboard/ministre-finances/parametres")
                  }
                  className="w-full flex items-center space-x-3 px-4 py-3 text-sm text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors group/menu"
                >
                  <Settings className="w-4 h-4 text-gray-400 group-hover/menu:text-gray-600 dark:group-hover/menu:text-gray-300" />
                  <span>Paramètres</span>
                </button>

                <div className="p-2 border-t border-gray-100 dark:border-gray-700">
                  <div className="px-3 py-2">
                    <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">
                      Actions Rapides
                    </p>
                    <div className="space-y-1">
                      {quickActions.map((action, index) => {
                        const Icon = action.icon;
                        return (
                          <button
                            key={index}
                            onClick={() => router.push(action.href)}
                            className="w-full flex items-center space-x-3 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors group/action text-left"
                          >
                            <Icon className="w-4 h-4 text-gray-400 group-hover/action:text-gray-600 dark:group-hover/action:text-gray-300" />
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-gray-900 dark:text-white truncate">
                                {action.label}
                              </p>
                              <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                                {action.description}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Déconnexion */}
              <div className="p-2 border-t border-gray-100 dark:border-gray-700">
                <button
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="w-full flex items-center space-x-3 px-4 py-3 text-sm text-red-600 dark:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors group/menu disabled:opacity-50"
                >
                  <LogOut className="w-4 h-4 group-hover/menu:text-red-700 dark:group-hover/menu:text-red-300" />
                  <span className="font-semibold">
                    {isLoggingOut ? "Déconnexion..." : "Déconnexion"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
