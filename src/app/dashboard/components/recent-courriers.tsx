"use client";

import { useState, useEffect } from "react";
import { FileText, Clock, Building, User, Calendar } from "lucide-react";
import { useApi } from "@/hooks/useApi";

interface Courrier {
  id: string;
  numero: string;
  objet: string;
  typeExpediteur: string;
  nomExpediteur: string;
  dateCreation: string;
  coordination: {
    nom: string;
    couleur?: string;
  };
  statut: string;
}

interface CourriersResponse {
  success: boolean;
  data: {
    courriers: Courrier[];
  };
}

export default function RecentCourriers() {
  const { apiCall } = useApi();
  const [courriers, setCourriers] = useState<Courrier[]>([]);
  const [loading, setLoading] = useState(true);

  const loadRecentCourriers = async () => {
    try {
      setLoading(true);
      const response = (await apiCall(
        "/api/courriers?limit=5&sort=dateCreation:desc"
      )) as CourriersResponse;

      if (response.success && response.data) {
        setCourriers(response.data.courriers);
      }
    } catch (error) {
      console.error("Erreur chargement courriers récents:", error);
      setCourriers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecentCourriers();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const formatTypeExpediteur = (type: string) => {
    const types: Record<string, string> = {
      CITOYEN: "Citoyen",
      ENTREPRISE: "Entreprise",
      ONG: "ONG",
      COMMERCANT: "Commerçant",
      ADMINISTRATION: "Administration",
      AUTRE: "Autre",
    };
    return types[type] || type;
  };

  const getStatutColor = (statut: string) => {
    switch (statut) {
      case "EN_ATTENTE":
        return "bg-yellow-100 text-yellow-800";
      case "ENREGISTRE":
        return "bg-blue-100 text-blue-800";
      case "TRAITE":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Courriers Récents
        </h3>
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">
          Courriers Récents
        </h3>
        <span className="text-sm text-gray-500">
          {courriers.length} courrier(s)
        </span>
      </div>

      <div className="space-y-4">
        {courriers.length === 0 ? (
          <div className="text-center py-6 text-gray-500">
            <FileText className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p>Aucun courrier récent</p>
          </div>
        ) : (
          courriers.map((courrier) => (
            <div
              key={courrier.id}
              className="flex items-start justify-between p-4 border border-gray-100 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2 mb-2">
                  <span className="text-sm font-mono text-blue-600 bg-blue-50 px-2 py-1 rounded">
                    {courrier.numero}
                  </span>
                  <span
                    className={`px-2 py-1 text-xs font-medium rounded-full ${getStatutColor(
                      courrier.statut
                    )}`}
                  >
                    {courrier.statut}
                  </span>
                </div>

                <h4 className="font-medium text-gray-900 mb-2 line-clamp-2">
                  {courrier.objet}
                </h4>

                <div className="flex items-center space-x-4 text-sm text-gray-600">
                  <div className="flex items-center space-x-1">
                    <User className="w-4 h-4" />
                    <span>{formatTypeExpediteur(courrier.typeExpediteur)}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Building className="w-4 h-4" />
                    <span>{courrier.coordination.nom}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Calendar className="w-4 h-4" />
                    <span>
                      {new Date(courrier.dateCreation).toLocaleDateString(
                        "fr-FR"
                      )}
                    </span>
                  </div>
                </div>

                <p className="text-sm text-gray-500 mt-2">
                  {courrier.nomExpediteur}
                </p>
              </div>

              <div className="ml-4 flex-shrink-0">
                <Clock className="w-4 h-4 text-gray-400" />
              </div>
            </div>
          ))
        )}
      </div>

      {courriers.length > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <button
            onClick={() => (window.location.href = "/dashboard/courriers")}
            className="w-full text-center text-sm text-blue-600 hover:text-blue-700 font-medium"
          >
            Voir tous les courriers →
          </button>
        </div>
      )}
    </div>
  );
}
