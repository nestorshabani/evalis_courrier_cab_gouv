//src/app/dashboard/directeur-cabinet/delais-echeances/components/tableau-delais.tsx
"use client";

import {
  Clock,
  AlertTriangle,
  User,
  Building,
  Phone,
  Mail,
} from "lucide-react";

interface DossierDelai {
  id: string;
  numero: string;
  objet: string;
  statut: string;
  dateDepot: string;
  dateDerniereRelance?: string;
  estEnRetard: boolean;
  coordination: {
    nom: string;
    couleur?: string;
  };
  assigneA?: {
    nom: string;
    prenom: string;
    email?: string;
    telephone?: string;
  };
  courrierOrigine?: {
    objet: string;
  };
  urgence?: "CRITIQUE" | "ELEVEE" | "MOYENNE";
  delaiRestant?: number;
}

interface Props {
  dossiers: DossierDelai[];
  type: "retard" | "echeance" | "critique";
  onRelancer?: (dossierId: string) => void;
  onReassigner?: (dossierId: string) => void;
}

export default function TableauDelais({
  dossiers,
  type,
  onRelancer,
  onReassigner,
}: Props) {
  const getCouleurUrgence = (urgence?: string) => {
    switch (urgence) {
      case "CRITIQUE":
        return "bg-red-100 text-red-800 border-red-200";
      case "ELEVEE":
        return "bg-orange-100 text-orange-800 border-orange-200";
      case "MOYENNE":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getIconUrgence = (urgence?: string) => {
    switch (urgence) {
      case "CRITIQUE":
        return AlertTriangle;
      case "ELEVEE":
        return Clock;
      default:
        return Clock;
    }
  };

  const getLabelType = () => {
    switch (type) {
      case "retard":
        return "En Retard";
      case "echeance":
        return "Échéance Proche";
      case "critique":
        return "Retard Critique";
      default:
        return "Délais";
    }
  };

  const formatDelai = (dateDepot: string, delaiRestant?: number) => {
    if (delaiRestant !== undefined) {
      return `${delaiRestant} jour(s) restant(s)`;
    }

    const depose = new Date(dateDepot);
    const maintenant = new Date();
    const joursEcoules = Math.floor(
      (maintenant.getTime() - depose.getTime()) / (1000 * 60 * 60 * 24)
    );
    return `${joursEcoules} jour(s) écoulé(s)`;
  };

  if (dossiers.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center">
        <Clock className="w-12 h-12 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Aucun dossier {getLabelType().toLowerCase()}
        </h3>
        <p className="text-gray-600">
          Tous les dossiers respectent les délais établis.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
      {/* En-tête */}
      <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Clock className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">
                {getLabelType()} ({dossiers.length})
              </h3>
              <p className="text-sm text-gray-600">
                Dossiers nécessitant une attention particulière
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Liste des dossiers */}
      <div className="divide-y divide-gray-200">
        {dossiers.map((dossier) => {
          const IconUrgence = getIconUrgence(dossier.urgence);

          return (
            <div
              key={dossier.id}
              className="p-6 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-start justify-between">
                {/* Informations dossier */}
                <div className="flex-1">
                  <div className="flex items-start space-x-3 mb-3">
                    <div
                      className={`p-2 rounded-lg ${getCouleurUrgence(
                        dossier.urgence
                      )}`}
                    >
                      <IconUrgence className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h4 className="font-semibold text-gray-900">
                          {dossier.objet}
                        </h4>
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${getCouleurUrgence(
                            dossier.urgence
                          )}`}
                        >
                          {dossier.urgence || "STANDARD"}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                        {/* Numéro et coordination */}
                        <div>
                          <span className="text-gray-600">N°:</span>
                          <span className="font-medium ml-1">
                            {dossier.numero}
                          </span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Building className="w-4 h-4 text-gray-400" />
                          <span>{dossier.coordination.nom}</span>
                        </div>

                        {/* Délai */}
                        <div>
                          <span className="text-gray-600">Délai:</span>
                          <span className="font-medium ml-1">
                            {formatDelai(
                              dossier.dateDepot,
                              dossier.delaiRestant
                            )}
                          </span>
                        </div>

                        {/* Statut */}
                        <div>
                          <span className="text-gray-600">Statut:</span>
                          <span className="font-medium ml-1 capitalize">
                            {dossier.statut.toLowerCase().replace("_", " ")}
                          </span>
                        </div>
                      </div>

                      {/* Assigné à */}
                      {dossier.assigneA && (
                        <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                          <div className="flex items-center space-x-3">
                            <User className="w-4 h-4 text-gray-400" />
                            <div>
                              <span className="font-medium">
                                {dossier.assigneA.prenom} {dossier.assigneA.nom}
                              </span>
                              <div className="flex items-center space-x-4 mt-1 text-xs text-gray-600">
                                {dossier.assigneA.email && (
                                  <div className="flex items-center space-x-1">
                                    <Mail className="w-3 h-3" />
                                    <span>{dossier.assigneA.email}</span>
                                  </div>
                                )}
                                {dossier.assigneA.telephone && (
                                  <div className="flex items-center space-x-1">
                                    <Phone className="w-3 h-3" />
                                    <span>{dossier.assigneA.telephone}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center space-x-2 ml-4">
                  {onRelancer && (
                    <button
                      onClick={() => onRelancer(dossier.id)}
                      className="px-3 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      Relancer
                    </button>
                  )}
                  {onReassigner && (
                    <button
                      onClick={() => onReassigner(dossier.id)}
                      className="px-3 py-2 border border-gray-300 text-gray-700 text-sm rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      Réassigner
                    </button>
                  )}
                </div>
              </div>

              {/* Dernière relance */}
              {dossier.dateDerniereRelance && (
                <div className="mt-2 text-xs text-gray-500">
                  Dernière relance:{" "}
                  {new Date(dossier.dateDerniereRelance).toLocaleDateString(
                    "fr-FR"
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
