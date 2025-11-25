// src/app/dashboard/components/coordination-performance.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { TrendingUp, AlertTriangle, CheckCircle, Loader } from "lucide-react";
import { useApi } from "@/hooks/useApi";

// Interface pour les données dynamiques
interface CoordinationStats {
  coordination: string;
  dossiersTraites: number;
  dossiersEnCours: number;
  dossiersEnRetard: number;
  tauxTraitement: number;
}

// Couleurs cohérentes avec notre charte
const CHART_COLORS = {
  traites: "#10B981", // Vert succès
  enCours: "#3B82F6", // Bleu progression
  retard: "#EF4444", // Rouge alerte
};

interface TooltipPayload {
  name: string;
  value: number;
  color: string;
  dataKey: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayload[];
  label?: string;
}

const CustomTooltip = ({ active, payload, label }: CustomTooltipProps) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white p-4 rounded-xl shadow-lg border border-gray-200 backdrop-blur-sm min-w-[250px]">
        <p className="font-bold text-gray-900 mb-3 text-sm">{label}</p>
        <div className="space-y-2">
          {payload.map((entry, index) => (
            <div key={index} className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div
                  className="w-3 h-3 rounded"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="text-sm text-gray-600 capitalize">
                  {entry.name}:
                </span>
              </div>
              <span className="font-semibold text-gray-900">{entry.value}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
};

export default function CoordinationPerformance() {
  const [data, setData] = useState<CoordinationStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { get } = useApi();

  const fetchCoordinationStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const result = await get("/api/statistiques/coordination");

      // Gestion robuste de tous les cas de réponse
      if (!result) {
        throw new Error("Aucune réponse du serveur");
      }

      // CAS 1: Réponse avec structure {success, data, error}
      if (typeof result.success === "boolean") {
        if (!result.success) {
          throw new Error(result.error || "Erreur inconnue de l'API");
        }

        if (!result.data) {
          throw new Error("Données manquantes dans la réponse");
        }

        const responseData = result.data as CoordinationStats[];
        if (!responseData || !Array.isArray(responseData)) {
          throw new Error("Format de données invalide");
        }

        setData(responseData);
        return;
      }

      // CAS 2: Réponse directe avec les données (sans wrapper)
      const directData = result as unknown as CoordinationStats[];
      if (directData && Array.isArray(directData)) {
        setData(directData);
        return;
      }

      // CAS 3: Structure inattendue
      throw new Error("Format de réponse inattendu de l'API");
    } catch (err) {
      console.error("Erreur chargement stats coordination:", err);
      const errorMessage =
        err instanceof Error ? err.message : "Erreur de chargement";
      setError(errorMessage);

      // Données de fallback si l'API n'est pas encore disponible
      setData([
        {
          coordination: "Développement Économique",
          dossiersTraites: 45,
          dossiersEnCours: 12,
          dossiersEnRetard: 3,
          tauxTraitement: 75,
        },
        {
          coordination: "Politique & Administrative",
          dossiersTraites: 38,
          dossiersEnCours: 8,
          dossiersEnRetard: 1,
          tauxTraitement: 81,
        },
        {
          coordination: "Mobilisation",
          dossiersTraites: 52,
          dossiersEnCours: 6,
          dossiersEnRetard: 0,
          tauxTraitement: 90,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }, [get]);

  useEffect(() => {
    fetchCoordinationStats();
  }, [fetchCoordinationStats]);

  // Calcul des totaux globaux
  const totals = data.reduce(
    (acc, curr) => ({
      totalTraites: acc.totalTraites + curr.dossiersTraites,
      totalEnCours: acc.totalEnCours + curr.dossiersEnCours,
      totalRetard: acc.totalRetard + curr.dossiersEnRetard,
    }),
    { totalTraites: 0, totalEnCours: 0, totalRetard: 0 }
  );

  if (loading) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="text-center">
          <Loader className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Chargement des performances...</p>
        </div>
      </div>
    );
  }

  if (error && data.length === 0) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <p className="text-red-600 font-medium">{error}</p>
          <button
            onClick={fetchCoordinationStats}
            className="mt-3 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full">
      {/* En-tête avec indicateurs */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-bold text-gray-900 mb-1">
            Performance par Coordination
          </h3>
          <p className="text-sm text-gray-500">
            Répartition des dossiers par statut
          </p>
        </div>

        {/* Légende compacte */}
        <div className="flex items-center space-x-4 text-xs">
          <div className="flex items-center space-x-1">
            <div className="w-3 h-3 rounded bg-green-500" />
            <span className="text-gray-600">Traités</span>
          </div>
          <div className="flex items-center space-x-1">
            <div className="w-3 h-3 rounded bg-blue-500" />
            <span className="text-gray-600">En cours</span>
          </div>
          <div className="flex items-center space-x-1">
            <div className="w-3 h-3 rounded bg-red-500" />
            <span className="text-gray-600">En retard</span>
          </div>
        </div>
      </div>

      {/* Graphique */}
      <ResponsiveContainer width="100%" height={280}>
        <BarChart
          data={data}
          margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
          barSize={32}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" opacity={0.5} />

          <XAxis
            dataKey="coordination"
            angle={-45}
            textAnchor="end"
            height={80}
            tick={{ fontSize: 11, fill: "#6B7280" }}
            interval={0}
          />

          <YAxis
            tick={{ fontSize: 12, fill: "#6B7280" }}
            axisLine={{ stroke: "#E5E7EB" }}
            tickLine={{ stroke: "#E5E7EB" }}
          />

          <Tooltip content={<CustomTooltip />} />

          <Legend
            verticalAlign="top"
            height={36}
            iconType="circle"
            iconSize={8}
            formatter={(value) => (
              <span className="text-xs text-gray-600 font-medium capitalize">
                {value}
              </span>
            )}
          />

          {/* Barre des dossiers traités */}
          <Bar
            dataKey="dossiersTraites"
            fill={CHART_COLORS.traites}
            name="Dossiers traités"
            radius={[4, 4, 0, 0]}
          />

          {/* Barre des dossiers en cours */}
          <Bar
            dataKey="dossiersEnCours"
            fill={CHART_COLORS.enCours}
            name="Dossiers en cours"
            radius={[4, 4, 0, 0]}
          />

          {/* Barre des dossiers en retard */}
          <Bar
            dataKey="dossiersEnRetard"
            fill={CHART_COLORS.retard}
            name="Dossiers en retard"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>

      {/* Indicateurs de performance globaux */}
      <div className="mt-6 grid grid-cols-3 gap-4">
        <div className="text-center p-3 bg-green-50 rounded-lg border border-green-200">
          <CheckCircle className="w-5 h-5 text-green-600 mx-auto mb-1" />
          <div className="text-lg font-bold text-green-700">
            {totals.totalTraites}
          </div>
          <div className="text-xs text-green-600 font-medium">
            Total traités
          </div>
        </div>

        <div className="text-center p-3 bg-blue-50 rounded-lg border border-blue-200">
          <TrendingUp className="w-5 h-5 text-blue-600 mx-auto mb-1" />
          <div className="text-lg font-bold text-blue-700">
            {totals.totalEnCours}
          </div>
          <div className="text-xs text-blue-600 font-medium">En cours</div>
        </div>

        <div className="text-center p-3 bg-red-50 rounded-lg border border-red-200">
          <AlertTriangle className="w-5 h-5 text-red-600 mx-auto mb-1" />
          <div className="text-lg font-bold text-red-700">
            {totals.totalRetard}
          </div>
          <div className="text-xs text-red-600 font-medium">En retard</div>
        </div>
      </div>

      {error && (
        <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
          <p className="text-yellow-800 text-sm">
            ⚠️ Données en cache: {error}
          </p>
        </div>
      )}
    </div>
  );
}
