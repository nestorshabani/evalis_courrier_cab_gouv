"use client";

import { useState, useEffect } from "react";
import {
  Users,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertTriangle,
  Search,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface TeamMember {
  id: string;
  nom: string;
  prenom: string;
  role: string;
  coordination: string;
  dossiersTraites: number;
  delaiMoyen: number;
  tauxRespectDelais: number;
  performance: number;
  statut: "actif" | "en-pause" | "absent";
}

interface TeamPerformanceProps {
  initialData?: TeamMember[];
}

export default function TeamPerformance({
  initialData = [],
}: TeamPerformanceProps) {
  const [data, setData] = useState<TeamMember[]>(initialData);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRole, setFilterRole] = useState("all");
  const [sortBy, setSortBy] = useState<keyof TeamMember>("performance");
  const [isLoading, setIsLoading] = useState(!initialData.length);

  useEffect(() => {
    if (!initialData.length) {
      loadPerformanceData();
    }
  }, [initialData.length]);

  const loadPerformanceData = async () => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem("auth-token");

      const response = await fetch("/api/statistiques/performance-equipe", {
        headers: {
          "Authorization": "Bearer " + token,
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const performanceData = await response.json();
        setData(performanceData);
      }
    } catch (error) {
      console.error("Erreur chargement performance:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredData = data
    .filter(
      (member) =>
        member.nom.toLowerCase().includes(searchTerm.toLowerCase()) ||
        member.prenom.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .filter((member) => filterRole === "all" || member.role === filterRole)
    .sort((a, b) => {
      if (sortBy === "performance") return b.performance - a.performance;
      if (sortBy === "dossiersTraites")
        return b.dossiersTraites - a.dossiersTraites;
      if (sortBy === "delaiMoyen") return a.delaiMoyen - b.delaiMoyen;
      if (sortBy === "tauxRespectDelais")
        return b.tauxRespectDelais - a.tauxRespectDelais;
      return 0;
    });

  const getPerformanceColor = (score: number) => {
    if (score >= 90) return "text-green-600 bg-green-50";
    if (score >= 70) return "text-blue-600 bg-blue-50";
    if (score >= 50) return "text-yellow-600 bg-yellow-50";
    return "text-red-600 bg-red-50";
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-gray-100 rounded-xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
      {/* En-tête */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center">
            <Users className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              Performance de l'Équipe
            </h2>
            <p className="text-sm text-gray-500">
              Suivi individuel et collectif
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          {/* Recherche */}
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <input
              type="text"
              placeholder="Rechercher..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Filtre */}
          <select
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">Tous les rôles</option>
            <option value="CONSEILLER">Conseillers</option>
            <option value="CHARGE_ETUDES">Chargés d'études</option>
          </select>
        </div>
      </div>

      {/* Tableau des performances */}
      <div className="overflow-hidden rounded-xl border border-gray-200">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left py-4 px-6 text-sm font-semibold text-gray-900">
                Membre
              </th>
              <th className="text-left py-4 px-6 text-sm font-semibold text-gray-900">
                Rôle
              </th>
              <th
                className="text-left py-4 px-6 text-sm font-semibold text-gray-900 cursor-pointer"
                onClick={() => setSortBy("dossiersTraites")}
              >
                Dossiers traités
              </th>
              <th
                className="text-left py-4 px-6 text-sm font-semibold text-gray-900 cursor-pointer"
                onClick={() => setSortBy("delaiMoyen")}
              >
                Délai moyen
              </th>
              <th
                className="text-left py-4 px-6 text-sm font-semibold text-gray-900 cursor-pointer"
                onClick={() => setSortBy("tauxRespectDelais")}
              >
                Respect délais
              </th>
              <th
                className="text-left py-4 px-6 text-sm font-semibold text-gray-900 cursor-pointer"
                onClick={() => setSortBy("performance")}
              >
                Performance
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {filteredData.map((member) => (
              <tr
                key={member.id}
                className="hover:bg-gray-50 transition-colors"
              >
                <td className="py-4 px-6">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center">
                      <span className="text-sm font-semibold text-white">
                        {member.prenom.charAt(0)}
                        {member.nom.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">
                        {member.prenom} {member.nom}
                      </p>
                      <p className="text-sm text-gray-500">
                        {member.coordination}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="py-4 px-6">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    {member.role}
                  </span>
                </td>
                <td className="py-4 px-6">
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span className="font-semibold text-gray-900">
                      {member.dossiersTraites}
                    </span>
                  </div>
                </td>
                <td className="py-4 px-6">
                  <div className="flex items-center space-x-2">
                    <Clock className="w-4 h-4 text-orange-500" />
                    <span
                      className={cn(
                        "font-semibold",
                        member.delaiMoyen > 48
                          ? "text-red-600"
                          : "text-gray-900"
                      )}
                    >
                      {member.delaiMoyen}h
                    </span>
                  </div>
                </td>
                <td className="py-4 px-6">
                  <div className="flex items-center space-x-2">
                    <span
                      className={cn(
                        "font-semibold",
                        member.tauxRespectDelais < 80
                          ? "text-red-600"
                          : "text-green-600"
                      )}
                    >
                      {member.tauxRespectDelais}%
                    </span>
                  </div>
                </td>
                <td className="py-4 px-6">
                  <div
                    className={cn(
                      "px-3 py-1 rounded-full text-sm font-semibold text-center",
                      getPerformanceColor(member.performance)
                    )}
                  >
                    {member.performance}%
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Résumé avec données RÉELLES */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-blue-50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-blue-900">
                Performance moyenne
              </p>
              <p className="text-2xl font-bold text-blue-600">
                {data.length > 0
                  ? Math.round(
                      data.reduce((acc, curr) => acc + curr.performance, 0) /
                        data.length
                    )
                  : 0}
                %
              </p>
            </div>
            <TrendingUp className="w-8 h-8 text-blue-500" />
          </div>
        </div>

        <div className="bg-green-50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-green-900">
                Dossiers traités
              </p>
              <p className="text-2xl font-bold text-green-600">
                {data.reduce((acc, curr) => acc + curr.dossiersTraites, 0)}
              </p>
            </div>
            <CheckCircle className="w-8 h-8 text-green-500" />
          </div>
        </div>

        <div className="bg-orange-50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-orange-900">Délai moyen</p>
              <p className="text-2xl font-bold text-orange-600">
                {data.length > 0
                  ? Math.round(
                      data.reduce((acc, curr) => acc + curr.delaiMoyen, 0) /
                        data.length
                    )
                  : 0}
                h
              </p>
            </div>
            <Clock className="w-8 h-8 text-orange-500" />
          </div>
        </div>

        <div className="bg-red-50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-red-900">En retard</p>
              <p className="text-2xl font-bold text-red-600">
                {data.filter((m) => m.tauxRespectDelais < 80).length}
              </p>
            </div>
            <AlertTriangle className="w-8 h-8 text-red-500" />
          </div>
        </div>
      </div>
    </div>
  );
}
