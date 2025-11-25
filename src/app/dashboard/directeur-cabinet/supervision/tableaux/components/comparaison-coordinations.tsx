//src/app/dashboard/directeur-cabinet/supervision/tableaux/components/comparaison-coordinations.tsx

"use client";

import { TrendingUp, TrendingDown, Minus, Users, FileText } from "lucide-react";

interface PerformanceCoordination {
  id: string;
  nom: string;
  couleur: string;
  responsable: string;
  statistiques: {
    totalDossiers: number;
    dossiersEnAttente: number;
    dossiersEnCours: number;
    dossiersValides: number;
    dossiersEnRetard: number;
    tauxValidation: number;
    delaiMoyenTraitement: number;
  };
  membres: number;
  performanceMoyenne: number;
}

interface Props {
  coordinations: PerformanceCoordination[];
  onCoordinationClick?: (coordination: PerformanceCoordination) => void;
}

export default function ComparaisonCoordinations({ coordinations, onCoordinationClick }: Props) {
  const getCouleurPerformance = (performance: number) => {
    if (performance >= 80) return "text-green-600 bg-green-100";
    if (performance >= 60) return "text-yellow-600 bg-yellow-100";
    if (performance >= 40) return "text-orange-600 bg-orange-100";
    return "text-red-600 bg-red-100";
  };

  const getIconTendance = (position: number, total: number) => {
    const pourcentage = (position / total) * 100;
    if (pourcentage <= 25) return <TrendingUp className="w-4 h-4 text-green-600" />;
    if (pourcentage >= 75) return <TrendingDown className="w-4 h-4 text-red-600" />;
    return <Minus className="w-4 h-4 text-gray-600" />;
  };

  const getLabelPerformance = (performance: number) => {
    if (performance >= 80) return "Excellente";
    if (performance >= 60) return "Bonne";
    if (performance >= 40) return "Moyenne";
    return "À améliorer";
  };

  return (
    <div className="space-y-6">
      {/* Classement des coordinations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {coordinations.map((coordination, index) => (
          <div
            key={coordination.id}
            className="bg-white rounded-2xl border border-gray-200 p-6 hover:shadow-md transition-shadow cursor-pointer"
            onClick={() => onCoordinationClick?.(coordination)}
          >
            {/* En-tête avec classement */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div 
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: coordination.couleur }}
                ></div>
                <h3 className="font-semibold text-gray-900">
                  {coordination.nom}
                </h3>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-2xl font-bold text-gray-400">
                  #{index + 1}
                </span>
                {getIconTendance(index, coordinations.length)}
              </div>
            </div>

            {/* Performance principale */}
            <div className="text-center mb-6">
              <div className={`text-3xl font-bold mb-2 ${getCouleurPerformance(coordination.performanceMoyenne)}`}>
                {coordination.performanceMoyenne}%
              </div>
              <div className="text-sm text-gray-600">
                {getLabelPerformance(coordination.performanceMoyenne)}
              </div>
            </div>

            {/* Indicateurs clés */}
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="text-center">
                <div className="flex items-center justify-center space-x-1 text-gray-600 mb-1">
                  <Users className="w-4 h-4" />
                  <span className="text-sm">Membres</span>
                </div>
                <div className="font-semibold text-gray-900">
                  {coordination.membres}
                </div>
              </div>
              <div className="text-center">
                <div className="flex items-center justify-center space-x-1 text-gray-600 mb-1">
                  <FileText className="w-4 h-4" />
                  <span className="text-sm">Dossiers</span>
                </div>
                <div className="font-semibold text-gray-900">
                  {coordination.statistiques.totalDossiers}
                </div>
              </div>
            </div>

            {/* Statistiques détaillées */}
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Taux validation</span>
                <span className={`font-medium ${coordination.statistiques.tauxValidation >= 80 ? 'text-green-600' : coordination.statistiques.tauxValidation >= 60 ? 'text-yellow-600' : 'text-red-600'}`}>
                  {coordination.statistiques.tauxValidation}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Délai moyen</span>
                <span className="font-medium">
                  {coordination.statistiques.delaiMoyenTraitement}j
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">En retard</span>
                <span className={`font-medium ${coordination.statistiques.dossiersEnRetard === 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {coordination.statistiques.dossiersEnRetard}
                </span>
              </div>
            </div>

            {/* Responsable */}
            <div className="mt-4 pt-4 border-t border-gray-100">
              <div className="text-xs text-gray-600">
                Responsable: <span className="font-medium">{coordination.responsable}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Résumé comparatif */}
      {coordinations.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Synthèse Comparative
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">
                {Math.round(coordinations.reduce((acc, c) => acc + c.performanceMoyenne, 0) / coordinations.length)}%
              </div>
              <div className="text-sm text-gray-600">Performance moyenne</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">
                {coordinations.reduce((acc, c) => acc + c.statistiques.totalDossiers, 0)}
              </div>
              <div className="text-sm text-gray-600">Dossiers totaux</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">
                {coordinations.reduce((acc, c) => acc + c.statistiques.dossiersEnRetard, 0)}
              </div>
              <div className="text-sm text-gray-600">Dossiers en retard</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">
                {coordinations.reduce((acc, c) => acc + c.membres, 0)}
              </div>
              <div className="text-sm text-gray-600">Total collaborateurs</div>
            </div>
          </div>
        </div>
      )}

      {/* Aucune donnée */}
      {coordinations.length === 0 && (
        <div className="text-center py-12">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8 text-gray-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Aucune donnée de coordination
          </h3>
          <p className="text-gray-600">
            Les données de performance des coordinations ne sont pas encore disponibles.
          </p>
        </div>
      )}
    </div>
  );
}