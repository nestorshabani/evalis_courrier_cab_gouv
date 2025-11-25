//src/app/dashboard/directeur-cabinet/calendrier/components/calendrier-mensuel.tsx

"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { EvenementCalendrier } from "@/types/calendrier";

interface Props {
  evenements: EvenementCalendrier[];
  onEvenementClick: (evenement: EvenementCalendrier) => void;
  onDateClick: (date: Date) => void;
}

export default function CalendrierMensuel({
  evenements,
  onEvenementClick,
  onDateClick,
}: Props) {
  const [dateCourante, setDateCourante] = useState(new Date());

  const getCouleurPriorite = (priorite: string) => {
    switch (priorite) {
      case "HAUTE":
        return "bg-red-500";
      case "MOYENNE":
        return "bg-yellow-500";
      case "BASSE":
        return "bg-green-500";
      default:
        return "bg-gray-500";
    }
  };

  const getCouleurType = (type: string) => {
    switch (type) {
      case "ECHEANCE":
        return "border-l-red-400 bg-red-50";
      case "REUNION":
        return "border-l-blue-400 bg-blue-50";
      case "AUDIT":
        return "border-l-purple-400 bg-purple-50";
      case "RAPPORT":
        return "border-l-green-400 bg-green-50";
      case "FORMATION":
        return "border-l-orange-400 bg-orange-50";
      case "VISITE":
        return "border-l-cyan-400 bg-cyan-50";
      default:
        return "border-l-gray-400 bg-gray-50";
    }
  };

  const genererCalendrier = () => {
    const year = dateCourante.getFullYear();
    const month = dateCourante.getMonth();
    const premierJour = new Date(year, month, 1);
    const dernierJour = new Date(year, month + 1, 0);
    const joursDansMois = dernierJour.getDate();
    const premierJourSemaine = premierJour.getDay();

    const calendrier = [];
    let jour = 1;

    for (let i = 0; i < 6; i++) {
      const semaine = [];
      for (let j = 0; j < 7; j++) {
        if ((i === 0 && j < premierJourSemaine) || jour > joursDansMois) {
          semaine.push(null);
        } else {
          const date = new Date(year, month, jour);
          const evenementsDuJour = evenements.filter((e) => {
            const dateEvent = new Date(e.dateDebut);
            return dateEvent.toDateString() === date.toDateString();
          });

          semaine.push({
            date,
            evenements: evenementsDuJour,
            estAujourdhui: date.toDateString() === new Date().toDateString(),
            estMoisCourant: true,
          });
          jour++;
        }
      }
      if (semaine.some((j) => j !== null)) calendrier.push(semaine);
    }
    return calendrier;
  };

  const moisPrecedent = () =>
    setDateCourante(
      new Date(dateCourante.getFullYear(), dateCourante.getMonth() - 1, 1)
    );
  const moisSuivant = () =>
    setDateCourante(
      new Date(dateCourante.getFullYear(), dateCourante.getMonth() + 1, 1)
    );

  const nomsJours = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];
  const nomsMois = [
    "Janvier",
    "Février",
    "Mars",
    "Avril",
    "Mai",
    "Juin",
    "Juillet",
    "Août",
    "Septembre",
    "Octobre",
    "Novembre",
    "Décembre",
  ];
  const calendrier = genererCalendrier();

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={moisPrecedent}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h2 className="text-xl font-semibold text-gray-900">
          {nomsMois[dateCourante.getMonth()]} {dateCourante.getFullYear()}
        </h2>
        <button
          onClick={moisSuivant}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {nomsJours.map((jour) => (
          <div
            key={jour}
            className="p-3 text-center text-sm font-semibold text-gray-600"
          >
            {jour}
          </div>
        ))}

        {calendrier.map((semaine, indexSemaine) =>
          semaine.map((jour, indexJour) => (
            <div
              key={`${indexSemaine}-${indexJour}`}
              className={`min-h-[120px] border border-gray-200 p-2 ${
                jour?.estAujourdhui ? "bg-blue-50 border-blue-300" : ""
              } ${!jour ? "bg-gray-50" : "hover:bg-gray-50 cursor-pointer"}`}
              onClick={() => jour && onDateClick(jour.date)}
            >
              {jour && (
                <>
                  <div
                    className={`text-sm font-medium mb-1 ${
                      jour.estAujourdhui ? "text-blue-600" : "text-gray-900"
                    }`}
                  >
                    {jour.date.getDate()}
                  </div>
                  <div className="space-y-1">
                    {jour.evenements.slice(0, 3).map((evenement) => (
                      <div
                        key={evenement.id}
                        className={`text-xs p-1 rounded border-l-2 ${getCouleurType(
                          evenement.type
                        )} cursor-pointer hover:shadow-md transition-shadow`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onEvenementClick(evenement);
                        }}
                      >
                        <div className="flex items-center space-x-1">
                          <div
                            className={`w-2 h-2 rounded-full ${getCouleurPriorite(
                              evenement.priorite
                            )}`}
                          />
                          <span className="truncate font-medium">
                            {evenement.titre}
                          </span>
                        </div>
                        {evenement.coordination && (
                          <div className="text-xs text-gray-500 truncate">
                            {evenement.coordination.nom}
                          </div>
                        )}
                      </div>
                    ))}
                    {jour.evenements.length > 3 && (
                      <div className="text-xs text-gray-500 text-center">
                        +{jour.evenements.length - 3} autres
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          ))
        )}
      </div>

      <div className="mt-6 pt-6 border-t border-gray-200">
        <h3 className="text-sm font-semibold text-gray-900 mb-3">Légende</h3>
        <div className="grid grid-cols-2 gap-4 text-xs">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-red-500 rounded"></div>
            <span>Échéance (Haute)</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-yellow-500 rounded"></div>
            <span>Réunion (Moyenne)</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-green-500 rounded"></div>
            <span>Formation (Basse)</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-blue-500 rounded"></div>
            <span>Rapport</span>
          </div>
        </div>
      </div>
    </div>
  );
}
