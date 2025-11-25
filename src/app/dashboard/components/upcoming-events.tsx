// src/app/dashboard/components/upcoming-events.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Calendar,
  Clock,
  Users,
  AlertTriangle,
  FileText,
  TrendingUp,
  Building,
  RefreshCw,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { useApi } from "@/hooks/useApi";

// TYPES CONFORMES AU BESOIN MÉTIER
interface Event {
  id: string;
  title: string;
  date: string;
  type: "reunion" | "echeance" | "audit" | "rapport" | "formation" | "visite";
  participants?: number;
  location?: string;
  priority?: "high" | "medium" | "low";
  description?: string;
}

interface EventsResponse {
  evenements: Event[];
  total?: number;
  periode?: {
    debut: string;
    fin: string;
  };
}

interface UpcomingEventsProps {
  coordinationId?: string;
  limit?: number;
  className?: string;
}

export default function UpcomingEvents({
  coordinationId,
  limit = 5,
  className,
}: UpcomingEventsProps) {
  const router = useRouter();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { get } = useApi();

  const fetchEvents = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        limit: limit.toString(),
        ...(coordinationId && { coordinationId }),
      });

      // CORRECTION : Utilisation du hook useApi pour l'authentification
      const result = await get(`/api/calendrier/evenements?${params}`);

      // CORRECTION : Gestion robuste de tous les cas de réponse
      if (!result) {
        setError("Aucune réponse du serveur");
        setEvents([]);
        return;
      }

      // CAS 1: Réponse avec structure {success, data, error}
      if (typeof result.success === "boolean") {
        if (!result.success) {
          setError(result.error || "Erreur inconnue de l'API");
          setEvents([]);
          return;
        }

        if (!result.data) {
          setError("Données manquantes dans la réponse");
          setEvents([]);
          return;
        }

        const responseData = result.data as EventsResponse;
        if (
          !responseData.evenements ||
          !Array.isArray(responseData.evenements)
        ) {
          setEvents([]);
          return;
        }

        setEvents(responseData.evenements);
        return;
      }

      // CAS 2: Réponse directe avec les données (sans wrapper)
      const directData = result as unknown as EventsResponse;
      if (directData.evenements && Array.isArray(directData.evenements)) {
        setEvents(directData.evenements);
        return;
      }

      // CAS 3: Structure inattendue ou données vides
      setEvents([]);
    } catch (err) {
      console.error("Erreur inattendue:", err);
      setError("Erreur inattendue lors du chargement");
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }, [coordinationId, limit, get]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const getEventConfig = (type: Event["type"]) => {
    const config = {
      reunion: {
        icon: Users,
        color: "bg-blue-100 text-blue-700 border-blue-200",
        label: "Réunion",
        description: "Réunion d'équipe",
      },
      echeance: {
        icon: Clock,
        color: "bg-red-100 text-red-700 border-red-200",
        label: "Échéance",
        description: "Délai important",
      },
      audit: {
        icon: AlertTriangle,
        color: "bg-orange-100 text-orange-700 border-orange-200",
        label: "Audit",
        description: "Contrôle interne",
      },
      rapport: {
        icon: TrendingUp,
        color: "bg-purple-100 text-purple-700 border-purple-200",
        label: "Rapport",
        description: "Rapport périodique",
      },
      formation: {
        icon: FileText,
        color: "bg-green-100 text-green-700 border-green-200",
        label: "Formation",
        description: "Session de formation",
      },
      visite: {
        icon: Building,
        color: "bg-cyan-100 text-cyan-700 border-cyan-200",
        label: "Visite",
        description: "Visite officielle",
      },
    };
    return config[type];
  };

  const getPriorityBadge = (priority?: Event["priority"]) => {
    if (!priority) return null;

    const config = {
      high: { color: "bg-red-100 text-red-700", label: "Haute" },
      medium: { color: "bg-orange-100 text-orange-700", label: "Moyenne" },
      low: { color: "bg-gray-100 text-gray-700", label: "Basse" },
    };

    const priorityConfig = config[priority];
    return (
      <span
        className={cn(
          "px-2 py-1 rounded-full text-xs font-semibold",
          priorityConfig.color
        )}
      >
        {priorityConfig.label}
      </span>
    );
  };

  const isToday = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  const isTomorrow = (dateString: string) => {
    const date = new Date(dateString);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return date.toDateString() === tomorrow.toDateString();
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
    });
  };

  const getDateDisplay = (dateString: string) => {
    if (isToday(dateString)) {
      return { text: "Aujourd'hui", color: "text-green-600 font-semibold" };
    }
    if (isTomorrow(dateString)) {
      return { text: "Demain", color: "text-blue-600 font-semibold" };
    }
    return { text: formatDate(dateString), color: "text-gray-600" };
  };

  if (error) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6 h-full">
        <div className="text-center text-red-600 py-4">
          <AlertTriangle className="w-8 h-8 mx-auto mb-2" />
          <p className="text-sm mb-2">Erreur lors du chargement</p>
          <button
            onClick={fetchEvents}
            className="text-xs bg-red-100 text-red-700 px-3 py-1 rounded-lg hover:bg-red-200 transition-colors"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "bg-white rounded-xl border border-gray-200 p-6 h-full",
        className
      )}
    >
      {/* En-tête */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-bold text-gray-900 mb-1">
            Événements à Venir
          </h3>
          <p className="text-sm text-gray-500">
            Prochaines échéances et réunions
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={fetchEvents}
            disabled={loading}
            className="p-1 text-gray-500 hover:text-gray-700 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
          </button>
          <button
            onClick={() => router.push("/dashboard/calendrier")}
            className="text-sm text-blue-600 hover:text-blue-700 font-semibold transition-colors"
          >
            Voir tout
          </button>
        </div>
      </div>

      {/* Liste des événements */}
      <div className="space-y-3">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <RefreshCw className="w-6 h-6 animate-spin text-blue-600" />
          </div>
        ) : !events || events.length === 0 ? (
          <div className="text-center py-8">
            <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 font-medium mb-2">
              Aucun événement programmé
            </p>
            <p className="text-sm text-gray-400 mb-4">
              Les prochains événements apparaîtront ici
            </p>
            <button
              onClick={() => router.push("/dashboard/calendrier")}
              className="text-blue-600 hover:text-blue-700 text-sm font-semibold"
            >
              Voir le calendrier complet
            </button>
          </div>
        ) : (
          events.map((event) => {
            const eventConfig = getEventConfig(event.type);
            const EventIcon = eventConfig.icon;
            const dateDisplay = getDateDisplay(event.date);

            return (
              <div
                key={event.id}
                onClick={() =>
                  router.push(`/dashboard/calendrier?event=${event.id}`)
                }
                className="flex items-center justify-between p-4 rounded-xl border border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-all duration-200 cursor-pointer group"
              >
                <div className="flex items-center space-x-4 flex-1 min-w-0">
                  {/* Icône de l'événement */}
                  <div
                    className={cn(
                      "p-2 rounded-lg border-2 flex-shrink-0",
                      eventConfig.color
                    )}
                  >
                    <EventIcon className="w-4 h-4" />
                  </div>

                  {/* Contenu */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-1">
                      <p className="text-sm font-semibold text-gray-900 truncate group-hover:text-blue-700 transition-colors">
                        {event.title}
                      </p>
                      {getPriorityBadge(event.priority)}
                    </div>

                    <div className="flex items-center space-x-3 text-xs text-gray-500">
                      <span
                        className={cn(
                          "font-medium",
                          eventConfig.color
                            .replace("bg-", "text-")
                            .split(" ")[0]
                        )}
                      >
                        {eventConfig.label}
                      </span>

                      {event.participants && (
                        <span className="flex items-center space-x-1">
                          <Users className="w-3 h-3" />
                          <span>{event.participants}</span>
                        </span>
                      )}

                      {event.location && (
                        <span className="truncate">{event.location}</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Date et heure */}
                <div className="text-right flex-shrink-0 ml-4">
                  <p className={cn("text-sm font-semibold", dateDisplay.color)}>
                    {dateDisplay.text}
                  </p>
                  <p className="text-xs text-gray-500">
                    {new Date(event.date).toLocaleTimeString("fr-FR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Indicateur si plus d'événements */}
      {!loading && events && events.length >= limit && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <button
            onClick={() => router.push("/dashboard/calendrier")}
            className="w-full text-center text-sm text-gray-500 hover:text-gray-700 font-medium py-2 hover:bg-gray-50 rounded-lg transition-colors"
          >
            Voir tous les événements
          </button>
        </div>
      )}
    </div>
  );
}
