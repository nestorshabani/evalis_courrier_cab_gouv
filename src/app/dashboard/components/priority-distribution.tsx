// src/app/dashboard/components/priority-distribution.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from "recharts";
import { useApi } from "@/hooks/useApi";

// TYPES CONFORMES AU SCHEMA PRISMA ET RECHARTS
interface PriorityData {
  name: string;
  value: number;
  color: string;
  description: string;
  [key: string]: string | number;
}

interface PriorityStatsResponse {
  totalDossiers: number;
  distribution: PriorityData[];
  periode: {
    debut: string;
    fin: string;
  };
}

interface PriorityDistributionProps {
  coordinationId?: string;
  className?: string;
}

interface TooltipPayload {
  name: string;
  value: number;
  color: string;
  description?: string;
  payload?: PriorityData;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayload[];
}

const CustomTooltip = ({ active, payload }: CustomTooltipProps) => {
  if (active && payload && payload.length) {
    const data = payload[0];
    return (
      <div className="bg-white p-4 rounded-xl shadow-lg border border-gray-200 backdrop-blur-sm min-w-[200px]">
        <div className="flex items-center space-x-3 mb-2">
          <div
            className="w-4 h-4 rounded-full"
            style={{ backgroundColor: data.color }}
          />
          <span className="font-semibold text-gray-900 text-sm">
            {data.name}
          </span>
        </div>
        <div className="space-y-1">
          <div className="flex justify-between items-center">
            <span className="text-gray-600 text-sm">Dossiers:</span>
            <span className="font-bold text-gray-900">{data.value}%</span>
          </div>
          {data.description && (
            <p className="text-xs text-gray-500 mt-2 leading-relaxed">
              {data.description}
            </p>
          )}
        </div>
      </div>
    );
  }
  return null;
};

export default function PriorityDistribution({
  coordinationId,
}: PriorityDistributionProps) {
  const [data, setData] = useState<PriorityData[]>([]);
  const [totalDossiers, setTotalDossiers] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { get } = useApi();

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const url = `/api/statistiques/priorites${
        coordinationId ? `?coordinationId=${coordinationId}` : ""
      }`;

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

        const responseData = result.data as PriorityStatsResponse;
        if (
          !responseData.distribution ||
          !Array.isArray(responseData.distribution)
        ) {
          setError("Format de données invalide");
          return;
        }

        setData(responseData.distribution);
        setTotalDossiers(responseData.totalDossiers);
        return;
      }

      // CAS 2: Réponse directe avec les données (sans wrapper)
      const directData = result as unknown as PriorityStatsResponse;
      if (
        directData.distribution &&
        Array.isArray(directData.distribution) &&
        directData.totalDossiers !== undefined
      ) {
        setData(directData.distribution);
        setTotalDossiers(directData.totalDossiers);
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
  }, [coordinationId, get]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (error) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="text-center text-red-600 py-8">
          <div className="text-lg font-semibold mb-2">
            Distribution des Priorités
          </div>
          <p className="text-sm mb-4">
            Erreur lors du chargement de la distribution
          </p>
          <p className="text-xs text-gray-600 mb-4 max-w-sm mx-auto">{error}</p>
          <button
            onClick={fetchData}
            className="mt-2 px-4 py-2 bg-red-100 text-red-700 rounded-xl hover:bg-red-200 transition-colors text-sm"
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
        <div className="text-center mb-4">
          <h3 className="text-lg font-semibold text-gray-900 mb-1">
            Distribution des Priorités
          </h3>
        </div>
        <div className="flex items-center justify-center h-64">
          <div className="animate-pulse text-gray-400">
            Chargement des priorités...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
      {/* En-tête du graphique */}
      <div className="text-center mb-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-1">
          Distribution des Priorités
        </h3>
        <p className="text-sm text-gray-500">
          {totalDossiers} dossiers analysés (30 derniers jours)
        </p>
      </div>

      {data.length === 0 || totalDossiers === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500 mb-2">Aucune donnée disponible</p>
          <p className="text-xs text-gray-400">
            Aucun dossier trouvé pour la période sélectionnée
          </p>
        </div>
      ) : (
        <>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={70}
                outerRadius={100}
                paddingAngle={2}
                dataKey="value"
                startAngle={90}
                endAngle={-270}
                animationBegin={0}
                animationDuration={800}
              >
                {data.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.color}
                    stroke="#FFFFFF"
                    strokeWidth={2}
                    className="hover:opacity-80 transition-opacity cursor-pointer"
                  />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend
                verticalAlign="bottom"
                height={60}
                iconType="circle"
                iconSize={10}
                formatter={(value) => (
                  <span className="text-xs text-gray-600 font-medium">
                    {value}
                  </span>
                )}
                wrapperStyle={{
                  paddingTop: "20px",
                }}
              />
            </PieChart>
          </ResponsiveContainer>

          {/* Indicateurs de performance */}
          <div className="mt-4 grid grid-cols-2 gap-3 text-center">
            <div className="bg-red-50 rounded-lg p-3 border border-red-200">
              <div className="text-red-600 font-bold text-lg">
                {data.find((d) => d.name === "Urgent")?.value || 0}%
              </div>
              <div className="text-red-700 text-xs font-medium">Urgents</div>
            </div>
            <div className="bg-green-50 rounded-lg p-3 border border-green-200">
              <div className="text-green-600 font-bold text-lg">
                {data.find((d) => d.name === "Basse")?.value || 0}%
              </div>
              <div className="text-green-700 text-xs font-medium">
                Faible priorité
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
