// src/app/dashboard/directeur-cabinet/rapports/components/rapport-list-item.tsx
"use client";

import {
  LucideIcon,
  FileText,
  CheckCircle,
  Clock,
  Download,
  Eye,
  Calendar,
} from "lucide-react";
import { useRouter } from "next/navigation";

interface RapportListItemProps {
  rapport: {
    id: string;
    periode: string;
    dateDebut: string;
    dateFin: string;
    titre: string;
    totalDossiersTraites: number;
    tauxTraitement: number;
    delaiMoyenTraitement: number;
    totalDossiersEntrants?: number;
    tauxRespectDelais?: number;
  };
  isSelected: boolean;
  onSelect: () => void;
  onExport: (format: "PDF" | "EXCEL") => void;
}

export default function RapportListItem({
  rapport,
  isSelected,
  onSelect,
  onExport,
}: RapportListItemProps) {
  const router = useRouter();

  const getIconPeriode = (periode: string): LucideIcon => {
    switch (periode) {
      case "HEBDOMADAIRE":
        return Calendar;
      case "MENSUEL":
        return FileText;
      case "TRIMESTRIEL":
        return FileText;
      case "ANNUEL":
        return FileText;
      default:
        return FileText;
    }
  };

  const getPeriodeColor = (periode: string) => {
    switch (periode) {
      case "HEBDOMADAIRE":
        return "bg-purple-100 text-purple-600";
      case "MENSUEL":
        return "bg-blue-100 text-blue-600";
      case "TRIMESTRIEL":
        return "bg-green-100 text-green-600";
      case "ANNUEL":
        return "bg-orange-100 text-orange-600";
      default:
        return "bg-gray-100 text-gray-600";
    }
  };

  const IconPeriode = getIconPeriode(rapport.periode);
  const periodeColor = getPeriodeColor(rapport.periode);

  return (
    <div
      className={`p-6 hover:bg-gray-50 cursor-pointer transition-colors ${
        isSelected ? "bg-blue-50 border-l-4 border-l-blue-600" : ""
      }`}
      onClick={onSelect}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className={`p-3 rounded-xl ${periodeColor}`}>
            <IconPeriode className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <div className="flex items-center space-x-3 mb-1">
              <h4 className="text-lg font-semibold text-gray-900">
                {rapport.titre}
              </h4>
              <span
                className={`px-2 py-1 rounded-full text-xs font-medium ${periodeColor}`}
              >
                {rapport.periode.toLowerCase()}
              </span>
            </div>
            <p className="text-sm text-gray-600 mb-3">
              Période du{" "}
              {new Date(rapport.dateDebut).toLocaleDateString("fr-FR")} au{" "}
              {new Date(rapport.dateFin).toLocaleDateString("fr-FR")}
            </p>
            <div className="flex items-center space-x-6 mt-2 text-sm text-gray-500">
              <span className="flex items-center space-x-1">
                <FileText className="w-4 h-4" />
                <span>
                  {rapport.totalDossiersTraites.toLocaleString("fr-FR")} traités
                  {rapport.totalDossiersEntrants &&
                    ` / ${rapport.totalDossiersEntrants.toLocaleString(
                      "fr-FR"
                    )} entrants`}
                </span>
              </span>
              <span className="flex items-center space-x-1">
                <CheckCircle className="w-4 h-4" />
                <span>{rapport.tauxTraitement.toFixed(1)}% traitement</span>
              </span>
              <span className="flex items-center space-x-1">
                <Clock className="w-4 h-4" />
                <span>
                  {rapport.delaiMoyenTraitement.toFixed(1)} jours moyen
                </span>
              </span>
              {rapport.tauxRespectDelais && (
                <span className="flex items-center space-x-1">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  <span>
                    {rapport.tauxRespectDelais.toFixed(1)}% délais respectés
                  </span>
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onExport("PDF");
            }}
            className="px-3 py-2 border border-red-300 text-red-700 rounded-lg hover:bg-red-50 transition-colors flex items-center space-x-2"
            title="Exporter en PDF"
          >
            <Download className="w-4 h-4" />
            <span>PDF</span>
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onExport("EXCEL");
            }}
            className="px-3 py-2 border border-green-300 text-green-700 rounded-lg hover:bg-green-50 transition-colors flex items-center space-x-2"
            title="Exporter en Excel"
          >
            <Download className="w-4 h-4" />
            <span>Excel</span>
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              router.push(
                `/dashboard/directeur-cabinet/rapports/${rapport.id}`
              );
            }}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
            title="Voir le rapport détaillé"
          >
            <Eye className="w-4 h-4" />
            <span>Détails</span>
          </button>
        </div>
      </div>
    </div>
  );
}
