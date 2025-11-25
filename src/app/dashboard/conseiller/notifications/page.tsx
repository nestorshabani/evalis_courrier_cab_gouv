//src/app/dashboard/conseiller/notifications/page.tsx

"use client";

import { useState } from "react";
import {
  Bell,
  FileText,
  Shield,
  CheckCircle2,
  Filter,
  Search,
  Clock,
  AlertTriangle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useNotifications } from "@/hooks/useNotifications";
import { cn } from "@/lib/utils";

type FiltreType = "tous" | "non-lues" | "dossier" | "alerte" | "systeme";

export default function NotificationsPage() {
  const router = useRouter();
  const [filtreType, setFiltreType] = useState<FiltreType>("tous");
  const [searchTerm, setSearchTerm] = useState("");

  const {
    notifications,
    unreadCount,
    isLoading,
    marquerCommeLue,
    marquerToutesLues,
    isMarkingAll,
  } = useNotifications();

  const filtrerNotifications = () => {
    return notifications.filter((notification) => {
      const matchesSearch =
        notification.titre.toLowerCase().includes(searchTerm.toLowerCase()) ||
        notification.message.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesFiltre =
        filtreType === "tous" ||
        (filtreType === "non-lues" && !notification.read) ||
        (filtreType === "dossier" && notification.type === "dossier") ||
        (filtreType === "alerte" && notification.type === "alerte") ||
        (filtreType === "systeme" && notification.type === "systeme");

      return matchesSearch && matchesFiltre;
    });
  };

  const notificationsFiltrees = filtrerNotifications();

  const handleMarkAllAsRead = async () => {
    try {
      await marquerToutesLues();
      toast.success("Toutes les notifications marquées comme lues");
    } catch (_error) {
      toast.error("Erreur lors du marquage des notifications");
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
      router.push(`/dashboard/dossiers/${dossierId}`);
    }
  };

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
      case "dossier":
        return FileText;
      case "alerte":
        return AlertTriangle;
      case "systeme":
        return Shield;
      default:
        return Bell;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case "dossier":
        return "Dossier";
      case "alerte":
        return "Alerte";
      case "systeme":
        return "Système";
      default:
        return type;
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
        </div>
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="h-20 bg-gray-200 rounded-xl"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
          <p className="text-gray-600 mt-1">
            {notifications.length} notification(s) - {unreadCount} non lue(s)
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllAsRead}
            disabled={isMarkingAll}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:bg-blue-400 transition-all duration-200"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span className="font-medium">
              {isMarkingAll ? "En cours..." : "Tout marquer comme lu"}
            </span>
          </button>
        )}
      </div>

      {/* Filtres et recherche */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
          {/* Barre de recherche */}
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="text"
                placeholder="Rechercher dans les notifications..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Filtres */}
          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-gray-400" />
            <select
              value={filtreType}
              onChange={(e) => setFiltreType(e.target.value as FiltreType)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="tous">Toutes les notifications</option>
              <option value="non-lues">Non lues</option>
              <option value="dossier">Dossiers</option>
              <option value="alerte">Alertes</option>
              <option value="systeme">Système</option>
            </select>
          </div>
        </div>
      </div>

      {/* Liste des notifications */}
      <div className="space-y-4">
        {notificationsFiltrees.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-gray-200">
            <Bell className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg font-medium">
              {searchTerm || filtreType !== "tous"
                ? "Aucune notification ne correspond à vos critères"
                : "Aucune notification"}
            </p>
            <p className="text-gray-400 text-sm mt-1">
              Vous serez alerté des nouvelles activités
            </p>
          </div>
        ) : (
          notificationsFiltrees.map((notification) => {
            const Icon = getNotificationIcon(notification.type);
            return (
              <div
                key={notification.id}
                className={cn(
                  "bg-white rounded-2xl border transition-all duration-200 cursor-pointer hover:shadow-md",
                  notification.read
                    ? "border-gray-200"
                    : "border-blue-200 bg-blue-50"
                )}
                onClick={() =>
                  handleNotificationClick(
                    notification.id,
                    notification.dossierId
                  )
                }
              >
                <div className="p-6">
                  <div className="flex items-start space-x-4">
                    {/* Icône */}
                    <div
                      className={cn(
                        "p-3 rounded-xl",
                        getPriorityColor(notification.priority)
                      )}
                    >
                      <Icon className="w-5 h-5" />
                    </div>

                    {/* Contenu */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center space-x-3">
                          <h3
                            className={cn(
                              "text-lg font-semibold",
                              notification.read
                                ? "text-gray-700"
                                : "text-gray-900"
                            )}
                          >
                            {notification.titre}
                          </h3>
                          {!notification.read && (
                            <span className="px-2 py-1 bg-blue-500 text-white text-xs font-medium rounded-full">
                              Nouveau
                            </span>
                          )}
                        </div>
                        <div className="flex items-center space-x-2 text-sm text-gray-500">
                          <Clock className="w-4 h-4" />
                          <span>{notification.time}</span>
                        </div>
                      </div>

                      <p className="text-gray-600 mb-3 leading-relaxed">
                        {notification.message}
                      </p>

                      <div className="flex items-center space-x-4">
                        <span
                          className={cn(
                            "px-2 py-1 text-xs font-medium rounded-full",
                            getPriorityColor(notification.priority)
                          )}
                        >
                          {notification.priority === "high"
                            ? "Haute priorité"
                            : notification.priority === "medium"
                            ? "Priorité moyenne"
                            : "Basse priorité"}
                        </span>

                        <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs font-medium rounded-full">
                          {getTypeLabel(notification.type)}
                        </span>

                        {notification.dossierId && (
                          <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded-full">
                            Lié à un dossier
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Statut de lecture */}
                    <div className="flex-shrink-0">
                      {notification.read ? (
                        <CheckCircle2 className="w-5 h-5 text-green-500" />
                      ) : (
                        <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination/Chargement */}
      {notificationsFiltrees.length > 0 && (
        <div className="text-center py-4">
          <p className="text-sm text-gray-500">
            Affichage de {notificationsFiltrees.length} notification(s) sur{" "}
            {notifications.length}
          </p>
        </div>
      )}
    </div>
  );
}
