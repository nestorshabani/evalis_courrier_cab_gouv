// src/app/dashboard/charge-etudes/documents-etudes/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  Plus,
  Search,
  Filter,
  Eye,
  Download,
  Calendar,
  User,
  Clock,
  CheckCircle,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/hooks/useApi";

interface DocumentEtude {
  id: string;
  titre: string;
  type: "NOTE_ETUDE" | "RAPPORT_ANALYSE" | "SYNTHESE" | "PROPOSITION";
  dossier: {
    id: string;
    numero: string;
    objet: string;
  };
  dateCreation: string;
  dateMiseAJour: string;
  statut: "BROUILLON" | "SOUMIS" | "VALIDE" | "REJETE";
  auteur: {
    id: string;
    nom: string;
    prenom?: string;
  };
  version: number;
}

export default function DocumentsEtudesPage() {
  const router = useRouter();
  const { apiCall } = useApi();

  const [documents, setDocuments] = useState<DocumentEtude[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<string>("TOUS");
  const [filterStatut, setFilterStatut] = useState<string>("TOUS");

  const loadDocuments = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = (await apiCall(
        "/api/documents-etudes/mes-documents"
      )) as {
        success: boolean;
        data: { documents: DocumentEtude[] };
        error?: string;
      };

      if (response.success) {
        setDocuments(response.data.documents || []);
      } else {
        throw new Error(response.error);
      }
    } catch (_error) {
      toast.error("Erreur lors du chargement des documents");
      setDocuments([]);
    } finally {
      setIsLoading(false);
    }
  }, [apiCall]);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  const getTypeConfig = (type: string) => {
    switch (type) {
      case "NOTE_ETUDE":
        return { color: "bg-blue-100 text-blue-800", label: "Note d'étude" };
      case "RAPPORT_ANALYSE":
        return {
          color: "bg-green-100 text-green-800",
          label: "Rapport d'analyse",
        };
      case "SYNTHESE":
        return { color: "bg-purple-100 text-purple-800", label: "Synthèse" };
      case "PROPOSITION":
        return { color: "bg-orange-100 text-orange-800", label: "Proposition" };
      default:
        return { color: "bg-gray-100 text-gray-800", label: type };
    }
  };

  const getStatutConfig = (statut: string) => {
    switch (statut) {
      case "BROUILLON":
        return {
          color: "bg-yellow-100 text-yellow-800",
          icon: Clock,
          label: "Brouillon",
        };
      case "SOUMIS":
        return {
          color: "bg-blue-100 text-blue-800",
          icon: Clock,
          label: "Soumis",
        };
      case "VALIDE":
        return {
          color: "bg-green-100 text-green-800",
          icon: CheckCircle,
          label: "Validé",
        };
      case "REJETE":
        return {
          color: "bg-red-100 text-red-800",
          icon: AlertTriangle,
          label: "Rejeté",
        };
      default:
        return {
          color: "bg-gray-100 text-gray-800",
          icon: FileText,
          label: statut,
        };
    }
  };

  const filteredDocuments = documents.filter((doc) => {
    const matchesSearch =
      searchTerm === "" ||
      doc.titre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.dossier.numero.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === "TOUS" || doc.type === filterType;
    const matchesStatut =
      filterStatut === "TOUS" || doc.statut === filterStatut;

    return matchesSearch && matchesType && matchesStatut;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Documents d'Études
          </h1>
          <p className="text-gray-600 mt-1">
            Gérez vos analyses techniques et rapports d'études
          </p>
        </div>
        <button
          onClick={() =>
            router.push("/dashboard/charge-etudes/documents-etudes/nouvelle")
          }
          className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          <span className="font-semibold">Nouvelle étude</span>
        </button>
      </div>

      {/* Filtres */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="text"
                placeholder="Rechercher un document..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2">
              <Filter className="w-4 h-4 text-gray-400" />
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="TOUS">Tous les types</option>
                <option value="NOTE_ETUDE">Notes d'étude</option>
                <option value="RAPPORT_ANALYSE">Rapports d'analyse</option>
                <option value="SYNTHESE">Synthèses</option>
                <option value="PROPOSITION">Propositions</option>
              </select>
            </div>

            <select
              value={filterStatut}
              onChange={(e) => setFilterStatut(e.target.value)}
              className="px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="TOUS">Tous les statuts</option>
              <option value="BROUILLON">Brouillons</option>
              <option value="SOUMIS">Soumis</option>
              <option value="VALIDE">Validés</option>
              <option value="REJETE">Rejetés</option>
            </select>
          </div>
        </div>
      </div>

      {/* Liste des documents */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="border-b border-gray-200 bg-gray-50 px-6 py-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">
              {filteredDocuments.length} document(s)
              {isLoading && (
                <Loader2 className="w-4 h-4 animate-spin inline ml-2" />
              )}
            </h3>
          </div>
        </div>

        <div className="divide-y divide-gray-200">
          {filteredDocuments.length === 0 ? (
            <div className="p-8 text-center">
              <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 font-medium">
                {searchTerm || filterType !== "TOUS" || filterStatut !== "TOUS"
                  ? "Aucun document ne correspond à vos critères"
                  : "Aucun document d'étude"}
              </p>
              <button
                onClick={() =>
                  router.push(
                    "/dashboard/charge-etudes/documents-etudes/nouvelle"
                  )
                }
                className="mt-4 text-blue-600 hover:text-blue-700 font-medium"
              >
                Créer votre premier document d'étude
              </button>
            </div>
          ) : (
            filteredDocuments.map((doc) => {
              const typeConfig = getTypeConfig(doc.type);
              const statutConfig = getStatutConfig(doc.statut);
              const StatutIcon = statutConfig.icon;

              return (
                <div
                  key={doc.id}
                  className="p-6 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-3 mb-2">
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full ${typeConfig.color}`}
                        >
                          {typeConfig.label}
                        </span>
                        <span
                          className={`flex items-center space-x-1 px-2 py-1 text-xs font-medium rounded-full ${statutConfig.color}`}
                        >
                          <StatutIcon className="w-3 h-3" />
                          <span>{statutConfig.label}</span>
                        </span>
                        <span className="text-xs text-gray-500">
                          v{doc.version}
                        </span>
                      </div>

                      <h4 className="text-lg font-semibold text-gray-900 mb-2">
                        {doc.titre}
                      </h4>

                      <div className="flex items-center space-x-4 text-sm text-gray-600 mb-2">
                        <div className="flex items-center space-x-1">
                          <FileText className="w-4 h-4" />
                          <span className="font-medium">
                            {doc.dossier.numero}
                          </span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <User className="w-4 h-4" />
                          <span>Vous</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Calendar className="w-4 h-4" />
                          <span>
                            {new Date(doc.dateCreation).toLocaleDateString(
                              "fr-FR"
                            )}
                          </span>
                        </div>
                      </div>

                      <p className="text-sm text-gray-500">
                        {doc.dossier.objet}
                      </p>
                    </div>

                    <div className="flex items-center space-x-2 ml-4">
                      <button
                        onClick={() =>
                          router.push(
                            `/dashboard/charge-etudes/documents-etudes/${doc.id}`
                          )
                        }
                        className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Voir le document"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      {doc.statut === "BROUILLON" && (
                        <button
                          onClick={() =>
                            router.push(
                              `/dashboard/charge-etudes/documents-etudes/${doc.id}/editer`
                            )
                          }
                          className="p-2 text-gray-400 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-colors"
                          title="Modifier"
                        >
                          <FileText className="w-4 h-4" />
                        </button>
                      )}

                      <button
                        onClick={() => {
                          /* Télécharger */
                        }}
                        className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                        title="Télécharger"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
