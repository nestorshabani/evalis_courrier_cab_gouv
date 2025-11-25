// src/app/dashboard/components/mobile-dashboard-view.tsx
"use client";

import { useState } from "react";
import {
  Smartphone,
  Tablet,
  Monitor,
  Grid3X3,
  List,
  BarChart3,
  RefreshCw,
  Settings,
  Eye,
} from "lucide-react";
import { cn } from "@/lib/utils";

type ViewMode = "MOBILE" | "TABLET" | "DESKTOP";
type LayoutMode = "GRID" | "LIST" | "COMPACT";

interface MobileDashboardViewProps {
  currentView?: ViewMode;
  onViewChange?: (view: ViewMode) => void;
}

export default function MobileDashboardView({
  currentView = "DESKTOP",
  onViewChange,
}: MobileDashboardViewProps) {
  const [layoutMode, setLayoutMode] = useState<LayoutMode>("GRID");
  const [isPreview, setIsPreview] = useState(false);

  const viewConfigs = {
    MOBILE: { icon: Smartphone, label: "Mobile", width: "w-80" },
    TABLET: { icon: Tablet, label: "Tablette", width: "w-96" },
    DESKTOP: { icon: Monitor, label: "Desktop", width: "w-full" },
  };

  const layoutConfigs = {
    GRID: { icon: Grid3X3, label: "Grille" },
    LIST: { icon: List, label: "Liste" },
    COMPACT: { icon: BarChart3, label: "Compact" },
  };


  // COMPOSANTS MOCK POUR LA PRÉVISUALISATION
  const MockComponent = ({
    title,
    color,
  }: {
    title: string;
    color: string;
  }) => (
    <div
      className={cn(
        "rounded-xl p-4 border-2 border-dashed transition-all",
        color,
        currentView === "MOBILE" && "p-3 text-sm",
        currentView === "TABLET" && "p-4",
        layoutMode === "COMPACT" && "p-2"
      )}
    >
      <div
        className={cn(
          "font-semibold",
          currentView === "MOBILE" && "text-xs",
          layoutMode === "COMPACT" && "text-xs"
        )}
      >
        {title}
      </div>
      <div
        className={cn(
          "text-gray-500 mt-1",
          currentView === "MOBILE" && "text-xs",
          layoutMode === "COMPACT" && "text-xs"
        )}
      >
        Données en temps réel...
      </div>
    </div>
  );

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
      {/* EN-TÊTE */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center">
            <Smartphone className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">Vue Mobile</h2>
            <p className="text-sm text-gray-500">
              Optimisation multi-appareils
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          {/* BOUTON PRÉVISUALISATION */}
          <button
            onClick={() => setIsPreview(!isPreview)}
            className={cn(
              "flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors",
              isPreview
                ? "bg-green-100 text-green-700 hover:bg-green-200"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            )}
          >
            <Eye className="w-4 h-4" />
            <span>{isPreview ? "Masquer" : "Aperçu"}</span>
          </button>

          <button className="flex items-center space-x-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-colors">
            <Settings className="w-4 h-4" />
            <span className="text-sm font-medium">Paramètres</span>
          </button>
        </div>
      </div>

      {/* CONTROLES DE VUE */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        {/* SÉLECTION APPAREIL */}
        <div className="bg-gray-50 rounded-xl p-4">
          <h3 className="font-semibold text-gray-900 mb-3">Type d'appareil</h3>
          <div className="grid grid-cols-3 gap-2">
            {Object.entries(viewConfigs).map(([key, config]) => {
              const Icon = config.icon;
              const isActive = currentView === key;

              return (
                <button
                  key={key}
                  onClick={() => onViewChange?.(key as ViewMode)}
                  className={cn(
                    "flex flex-col items-center p-3 rounded-lg border-2 transition-all",
                    isActive
                      ? "border-blue-500 bg-blue-50 text-blue-700"
                      : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"
                  )}
                >
                  <Icon className="w-5 h-5 mb-1" />
                  <span className="text-xs font-medium">{config.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* SÉLECTION LAYOUT */}
        <div className="bg-gray-50 rounded-xl p-4">
          <h3 className="font-semibold text-gray-900 mb-3">Mode d'affichage</h3>
          <div className="grid grid-cols-3 gap-2">
            {Object.entries(layoutConfigs).map(([key, config]) => {
              const Icon = config.icon;
              const isActive = layoutMode === key;

              return (
                <button
                  key={key}
                  onClick={() => setLayoutMode(key as LayoutMode)}
                  className={cn(
                    "flex flex-col items-center p-3 rounded-lg border-2 transition-all",
                    isActive
                      ? "border-purple-500 bg-purple-50 text-purple-700"
                      : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"
                  )}
                >
                  <Icon className="w-5 h-5 mb-1" />
                  <span className="text-xs font-medium">{config.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* PRÉVISUALISATION */}
      {isPreview && (
        <div
          className={cn(
            "border-2 border-gray-300 rounded-2xl bg-gray-50 p-6 transition-all",
            viewConfigs[currentView].width,
            currentView !== "DESKTOP" && "mx-auto"
          )}
        >
          {/* BARRE D'ÉTAT MOBILE */}
          {currentView === "MOBILE" && (
            <div className="flex justify-between items-center mb-4 px-1 text-xs text-gray-500">
              <span>9:41</span>
              <div className="flex space-x-1">
                <div className="w-3 h-3 bg-gray-400 rounded-full"></div>
                <div className="w-3 h-3 bg-gray-400 rounded-full"></div>
                <div className="w-3 h-3 bg-gray-400 rounded-full"></div>
              </div>
            </div>
          )}

          {/* EN-TÊTE PRÉVISUALISATION */}
          <div
            className={cn(
              "flex items-center justify-between mb-4",
              currentView === "MOBILE" && "mb-3"
            )}
          >
            <h3
              className={cn(
                "font-bold text-gray-900",
                currentView === "MOBILE" && "text-sm",
                currentView === "TABLET" && "text-lg"
              )}
            >
              Tableau de Bord
            </h3>
            <button className="p-1 rounded-lg bg-white border border-gray-200">
              <RefreshCw
                className={cn(
                  "text-gray-400",
                  currentView === "MOBILE" && "w-3 h-3",
                  currentView === "TABLET" && "w-4 h-4"
                )}
              />
            </button>
          </div>

          {/* CONTENU PRÉVISUALISATION */}
          <div
            className={cn(
              "space-y-3",
              layoutMode === "GRID" && "grid grid-cols-1 gap-3",
              layoutMode === "LIST" && "space-y-2",
              layoutMode === "COMPACT" && "space-y-2"
            )}
          >
            <MockComponent
              title="Performance Équipe"
              color="bg-blue-100 border-blue-200"
            />
            <MockComponent
              title="Alertes Système"
              color="bg-red-100 border-red-200"
            />
            <MockComponent
              title="Métriques KPI"
              color="bg-purple-100 border-purple-200"
            />
            <MockComponent
              title="Activités Récentes"
              color="bg-green-100 border-green-200"
            />

            {layoutMode === "GRID" && currentView === "DESKTOP" && (
              <>
                <MockComponent
                  title="Dossiers Prioritaires"
                  color="bg-orange-100 border-orange-200"
                />
                <MockComponent
                  title="Statistiques Globales"
                  color="bg-indigo-100 border-indigo-200"
                />
              </>
            )}
          </div>

          {/* BARRE DE NAVIGATION MOBILE */}
          {currentView === "MOBILE" && (
            <div className="flex justify-around items-center mt-6 pt-4 border-t border-gray-200">
              {["Accueil", "Dossiers", "Stats", "Profil"].map((item) => (
                <button
                  key={item}
                  className="flex flex-col items-center p-2 text-xs text-gray-600"
                >
                  <div className="w-6 h-6 bg-gray-200 rounded-full mb-1"></div>
                  {item}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* INDICATEURS RESPONSIVE */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-blue-50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-blue-900">Compatibilité</p>
              <p className="text-2xl font-bold text-blue-600">100%</p>
            </div>
            <Monitor className="w-8 h-8 text-blue-500" />
          </div>
        </div>

        <div className="bg-green-50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-green-900">
                Temps chargement
              </p>
              <p className="text-2xl font-bold text-green-600">&lt;2s</p>
            </div>
            <RefreshCw className="w-8 h-8 text-green-500" />
          </div>
        </div>

        <div className="bg-purple-50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-purple-900">
                Appareils supportés
              </p>
              <p className="text-2xl font-bold text-purple-600">12+</p>
            </div>
            <Smartphone className="w-8 h-8 text-purple-500" />
          </div>
        </div>
      </div>
    </div>
  );
}
