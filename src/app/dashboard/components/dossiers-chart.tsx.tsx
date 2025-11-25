// src/app/dashboard/components/dossiers-chart.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { useApi } from "@/hooks/useApi";

// TYPES CONFORMES AU SCHEMA PRISMA
interface EvolutionDataPoint {
  date: string;
  dossiersReçus: number;
  dossiersTraités: number;
  dossiersEnRetard: number;
  tauxTraitement: number;
}

interface EvolutionStatsResponse {
  periode: {
    debut: string;
    fin: string;
  };
  data: EvolutionDataPoint[];
  totalDossiers: {
    reçus: number;
    traités: number;
    enRetard: number;
    tauxMoyenTraitement: number;
  };
}

interface DossiersChartProps {
  coordinationId?: string;
  className?: string;
}

// Couleurs cohérentes avec notre charte graphique
const CHART_COLORS = {
  reçus: "#3B82F6", // Bleu institutionnel
  traités: "#10B981", // Vert succès
  retard: "#EF4444", // Rouge alerte
  taux: "#8B5CF6", // Violet indicateur
};

interface TooltipPayload {
  color: string;
  dataKey: string;
  value: number;
  name: string;
  stroke?: string;
  strokeWidth?: number;
  fill?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayload[];
  label?: string;
}

