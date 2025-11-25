// src/app/dashboard/components/export-controls.tsx
"use client";

import { useState } from "react";
import {
  Download,
  FileText,
  BarChart3,
  Calendar,
  Settings,
  Mail,
  Printer,
  Cloud,
  CheckCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

type ExportFormat = "PDF" | "EXCEL" | "CSV" | "JSON";
type ReportType = "PERFORMANCE" | "AUDIT" | "STATISTIQUES" | "COMPLET";
type ScheduleFrequency = "PONCTUEL" | "QUOTIDIEN" | "HEBDOMADAIRE" | "MENSUEL";

interface ExportControlsProps {
  onExport?: (config: ExportConfig) => void;
}

interface ExportConfig {
  format: ExportFormat;
  reportType: ReportType;
  dateRange: {
    start: Date;
    end: Date;
  };
  includeCharts: boolean;
  recipients?: string[];
  schedule?: ScheduleFrequency;
}

export default function ExportControls({ onExport }: ExportControlsProps) {
  const [exportConfig, setExportConfig] = useState<ExportConfig>({
    format: "PDF",
    reportType: "PERFORMANCE",
    dateRange: {
      start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 jours
      end: new Date(),
    },
    includeCharts: true,
    recipients: [],
    schedule: "PONCTUEL",
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const [lastExport, setLastExport] = useState<Date | null>(null);

  const formatConfigs = {
    PDF: { icon: FileText, color: "bg-red-50 text-red-700", label: "PDF" },
    EXCEL: {
      icon: BarChart3,
      color: "bg-green-50 text-green-700",
      label: "Excel",
    },
    CSV: { icon: FileText, color: "bg-blue-50 text-blue-700", label: "CSV" },
    JSON: {
      icon: Settings,
      color: "bg-purple-50 text-purple-700",
      label: "JSON",
    },
  };

  const reportConfigs = {
    PERFORMANCE: {
      label: "Performance",
      description: "KPI et indicateurs détaillés",
    },
    AUDIT: { label: "Audit", description: "Journal des activités et sécurité" },
    STATISTIQUES: {
      label: "Statistiques",
      description: "Données agrégées et tendances",
    },
    COMPLET: {
      label: "Rapport complet",
      description: "Toutes les données consolidées",
    },
  };

  const scheduleConfigs = {
    PONCTUEL: { label: "Ponctuel", description: "Export unique" },
    QUOTIDIEN: { label: "Quotidien", description: "Tous les jours à 08:00" },
    HEBDOMADAIRE: { label: "Hebdomadaire", description: "Lundi à 08:00" },
    MENSUEL: { label: "Mensuel", description: "1er du mois à 08:00" },
  };

  const handleExport = async () => {
    setIsGenerating(true);

    // Simulation génération rapport
    await new Promise((resolve) => setTimeout(resolve, 2000));

    onExport?.(exportConfig);
    setLastExport(new Date());
    setIsGenerating(false);
  };

  const FormatIcon = formatConfigs[exportConfig.format].icon;

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
      {/* EN-TÊTE */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-green-50 rounded-xl flex items-center justify-center">
            <Download className="w-6 h-6 text-green-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              Export & Rapports
            </h2>
            <p className="text-sm text-gray-500">
              Génération automatique conforme FR18
            </p>
          </div>
        </div>

        {lastExport && (
          <div className="flex items-center space-x-2 text-sm text-gray-500">
            <CheckCircle className="w-4 h-4 text-green-500" />
            <span>
              Dernier export: {lastExport.toLocaleDateString("fr-FR")}
            </span>
          </div>
        )}
      </div>

      {/* CONFIGURATION RAPPORT */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* FORMAT */}
        <div className="bg-gray-50 rounded-xl p-4">
          <h3 className="font-semibold text-gray-900 mb-3">Format d'export</h3>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(formatConfigs).map(([key, config]) => {
              const Icon = config.icon;
              const isActive = exportConfig.format === key;

              return (
                <button
                  key={key}
                  onClick={() =>
                    setExportConfig((prev) => ({
                      ...prev,
                      format: key as ExportFormat,
                    }))
                  }
                  className={cn(
                    "flex flex-col items-center p-3 rounded-lg border-2 transition-all",
                    isActive
                      ? `${config.color} border-current`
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

        {/* TYPE RAPPORT */}
        <div className="bg-gray-50 rounded-xl p-4">
          <h3 className="font-semibold text-gray-900 mb-3">Type de rapport</h3>
          <div className="space-y-2">
            {Object.entries(reportConfigs).map(([key, config]) => {
              const isActive = exportConfig.reportType === key;

              return (
                <button
                  key={key}
                  onClick={() =>
                    setExportConfig((prev) => ({
                      ...prev,
                      reportType: key as ReportType,
                    }))
                  }
                  className={cn(
                    "w-full text-left p-3 rounded-lg border-2 transition-all",
                    isActive
                      ? "border-blue-500 bg-blue-50 text-blue-700"
                      : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"
                  )}
                >
                  <div className="font-medium text-sm">{config.label}</div>
                  <div className="text-xs text-gray-500">
                    {config.description}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* PLANIFICATION */}
        <div className="bg-gray-50 rounded-xl p-4">
          <h3 className="font-semibold text-gray-900 mb-3">Planification</h3>
          <div className="space-y-2">
            {Object.entries(scheduleConfigs).map(([key, config]) => {
              const isActive = exportConfig.schedule === key;

              return (
                <button
                  key={key}
                  onClick={() =>
                    setExportConfig((prev) => ({
                      ...prev,
                      schedule: key as ScheduleFrequency,
                    }))
                  }
                  className={cn(
                    "w-full text-left p-3 rounded-lg border-2 transition-all",
                    isActive
                      ? "border-purple-500 bg-purple-50 text-purple-700"
                      : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"
                  )}
                >
                  <div className="font-medium text-sm">{config.label}</div>
                  <div className="text-xs text-gray-500">
                    {config.description}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* OPTIONS SUPPLÉMENTAIRES */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        {/* PÉRIODE */}
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <h3 className="font-semibold text-gray-900 mb-3 flex items-center space-x-2">
            <Calendar className="w-4 h-4 text-gray-400" />
            <span>Période</span>
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Début
              </label>
              <input
                type="date"
                value={exportConfig.dateRange.start.toISOString().split("T")[0]}
                onChange={(e) =>
                  setExportConfig((prev) => ({
                    ...prev,
                    dateRange: {
                      ...prev.dateRange,
                      start: new Date(e.target.value),
                    },
                  }))
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Fin
              </label>
              <input
                type="date"
                value={exportConfig.dateRange.end.toISOString().split("T")[0]}
                onChange={(e) =>
                  setExportConfig((prev) => ({
                    ...prev,
                    dateRange: {
                      ...prev.dateRange,
                      end: new Date(e.target.value),
                    },
                  }))
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* OPTIONS */}
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <h3 className="font-semibold text-gray-900 mb-3">Options</h3>
          <div className="space-y-3">
            <label className="flex items-center space-x-3">
              <input
                type="checkbox"
                checked={exportConfig.includeCharts}
                onChange={(e) =>
                  setExportConfig((prev) => ({
                    ...prev,
                    includeCharts: e.target.checked,
                  }))
                }
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700">
                Inclure les graphiques
              </span>
            </label>

            <div className="flex items-center space-x-4">
              <button className="flex items-center space-x-2 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors">
                <Mail className="w-4 h-4" />
                <span className="text-sm">Email</span>
              </button>

              <button className="flex items-center space-x-2 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors">
                <Printer className="w-4 h-4" />
                <span className="text-sm">Imprimer</span>
              </button>

              <button className="flex items-center space-x-2 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors">
                <Cloud className="w-4 h-4" />
                <span className="text-sm">Cloud</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* BOUTON EXPORT */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2 text-sm text-gray-500">
          <FormatIcon className="w-4 h-4" />
          <span>
            {reportConfigs[exportConfig.reportType].label} •
            {formatConfigs[exportConfig.format].label} •
            {scheduleConfigs[exportConfig.schedule || "PONCTUEL"].label}
          </span>
        </div>

        <button
          onClick={handleExport}
          disabled={isGenerating}
          className={cn(
            "flex items-center space-x-2 px-6 py-3 rounded-xl font-medium transition-all",
            isGenerating
              ? "bg-gray-100 text-gray-400 cursor-not-allowed"
              : "bg-green-600 text-white hover:bg-green-700 shadow-sm"
          )}
        >
          {isGenerating ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Génération...</span>
            </>
          ) : (
            <>
              <Download className="w-4 h-4" />
              <span>Exporter le rapport</span>
            </>
          )}
        </button>
      </div>

      {/* STATISTIQUES EXPORT */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-blue-50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-blue-900">
                Rapports générés
              </p>
              <p className="text-2xl font-bold text-blue-600">156</p>
            </div>
            <FileText className="w-8 h-8 text-blue-500" />
          </div>
        </div>

        <div className="bg-green-50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-green-900">Export PDF</p>
              <p className="text-2xl font-bold text-green-600">89</p>
            </div>
            <Download className="w-8 h-8 text-green-500" />
          </div>
        </div>

        <div className="bg-purple-50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-purple-900">Planifiés</p>
              <p className="text-2xl font-bold text-purple-600">23</p>
            </div>
            <Calendar className="w-8 h-8 text-purple-500" />
          </div>
        </div>

        <div className="bg-orange-50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-orange-900">
                Taille moyenne
              </p>
              <p className="text-2xl font-bold text-orange-600">2.3MB</p>
            </div>
            <Cloud className="w-8 h-8 text-orange-500" />
          </div>
        </div>
      </div>
    </div>
  );
}
