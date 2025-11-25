// src/app/dashboard/directeur-cabinet/courriers/components/tableau-courriers.tsx

"use client";

import { useState } from "react";
import {
  Eye,
  Download,
  Mail,
  Building,
  User,
  Calendar,
  Users,
  Send,
} from "lucide-react";
import { Courrier } from "../types";

interface Props {
  courriers: Courrier[];
  onVoirDetails: (courrierId: string) => void;
  onAttribuer?: (courrierId: string) => void;
  onExporter: (courrierId: string) => void;
  typeTableau?: "entrants" | "sortants" | "tous";
}

export default function TableauCourriers({
  courriers,
  onVoirDetails,
  onAttribuer,
  onExporter,
  typeTableau = "entrants",
}: Props) {
  const [filtreStatut, setFiltreStatut] = useState<string>("TOUS");

  const courriersFiltres = courriers.filter(
    (courrier) => filtreStatut === "TOUS" || courrier.statut === filtreStatut
  );

  const getCouleurStatut = (statut: string) => {
    switch (statut) {
      case "EN_ATTENTE":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "ENREGISTRE":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "TRAITE":
        return "bg-green-100 text-green-800 border-green-200";
      case "ARCHIVE":
        return "bg-gray-100 text-gray-800 border-gray-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getLabelStatut = (statut: string) => {
    switch (statut) {
      case "EN_ATTENTE":
        return "En Attente";
      case "ENREGISTRE":
        return "Enregistré";
      case "TRAITE":
        return "Traité";
      case "ARCHIVE":
        return "Archivé";
      default:
        return statut;
    }
  };

  const getLabelTypeExpediteur = (type: string) => {
    switch (type) {
      case "CITOYEN":
        return "Citoyen";
      case "ENTREPRISE":
        return "Entreprise";
      case "ONG":
        return "ONG";
      case "COMMERCANT":
        return "Commerçant";
      case "ADMINISTRATION":
        return "Administration";
      case "AUTRE":
        return "Autre";
      default:
        return type;
    }
  };

  const getNomAffichage = (courrier: Courrier): string => {
    return courrier.type === "ENTRANT"
      ? courrier.nomExpediteur
      : courrier.nomDestinataire;
  };

  const getDateAffichage = (courrier: Courrier): string => {
    return courrier.type === "ENTRANT"
      ? courrier.dateReception
      : courrier.dateCreation;
  };

  const getLabelDate = (courrier: Courrier): string => {
    return courrier.type === "ENTRANT" ? "Reçu le" : "Créé le";
  };

  const getCoordination = (courrier: Courrier) => {
    return courrier.type === "ENTRANT"
      ? courrier.coordinationProposee
      : courrier.coordination;
  };

  const getUtilisateur = (courrier: Courrier) => {
    return courrier.type === "ENTRANT"
      ? courrier.enregistrePar
      : courrier.auteur;
  };

  const getLabelUtilisateur = (courrier: Courrier): string => {
    return courrier.type === "ENTRANT" ? "Enregistré par" : "Auteur";
  };

  if (courriers.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
        <Mail className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          {typeTableau === "sortants"
            ? "Aucun courrier sortant"
            : "Aucun courrier en attente"}
        </h3>
        <p className="text-gray-600">
          {typeTableau === "sortants"
            ? "Commencez par créer votre premier courrier sortant"
            : "Tous les courriers ont été traités. Aucun courrier n'attend d'attribution."}
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
      {/* En-tête avec filtres */}
      <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <h3 className="font-semibold text-gray-900">
              {typeTableau === "sortants"
                ? "Courriers Sortants"
                : "Courriers en Attente"}
              ({courriersFiltres.length})
            </h3>
            <select
              value={filtreStatut}
              onChange={(e) => setFiltreStatut(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="TOUS">Tous les statuts</option>
              <option value="EN_ATTENTE">En attente</option>
              <option value="ENREGISTRE">Enregistré</option>
              <option value="TRAITE">Traité</option>
              <option value="ARCHIVE">Archivé</option>
            </select>
          </div>

          {typeTableau === "entrants" && (
            <div className="text-sm text-gray-600">
              {courriers.filter((c) => c.statut === "EN_ATTENTE").length}{" "}
              courriers à attribuer
            </div>
          )}
        </div>
      </div>

      {/* Tableau */}
      <div className="divide-y divide-gray-200">
        {courriersFiltres.map((courrier) => (
          <div
            key={courrier.id}
            className="p-6 hover:bg-gray-50 transition-colors group"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-start space-x-4">
                  <div className="flex-1">
                    {/* Ligne 1: Objet + Statut */}
                    <div className="flex items-center space-x-3 mb-3">
                      <h4 className="font-semibold text-gray-900 text-lg group-hover:text-blue-600 transition-colors">
                        {courrier.objet}
                      </h4>
                      <div className="flex items-center space-x-2">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium border ${getCouleurStatut(
                            courrier.statut
                          )}`}
                        >
                          {getLabelStatut(courrier.statut)}
                        </span>
                        {courrier.type === "SORTANT" && (
                          <Send className="w-4 h-4 text-blue-500" />
                        )}
                      </div>
                    </div>

                    {/* Ligne 2: Métadonnées */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm mb-3">
                      <div className="flex items-center space-x-2">
                        <Mail className="w-4 h-4 text-gray-400" />
                        <div>
                          <span className="font-medium">
                            N° {courrier.numero}
                          </span>
                          <span className="ml-2 text-xs text-gray-500">
                            {getLabelTypeExpediteur(courrier.typeExpediteur)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        <User className="w-4 h-4 text-gray-400" />
                        <span className="text-gray-700">
                          {courrier.type === "ENTRANT" ? "Exp: " : "Dest: "}
                          {getNomAffichage(courrier)}
                        </span>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        <span className="text-gray-700">
                          {getLabelDate(courrier)}{" "}
                          {new Date(
                            getDateAffichage(courrier)
                          ).toLocaleDateString("fr-FR")}
                        </span>
                      </div>

                      {getCoordination(courrier) ? (
                        <div className="flex items-center space-x-2">
                          <Building className="w-4 h-4 text-gray-400" />
                          <span
                            className="px-2 py-1 rounded-full text-xs font-medium"
                            style={{
                              backgroundColor: `${
                                getCoordination(courrier)!.couleur || "#6b7280"
                              }20`,
                              color:
                                getCoordination(courrier)!.couleur || "#6b7280",
                              border: `1px solid ${
                                getCoordination(courrier)!.couleur || "#6b7280"
                              }40`,
                            }}
                          >
                            {getCoordination(courrier)!.nom}
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center space-x-2">
                          <Users className="w-4 h-4 text-gray-400" />
                          <span className="text-orange-600 text-xs font-medium">
                            {typeTableau === "entrants"
                              ? "Coordination à déterminer"
                              : "Sans coordination"}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Ligne 3: Informations complémentaires */}
                    <div className="flex items-center space-x-6 text-sm text-gray-600">
                      <div>
                        <span className="font-medium">
                          {getLabelUtilisateur(courrier)}:
                        </span>{" "}
                        {getUtilisateur(courrier).prenom || ""}{" "}
                        {getUtilisateur(courrier).nom}
                      </div>
                      <div>
                        <span className="font-medium">Priorité:</span>{" "}
                        <span
                          className={`${
                            courrier.priorite === "URGENT"
                              ? "text-red-600"
                              : courrier.priorite === "NORMAL"
                              ? "text-orange-600"
                              : "text-gray-600"
                          }`}
                        >
                          {courrier.priorite.toLowerCase()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center space-x-3 ml-6">
                <button
                  onClick={() => onVoirDetails(courrier.id)}
                  className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                  title="Voir détails du courrier"
                >
                  <Eye className="w-5 h-5" />
                </button>

                {typeTableau === "entrants" &&
                  courrier.statut === "EN_ATTENTE" &&
                  onAttribuer && (
                    <button
                      onClick={() => onAttribuer(courrier.id)}
                      className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
                    >
                      Attribuer
                    </button>
                  )}

                <button
                  onClick={() => onExporter(courrier.id)}
                  className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all"
                  title="Exporter le courrier"
                >
                  <Download className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Pied de tableau */}
      {courriersFiltres.length > 0 && (
        <div className="bg-gray-50 px-6 py-3 border-t border-gray-200">
          <div className="flex items-center justify-between text-sm text-gray-600">
            <span>
              Affichage de {courriersFiltres.length} courrier
              {courriersFiltres.length > 1 ? "s" : ""}
            </span>
            {typeTableau === "entrants" && (
              <span className="font-medium text-blue-600">
                {
                  courriersFiltres.filter((c) => c.statut === "EN_ATTENTE")
                    .length
                }{" "}
                en attente d'attribution
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
