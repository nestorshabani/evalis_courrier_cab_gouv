"use client";

import { Shield, Heart, Wifi, Clock } from "lucide-react";
import { useState, useEffect } from "react";

export default function DashboardFooter() {
  const [currentTime, setCurrentTime] = useState<Date | null>(null);
  const [isOnline, setIsOnline] = useState(true);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    setCurrentTime(new Date());

    // Mettre à jour l'heure chaque minute
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);

    // Vérifier la connexion
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      clearInterval(timer);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("fr-FR", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  // Ne rien rendre pendant l'hydratation
  if (!isMounted) {
    return (
      <footer className="bg-white border-t border-gray-200 px-8 py-4">
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-600">
            © {new Date().getFullYear()} Cabinet du Gouverneur - du Maniema
          </div>
          <div className="text-xs text-gray-500">Chargement...</div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="bg-white border-t border-gray-200 px-8 py-4">
      <div className="flex items-center justify-between">
        {/* Informations copyright et institution */}
        <div className="flex items-center space-x-6">
          <div className="flex items-center space-x-3">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <span className="text-sm text-gray-600 font-medium">
              © {new Date().getFullYear()} Cabinet du Gouverneur
            </span>
          </div>

          <div className="hidden md:flex items-center space-x-4 text-xs text-gray-500">
            <span className="flex items-center space-x-1">
              <Shield className="w-3 h-3" />
              <span>Système certifié</span>
            </span>
            <span>•</span>
            <span className="flex items-center space-x-1">
              <Heart className="w-3 h-3 text-red-500" />
              <span>Service public</span>
            </span>
          </div>
        </div>

        {/* Informations techniques et statut */}
        <div className="flex items-center space-x-6">
          {/* Statut connexion */}
          <div className="hidden sm:flex items-center space-x-2 text-xs">
            <Wifi
              className={`w-3 h-3 ${
                isOnline ? "text-green-500" : "text-red-500"
              }`}
            />
            <span
              className={`font-medium ${
                isOnline ? "text-green-600" : "text-red-600"
              }`}
            >
              {isOnline ? "Connecté" : "Hors ligne"}
            </span>
          </div>

          {/* Date et heure */}
          <div className="hidden lg:flex items-center space-x-2 text-xs text-gray-500">
            <Clock className="w-3 h-3" />
            <span suppressHydrationWarning>
              {currentTime ? formatTime(currentTime) : "--:--"}
            </span>
            <span>•</span>
            <span suppressHydrationWarning>
              {currentTime ? formatDate(currentTime) : "Chargement..."}
            </span>
          </div>

          {/* Version et build */}
          <div className="flex items-center space-x-3 text-xs text-gray-500">
            <span className="hidden sm:inline">v1.0.0</span>
            <span className="hidden md:inline">•</span>
            <span className="hidden md:inline">Build 2474</span>
          </div>
        </div>
      </div>

      {/* Ligne mobile - informations condensées */}
      <div className="mt-2 flex items-center justify-between sm:hidden">
        <div className="flex items-center space-x-3 text-xs text-gray-500">
          <span suppressHydrationWarning>
            {currentTime ? formatTime(currentTime) : "--:--"}
          </span>
          <Wifi
            className={`w-3 h-3 ${
              isOnline ? "text-green-500" : "text-red-500"
            }`}
          />
        </div>

        <div className="text-xs text-gray-500">v1.0.0 • Système sécurisé</div>
      </div>
    </footer>
  );
}
