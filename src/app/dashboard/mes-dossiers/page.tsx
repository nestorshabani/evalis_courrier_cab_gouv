//src/dashboard/mes-dossiers/page.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  Clock,
  CheckCircle,
  AlertTriangle,
  Search,
  Calendar,
  User,
} from "lucide-react";
import { useMesDossiers } from "@/hooks/useMesDossiers";
import { StatutDossier, PrioriteDossier } from "@prisma/client";

interface DossierFiltre {
  id: string;
  numero: string;
  objet: string;
  statut: StatutDossier;
  priorite: PrioriteDossier;
  estEnRetard: boolean;
  progression: number;
  dateEcheance: string | null;
  coordination: {
    nom: string;
  };
}

export default function MesDossiersPage() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [filtreStatut, setFiltreStatut] = useState("tous");

  const { dossiers, stats, isLoading } = useMesDossiers(filtreStatut);

  const dossiersFiltres = (dossiers as DossierFiltre[]).filter((dossier) => {
    const matchesSearch =
      dossier.numero.toLowerCase().includes(searchTerm.toLowerCase()) ||
      dossier.objet.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesFiltre =
      filtreStatut === "tous" ||
      (filtreStatut === "EN_RETARD"
        ? dossier.estEnRetard
        : dossier.statut === filtreStatut);

    return matchesSearch && matchesFiltre;
  });

  const getStatutColor = (statut: StatutDossier, estEnRetard: boolean) => {
    if (estEnRetard) return "text-red-600 bg-red-50";

    switch (statut) {
      case "EN_TRAITEMENT":
        return "text-blue-600 bg-blue-50";
      case "ATTRIBUE":
        return "text-yellow-600 bg-yellow-50";
      case "EN_VALIDATION":
        return "text-purple-600 bg-purple-50";
      case "VALIDE":
      case "CLOTURE":
        return "text-green-600 bg-green-50";
      default:
        return "text-gray-600 bg-gray-50";
    }
  };

  const getPrioriteColor = (priorite: PrioriteDossier) => {
    switch (priorite) {
      case "URGENT":
        return "text-red-600 bg-red-50";
      case "ELEVEE":
        return "text-orange-600 bg-orange-50";
      case "NORMAL":
        return "text-blue-600 bg-blue-50";
      case "BASSE":
        return "text-gray-600 bg-gray-50";
      default:
        return "text-gray-600 bg-gray-50";
    }
  };

  const getStatutText = (statut: StatutDossier, estEnRetard: boolean) => {
    if (estEnRetard) return "En retard";

    switch (statut) {
      case "EN_TRAITEMENT":
        return "En traitement";
      case "ATTRIBUE":
        return "En attente";
      case "EN_VALIDATION":
        return "En validation";
      case "VALIDE":
        return "Validé";
      case "CLOTURE":
        return "Clôturé";
      default:
        return statut;
    }
  };

  const getStatutIcon = (statut: StatutDossier, estEnRetard: boolean) => {
    if (estEnRetard) return <AlertTriangle className="w-4 h-4" />;

    switch (statut) {
      case "EN_TRAITEMENT":
        return <Clock className="w-4 h-4" />;
      case "ATTRIBUE":
        return <AlertTriangle className="w-4 h-4" />;
      case "EN_VALIDATION":
        return <Clock className="w-4 h-4" />;
      case "VALIDE":
      case "CLOTURE":
        return <CheckCircle className="w-4 h-4" />;
      default:
        return <FileText className="w-4 h-4" />;
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
        </div>
        {/* Squelettes de chargement */}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mes Dossiers</h1>
          <p className="text-gray-600 mt-1">
            {stats.total || 0} dossier(s) assigné(s)
          </p>
        </div>
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats.total || 0}
              </p>
            </div>
            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
              <FileText className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">En Traitement</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats.enTraitement || 0}
              </p>
            </div>
            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
              <Clock className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">En Retard</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats.enRetard || 0}
              </p>
            </div>
            <div className="p-3 bg-red-50 text-red-600 rounded-xl">
              <AlertTriangle className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Terminés</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats.termines || 0}
              </p>
            </div>
            <div className="p-3 bg-green-50 text-green-600 rounded-xl">
              <CheckCircle className="w-6 h-6" />
            </div>
          </div>
        </div>
      </div>

      {/* Barre de contrôle */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="text"
                placeholder="Rechercher mes dossiers..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <select
            value={filtreStatut}
            onChange={(e) => setFiltreStatut(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="tous">Tous les statuts</option>
            <option value="EN_TRAITEMENT">En traitement</option>
            <option value="ATTRIBUE">En attente</option>
            <option value="EN_RETARD">En retard</option>
            <option value="VALIDE,CLOTURE">Terminés</option>
          </select>
        </div>

        {/* Liste des dossiers */}
        <div className="space-y-4">
          {dossiersFiltres.map((dossier) => (
            <div
              key={dossier.id}
              className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-200 hover:border-blue-300 transition-colors cursor-pointer"
              onClick={() => router.push(`/dashboard/dossiers/${dossier.id}`)}
            >
              <div className="flex items-center space-x-4 flex-1">
                <div
                  className={`p-3 rounded-lg ${
                    getStatutColor(dossier.statut, dossier.estEnRetard).split(
                      " "
                    )[1]
                  }`}
                >
                  {getStatutIcon(dossier.statut, dossier.estEnRetard)}
                </div>

                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <span className="font-semibold text-gray-900">
                      {dossier.numero}
                    </span>
                    <span
                      className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatutColor(
                        dossier.statut,
                        dossier.estEnRetard
                      )}`}
                    >
                      {getStatutText(dossier.statut, dossier.estEnRetard)}
                    </span>
                    <span
                      className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getPrioriteColor(
                        dossier.priorite
                      )}`}
                    >
                      {dossier.priorite.toLowerCase()}
                    </span>
                  </div>

                  <p className="text-gray-700 mb-2">{dossier.objet}</p>

                  <div className="flex items-center space-x-4 text-sm text-gray-500">
                    <div className="flex items-center space-x-1">
                      <Calendar className="w-4 h-4" />
                      <span>
                        {dossier.dateEcheance
                          ? `Échéance: ${new Date(
                              dossier.dateEcheance
                            ).toLocaleDateString("fr-FR")}`
                          : "Sans échéance"}
                      </span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <User className="w-4 h-4" />
                      <span>{dossier.coordination.nom}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Progression */}
              <div className="w-32">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-gray-600">Progression</span>
                  <span className="text-sm font-medium text-gray-900">
                    {dossier.progression}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${
                      dossier.progression < 50
                        ? "bg-red-500"
                        : dossier.progression < 80
                        ? "bg-yellow-500"
                        : "bg-green-500"
                    }`}
                    style={{ width: `${dossier.progression}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {dossiersFiltres.length === 0 && (
          <div className="text-center py-12">
            <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">Aucun dossier trouvé</p>
            <p className="text-gray-400 text-sm mt-1">
              {searchTerm || filtreStatut !== "tous"
                ? "Aucun dossier ne correspond à vos critères de recherche"
                : "Aucun dossier ne vous est actuellement assigné"}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
