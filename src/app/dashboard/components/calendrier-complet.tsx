// src/app/dashboard/components/calendrier-complet.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Clock, Calendar as CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useApi } from "@/hooks/useApi";
import { useRouter } from "next/navigation";

interface Evenement {
  id: string;
  titre: string;
  description?: string;
  dateDebut: string;
  dateFin?: string;
  typeEvenement: string;
  priorite: string;
  lieu?: string;
  participantsIds: string[];
  createur: {
    id: string;
    nom: string;
    prenom: string;
    role: string;
  };
  coordination?: {
    id: string;
    nom: string;
  };
}

export default function CalendrierComplet() {
  const router = useRouter();
  const [evenements, setEvenements] = useState<Evenement[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateSelectionnee, setDateSelectionnee] = useState(new Date());
  const [vue, setVue] = useState<"mois" | "semaine" | "jour">("mois");
  const { get } = useApi();

  const fetchEvenements = useCallback(async () => {
    try {
      setLoading(true);

      // Calcul correct des dates de début et fin du mois
      const debut = new Date(
        dateSelectionnee.getFullYear(),
        dateSelectionnee.getMonth(),
        1
      );
      const fin = new Date(
        dateSelectionnee.getFullYear(),
        dateSelectionnee.getMonth() + 1,
        0,
        23,
        59,
        59,
        999 // Fin de journée
      );

      const response = await get(
        `/api/calendrier/evenements?debut=${debut.toISOString()}&fin=${fin.toISOString()}`
      );

      if (!response) {
        console.error("Aucune réponse du serveur");
        setEvenements([]);
        return;
      }

      if (response.success === false) {
        console.error("Erreur API:", response.error);
        setEvenements([]);
        return;
      }

      // Gestion des différents formats de réponse
      let evenementsData: Evenement[] = [];

      if (response.success && response.data) {
        evenementsData = response.data as Evenement[];
      } else if (Array.isArray(response)) {
        evenementsData = response as Evenement[];
      } else if (response.data && Array.isArray(response.data)) {
        evenementsData = response.data;
      }

      setEvenements(evenementsData);
    } catch (error) {
      console.error("Erreur chargement événements:", error);
      setEvenements([]);
    } finally {
      setLoading(false);
    }
  }, [dateSelectionnee, get]);

  useEffect(() => {
    fetchEvenements();
  }, [fetchEvenements]);

  const getEvenementsDuJour = (date: Date) => {
    const dateStr = date.toDateString();
    return evenements.filter((evt) => {
      const dateEvt = new Date(evt.dateDebut);
      return dateEvt.toDateString() === dateStr;
    });
  };

  const getCouleurType = (type: string) => {
    const couleurs = {
      REUNION: "bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-200",
      ECHEANCE: "bg-red-100 text-red-800 border-red-200 hover:bg-red-200",
      AUDIT:
        "bg-orange-100 text-orange-800 border-orange-200 hover:bg-orange-200",
      RAPPORT:
        "bg-purple-100 text-purple-800 border-purple-200 hover:bg-purple-200",
      FORMATION:
        "bg-green-100 text-green-800 border-green-200 hover:bg-green-200",
      VISITE: "bg-cyan-100 text-cyan-800 border-cyan-200 hover:bg-cyan-200",
      AUTRE: "bg-gray-100 text-gray-800 border-gray-200 hover:bg-gray-200",
    };
    return couleurs[type as keyof typeof couleurs] || couleurs.AUTRE;
  };

  const genererJoursMois = () => {
    const year = dateSelectionnee.getFullYear();
    const month = dateSelectionnee.getMonth();

    const premierJour = new Date(year, month, 1);
    const dernierJour = new Date(year, month + 1, 0);

    const jours: Array<{
      date: Date;
      estMoisCourant: boolean;
      estAujourdhui: boolean;
    }> = [];

    const premierJourSemaine = premierJour.getDay();
    const joursMoisPrecedent =
      premierJourSemaine === 0 ? 6 : premierJourSemaine - 1;

    for (let i = joursMoisPrecedent; i > 0; i--) {
      const date = new Date(year, month, -i + 1);
      jours.push({
        date,
        estMoisCourant: false,
        estAujourdhui: date.toDateString() === new Date().toDateString(),
      });
    }

    // Jours du mois courant
    for (let i = 1; i <= dernierJour.getDate(); i++) {
      const date = new Date(year, month, i);
      jours.push({
        date,
        estMoisCourant: true,
        estAujourdhui: date.toDateString() === new Date().toDateString(),
      });
    }

    const totalCasesNecessaires = Math.ceil(jours.length / 7) * 7;
    const joursRestants = totalCasesNecessaires - jours.length;

    for (let i = 1; i <= joursRestants; i++) {
      const date = new Date(year, month + 1, i);
      jours.push({
        date,
        estMoisCourant: false,
        estAujourdhui: date.toDateString() === new Date().toDateString(),
      });
    }

    return jours;
  };

  const jours = genererJoursMois();

  const handleNouvelEvenement = () => {
    router.push("/dashboard/calendrier/nouveau");
  };

  const handleVoirEvenement = (evenementId: string) => {
    router.push(`/dashboard/calendrier/${evenementId}`);
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm">
      {/* En-tête calendrier */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <CalendarIcon className="w-6 h-6 text-blue-600" />
              <h2 className="text-xl font-bold text-gray-900">
                {dateSelectionnee.toLocaleDateString("fr-FR", {
                  month: "long",
                  year: "numeric",
                })}
              </h2>
            </div>

            <div className="flex space-x-1 bg-gray-100 rounded-lg p-1">
              <button
                onClick={() =>
                  setDateSelectionnee(
                    new Date(
                      dateSelectionnee.getFullYear(),
                      dateSelectionnee.getMonth() - 1
                    )
                  )
                }
                className="p-2 hover:bg-white rounded-lg transition-colors"
                title="Mois précédent"
              >
                ‹
              </button>
              <button
                onClick={() => setDateSelectionnee(new Date())}
                className="px-3 py-1 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Aujourd'hui
              </button>
              <button
                onClick={() =>
                  setDateSelectionnee(
                    new Date(
                      dateSelectionnee.getFullYear(),
                      dateSelectionnee.getMonth() + 1
                    )
                  )
                }
                className="p-2 hover:bg-white rounded-lg transition-colors"
                title="Mois suivant"
              >
                ›
              </button>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <div className="flex bg-gray-100 rounded-lg p-1">
              {(["mois", "semaine", "jour"] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => setVue(v)}
                  className={cn(
                    "px-3 py-1 text-sm font-medium rounded-md capitalize transition-colors",
                    vue === v
                      ? "bg-white text-gray-900 shadow-sm"
                      : "text-gray-600 hover:text-gray-900"
                  )}
                >
                  {v}
                </button>
              ))}
            </div>

            <button
              onClick={handleNouvelEvenement}
              className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Nouvel événement</span>
            </button>
          </div>
        </div>
      </div>

      {/* Grille calendrier */}
      <div className="p-6">
        {/* En-tête jours semaine */}
        <div className="grid grid-cols-7 gap-1 mb-4">
          {["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"].map((jour) => (
            <div
              key={jour}
              className="text-center text-sm font-semibold text-gray-500 py-2"
            >
              {jour}
            </div>
          ))}
        </div>

        {/* Grille des jours */}
        <div className="grid grid-cols-7 gap-1">
          {jours.map(({ date, estMoisCourant, estAujourdhui }, index) => {
            const evenementsDuJour = getEvenementsDuJour(date);

            return (
              <div
                key={index}
                className={cn(
                  "min-h-[120px] border border-gray-200 p-2 rounded-lg transition-colors",
                  !estMoisCourant && "bg-gray-50 text-gray-400",
                  estAujourdhui && "bg-blue-50 border-blue-300 shadow-sm",
                  "hover:bg-gray-50 cursor-pointer"
                )}
                onClick={() => {
                  // Navigation vers la vue jour quand on clique sur une date
                  if (vue === "mois") {
                    setDateSelectionnee(date);
                    setVue("jour");
                  }
                }}
              >
                <div className="flex justify-between items-start mb-1">
                  <span
                    className={cn(
                      "text-sm font-medium w-6 h-6 rounded-full flex items-center justify-center transition-colors",
                      estAujourdhui
                        ? "bg-blue-600 text-white"
                        : !estMoisCourant
                        ? "text-gray-400"
                        : "text-gray-900 hover:bg-gray-200"
                    )}
                  >
                    {date.getDate()}
                  </span>
                </div>

                {/* Événements du jour */}
                <div className="space-y-1">
                  {evenementsDuJour.slice(0, 2).map((evenement) => (
                    <div
                      key={evenement.id}
                      className={cn(
                        "text-xs p-1 rounded border cursor-pointer transition-all",
                        getCouleurType(evenement.typeEvenement)
                      )}
                      onClick={(e) => {
                        e.stopPropagation(); // Empêche la propagation au conteneur jour
                        handleVoirEvenement(evenement.id);
                      }}
                      title={`${evenement.titre} - ${new Date(
                        evenement.dateDebut
                      ).toLocaleTimeString("fr-FR", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}`}
                    >
                      <div className="font-medium truncate">
                        {evenement.titre}
                      </div>
                      <div className="flex items-center space-x-1 opacity-75">
                        <Clock className="w-2 h-2" />
                        <span>
                          {new Date(evenement.dateDebut).toLocaleTimeString(
                            "fr-FR",
                            {
                              hour: "2-digit",
                              minute: "2-digit",
                            }
                          )}
                        </span>
                      </div>
                    </div>
                  ))}

                  {evenementsDuJour.length > 2 && (
                    <div className="text-xs text-gray-500 text-center p-1 bg-gray-100 rounded">
                      +{evenementsDuJour.length - 2} autres
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Légende */}
      <div className="p-6 border-t border-gray-200 bg-gray-50 rounded-b-2xl">
        <h3 className="text-sm font-semibold text-gray-900 mb-3">Légende</h3>
        <div className="flex flex-wrap gap-4">
          {Object.entries({
            REUNION: "Réunions",
            ECHEANCE: "Échéances",
            AUDIT: "Audits",
            RAPPORT: "Rapports",
            FORMATION: "Formations",
            VISITE: "Visites",
          }).map(([type, label]) => (
            <div key={type} className="flex items-center space-x-2">
              <div
                className={cn(
                  "w-3 h-3 rounded border",
                  getCouleurType(type).split(" ")[0]
                )}
              />
              <span className="text-sm text-gray-600">{label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* État de chargement */}
      {loading && (
        <div className="absolute inset-0 bg-white bg-opacity-80 flex items-center justify-center rounded-2xl">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
            <p className="text-gray-600">Chargement du calendrier...</p>
          </div>
        </div>
      )}
    </div>
  );
}
