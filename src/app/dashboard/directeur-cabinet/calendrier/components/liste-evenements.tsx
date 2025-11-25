//src/app/dashboard/directeur-cabinet/calendrier/components/liste-evenements.tsx
"use client";

import {
  Clock,
  AlertTriangle,
  Calendar,
  FileText,
  Building,
  User,
} from "lucide-react";
import { EvenementCalendrier } from "@/types/calendrier";

interface Props {
  evenements: EvenementCalendrier[];
  onEvenementClick: (evenement: EvenementCalendrier) => void;
  filtreType?: string;
  filtrePriorite?: string;
}

export default function ListeEvenements({
  evenements,
  onEvenementClick,
  filtreType,
  filtrePriorite,
}: Props) {
  const getCouleurPriorite = (priorite: string) => {
    switch (priorite) {
      case "HAUTE":
        return "bg-red-100 text-red-800 border-red-200";
      case "MOYENNE":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "BASSE":
        return "bg-green-100 text-green-800 border-green-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getIconType = (type: string) => {
    switch (type) {
      case "ECHEANCE":
        return Clock;
      case "REUNION":
        return Calendar;
      case "AUDIT":
        return AlertTriangle;
      case "RAPPORT":
        return FileText;
      case "FORMATION":
        return User;
      case "VISITE":
        return Building;
      default:
        return Calendar;
    }
  };

  const getLabelType = (type: string) => {
    switch (type) {
      case "ECHEANCE":
        return "Échéance";
      case "REUNION":
        return "Réunion";
      case "AUDIT":
        return "Audit";
      case "RAPPORT":
        return "Rapport";
      case "FORMATION":
        return "Formation";
      case "VISITE":
        return "Visite";
      default:
        return type;
    }
  };

  const evenementsFiltres = evenements.filter((evenement) => {
    const correspondType =
      !filtreType || filtreType === "TOUS" || evenement.type === filtreType;
    const correspondPriorite =
      !filtrePriorite ||
      filtrePriorite === "TOUS" ||
      evenement.priorite === filtrePriorite;
    return correspondType && correspondPriorite;
  });

  const grouperParDate = (evenements: EvenementCalendrier[]) => {
    const groupes: { [key: string]: EvenementCalendrier[] } = {};

    evenements.forEach((evenement) => {
      const dateCle = new Date(evenement.dateDebut).toDateString();
      if (!groupes[dateCle]) {
        groupes[dateCle] = [];
      }
      groupes[dateCle].push(evenement);
    });

    return Object.entries(groupes)
      .sort(
        ([dateA], [dateB]) =>
          new Date(dateA).getTime() - new Date(dateB).getTime()
      )
      .map(([date, evenements]) => ({
        date: new Date(date),
        evenements: evenements.sort(
          (a, b) =>
            new Date(a.dateDebut).getTime() - new Date(b.dateDebut).getTime()
        ),
      }));
  };

  const groupes = grouperParDate(evenementsFiltres);

  if (evenementsFiltres.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center">
        <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Aucun événement trouvé
        </h3>
        <p className="text-gray-600">
          Aucun événement ne correspond aux critères de filtrage.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {groupes.map((groupe) => (
        <div
          key={groupe.date.toISOString()}
          className="bg-white rounded-2xl border border-gray-200 overflow-hidden"
        >
          <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
            <h3 className="font-semibold text-gray-900">
              {groupe.date.toLocaleDateString("fr-FR", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </h3>
            <p className="text-sm text-gray-600 mt-1">
              {groupe.evenements.length} événement(s)
            </p>
          </div>

          <div className="divide-y divide-gray-200">
            {groupe.evenements.map((evenement) => {
              const Icon = getIconType(evenement.type);
              const dateDebut = new Date(evenement.dateDebut);

              return (
                <div
                  key={evenement.id}
                  className="p-6 hover:bg-gray-50 transition-colors cursor-pointer"
                  onClick={() => onEvenementClick(evenement)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-4 flex-1">
                      <div
                        className={`p-3 rounded-lg ${getCouleurPriorite(
                          evenement.priorite
                        )}`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>

                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h4 className="font-semibold text-gray-900">
                            {evenement.titre}
                          </h4>
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-medium ${getCouleurPriorite(
                              evenement.priorite
                            )}`}
                          >
                            {getLabelType(evenement.type)}
                          </span>
                        </div>

                        <p className="text-gray-600 text-sm mb-4">
                          {evenement.description}
                        </p>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                          <div className="flex items-center space-x-2">
                            <Clock className="w-4 h-4 text-gray-400" />
                            <span>
                              {dateDebut.toLocaleTimeString("fr-FR", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                              {evenement.dateFin &&
                                ` - ${new Date(
                                  evenement.dateFin
                                ).toLocaleTimeString("fr-FR", {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}`}
                            </span>
                          </div>

                          {evenement.coordination && (
                            <div className="flex items-center space-x-2">
                              <Building className="w-4 h-4 text-gray-400" />
                              <div className="flex items-center space-x-2">
                                {evenement.coordination.couleur && (
                                  <div
                                    className="w-3 h-3 rounded-full"
                                    style={{
                                      backgroundColor:
                                        evenement.coordination.couleur,
                                    }}
                                  ></div>
                                )}
                                <span>{evenement.coordination.nom}</span>
                              </div>
                            </div>
                          )}

                          {evenement.lieu && (
                            <div className="flex items-center space-x-2">
                              <Building className="w-4 h-4 text-gray-400" />
                              <span>{evenement.lieu}</span>
                            </div>
                          )}
                        </div>

                        {evenement.dossier && (
                          <div className="mt-3 p-3 bg-blue-50 rounded-lg">
                            <div className="flex items-center space-x-2 text-sm">
                              <FileText className="w-4 h-4 text-blue-600" />
                              <span className="font-medium">Dossier:</span>
                              <span>{evenement.dossier.numero}</span>
                              <span className="text-blue-600">•</span>
                              <span className="text-gray-600">
                                {evenement.dossier.objet}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