const CustomTooltip = ({ active, payload, label }: CustomTooltipProps) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white p-4 rounded-xl shadow-lg border border-gray-200 backdrop-blur-sm">
        <p className="font-semibold text-gray-900 mb-2">{label}</p>
        <div className="space-y-1">
          {payload.map((entry, index) => (
            <div key={index} className="flex items-center space-x-2 text-sm">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              <span className="text-gray-600">{entry.name}:</span>
              <span className="font-semibold text-gray-900">
                {entry.value}
                {entry.dataKey === "tauxTraitement" && "%"}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
};

export default function DossiersChart({ coordinationId }: DossiersChartProps) {
  const [data, setData] = useState<EvolutionDataPoint[]>([]);
  const [periode, setPeriode] = useState<"7j" | "30j">("7j");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [totaux, setTotaux] = useState({
    reçus: 0,
    traités: 0,
    enRetard: 0,
    tauxMoyenTraitement: 0,
  });
  const { get } = useApi();

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const url = `/api/statistiques/evolution?periode=${periode}${
        coordinationId ? `&coordinationId=${coordinationId}` : ""
      }`;

      // CORRECTION : Utilisation du hook useApi pour l'authentification
      const result = await get(url);

      // CORRECTION : Gestion robuste de tous les cas de réponse
      if (!result) {
        setError("Aucune réponse du serveur");
        return;
      }

      // CAS 1: Réponse avec structure {success, data, error}
      if (typeof result.success === "boolean") {
        if (!result.success) {
          setError(result.error || "Erreur inconnue de l'API");
          return;
        }

        if (!result.data) {
          setError("Données manquantes dans la réponse");
          return;
        }

        const responseData = result.data as EvolutionStatsResponse;
        if (!responseData.data || !Array.isArray(responseData.data)) {
          setError("Format de données invalide");
          return;
        }

        setData(responseData.data);
        setTotaux(responseData.totalDossiers);
        return;
      }

      // CAS 2: Réponse directe avec les données (sans wrapper)
      const directData = result as unknown as EvolutionStatsResponse;
      if (
        directData.data &&
        Array.isArray(directData.data) &&
        directData.totalDossiers
      ) {
        setData(directData.data);
        setTotaux(directData.totalDossiers);
        return;
      }

      // CAS 3: Structure inattendue
      setError("Format de réponse inattendu de l'API");
    } catch (err) {
      console.error("Erreur inattendue:", err);
      setError("Erreur inattendue lors du chargement");
    } finally {
      setLoading(false);
    }
  }, [periode, coordinationId, get]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (error) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="text-center text-red-600 py-8">
          <p>Erreur lors du chargement du graphique</p>
          <p className="text-sm text-gray-600 mb-4">{error}</p>
          <button
            onClick={fetchData}
            className="mt-4 px-4 py-2 bg-red-100 text-red-700 rounded-xl hover:bg-red-200 transition-colors"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-center justify-center h-64">
          <div className="animate-pulse text-gray-400">
            Chargement des données...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
      {/* EN-TÊTE AVEC SÉLECTION DE PÉRIODE */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-bold text-gray-900">
            Évolution des Dossiers
          </h3>
          <p className="text-sm text-gray-500">
            {periode === "7j" ? "7 derniers jours" : "30 derniers jours"}
          </p>
        </div>

        <select
          value={periode}
          onChange={(e) => setPeriode(e.target.value as "7j" | "30j")}
          disabled={loading}
          className="px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:opacity-50"
        >
          <option value="7j">7 derniers jours</option>
          <option value="30j">30 derniers jours</option>
        </select>
      </div>

      {/* INDICATEURS RAPIDES */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="text-center p-3 bg-blue-50 rounded-lg">
          <div className="text-xl font-bold text-blue-900">{totaux.reçus}</div>
          <p className="text-xs text-blue-700">Reçus</p>
        </div>
        <div className="text-center p-3 bg-green-50 rounded-lg">
          <div className="text-xl font-bold text-green-900">
            {totaux.traités}
          </div>
          <p className="text-xs text-green-700">Traités</p>
        </div>
        <div className="text-center p-3 bg-red-50 rounded-lg">
          <div className="text-xl font-bold text-red-900">
            {totaux.enRetard}
          </div>
          <p className="text-xs text-red-700">En retard</p>
        </div>
        <div className="text-center p-3 bg-purple-50 rounded-lg">
          <div className="text-xl font-bold text-purple-900">
            {totaux.tauxMoyenTraitement}%
          </div>
          <p className="text-xs text-purple-700">Taux traitement</p>
        </div>
      </div>

      {/* GRAPHIQUE */}
      <div className="w-full h-full">
        <ResponsiveContainer width="100%" height={320}>
          <LineChart
            data={data}
            margin={{ top: 20, right: 30, left: 20, bottom: 10 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#E5E7EB"
              opacity={0.5}
            />
            <XAxis
              dataKey="date"
              tick={{ fill: "#6B7280", fontSize: 12 }}
              axisLine={{ stroke: "#E5E7EB" }}
              tickLine={{ stroke: "#E5E7EB" }}
            />
            <YAxis
              tick={{ fill: "#6B7280", fontSize: 12 }}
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
                <span className="text-sm text-gray-600 font-medium">
                  {value}
                </span>
              )}
            />

            {/* Ligne des dossiers reçus */}
            <Line
              type="monotone"
              dataKey="dossiersReçus"
              stroke={CHART_COLORS.reçus}
              strokeWidth={2.5}
              dot={{
                fill: CHART_COLORS.reçus,
                strokeWidth: 2,
                r: 4,
                stroke: "#ffffff",
              }}
              activeDot={{
                r: 6,
                stroke: CHART_COLORS.reçus,
                strokeWidth: 2,
                fill: "#ffffff",
              }}
              name="Dossiers Reçus"
            />

            {/* Ligne des dossiers traités */}
            <Line
              type="monotone"
              dataKey="dossiersTraités"
              stroke={CHART_COLORS.traités}
              strokeWidth={2.5}
              dot={{
                fill: CHART_COLORS.traités,
                strokeWidth: 2,
                r: 4,
                stroke: "#ffffff",
              }}
              activeDot={{
                r: 6,
                stroke: CHART_COLORS.traités,
                strokeWidth: 2,
                fill: "#ffffff",
              }}
              name="Dossiers Traités"
            />

            {/* Ligne des dossiers en retard */}
            <Line
              type="monotone"
              dataKey="dossiersEnRetard"
              stroke={CHART_COLORS.retard}
              strokeWidth={2.5}
              dot={{
                fill: CHART_COLORS.retard,
                strokeWidth: 2,
                r: 4,
                stroke: "#ffffff",
              }}
              activeDot={{
                r: 6,
                stroke: CHART_COLORS.retard,
                strokeWidth: 2,
                fill: "#ffffff",
              }}
              name="Dossiers en Retard"
            />

            {/* Ligne du taux de traitement */}
            <Line
              type="monotone"
              dataKey="tauxTraitement"
              stroke={CHART_COLORS.taux}
              strokeWidth={2}
              strokeDasharray="5 5"
              dot={false}
              activeDot={false}
              name="Taux de Traitement (%)"
            />
          </LineChart>
        </ResponsiveContainer>

        {/* LÉGENDE CONTEXTUELLE */}
        <div className="mt-4 flex items-center justify-center space-x-6 text-xs text-gray-500">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-full bg-blue-500" />
            <span>Dossiers entrants</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-full bg-green-500" />
            <span>Dossiers traités</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <span>Dossiers en retard</span>
          </div>
        </div>
      </div>
    </div>
  );
}
