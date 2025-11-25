//src/app/dashboard/directeur-cabinet/calendrier/page.tsx

"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Clock,
  AlertTriangle,
  Calendar as CalendarIcon,
  Download,
  RefreshCw,
  Filter,
  Plus,
  Grid3X3,
  List,
} from "lucide-react";
import { toast } from "sonner";
import CalendrierMensuel from "./components/calendrier-mensuel";
import ListeEvenements from "./components/liste-evenements";
import FormulaireEvenement from "./components/formulaire-evenement";
import {
  EvenementCalendrier,
  EvenementCalendrierCreate,
  Coordination,
} from "@/types/calendrier";

export default function CalendrierPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [evenements, setEvenements] = useState<EvenementCalendrier[]>([]);
  const [vueActive, setVueActive] = useState<"calendrier" | "liste">(
    "calendrier"
  );
  const [filtreType, setFiltreType] = useState<string>("TOUS");
  const [filtrePriorite, setFiltrePriorite] = useState<string>("TOUS");
  const [showFormulaire, setShowFormulaire] = useState(false);
  const [evenementSelectionne, setEvenementSelectionne] = useState<
    EvenementCalendrier | EvenementCalendrierCreate | null
  >(null);
  const [coordinations, setCoordinations] = useState<Coordination[]>([]);

  const chargerEvenements = useCallback(async () => {
    try {
      setLoading(true);

      const token = localStorage.getItem("auth-token");
      if (!token) {
        toast.error("Session expirée");
        router.push("/login");
        return;
      }

      const headers = {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      };

      const [responseCalendrier, responseEcheances, responseCoordinations] =
        await Promise.all([
          fetch("/api/calendrier/echeances", { headers }),
          fetch("/api/supervision/echeances-critiques", { headers }),
          fetch("/api/coordinations", { headers }),
        ]);

      let evenementsReels: EvenementCalendrier[] = [];

      if (responseCalendrier.ok) {
        const calendrierData = await responseCalendrier.json();
        if (calendrierData.success && calendrierData.data?.echeances) {
          evenementsReels = [
            ...evenementsReels,
            ...calendrierData.data.echeances.map(
              (echeance: {
                id: string;
                titre: string;
                description?: string;
                type: string;
                dateDebut: string;
                dateFin?: string;
                priorite: string;
                coordination?: { nom: string; couleur?: string };
                dossier?: { id: string; numero: string; objet: string };
                assigneA?: { nom: string; prenom: string };
              }) => ({
                id: echeance.id,
                titre: echeance.titre,
                description: echeance.description || "Événement calendrier",
                type: echeance.type as EvenementCalendrier["type"],
                dateDebut: echeance.dateDebut,
                dateFin: echeance.dateFin,
                priorite: echeance.priorite as EvenementCalendrier["priorite"],
                dossier: echeance.dossier,
                coordination: echeance.coordination,
                assigneA: echeance.assigneA,
              })
            ),
          ];
        }
      }

      if (responseEcheances.ok) {
        const echeancesData = await responseEcheances.json();
        if (echeancesData.success && echeancesData.data?.echeances) {
          evenementsReels = [
            ...evenementsReels,
            ...echeancesData.data.echeances.map(
              (echeance: {
                id: string;
                courrierOrigine?: { numero: string; objet: string };
                numero?: string;
                objet?: string;
                dateDepot: string;
                urgence?: string;
                coordination?: { nom: string; couleur?: string };
                assigneA?: { nom: string; prenom: string };
              }) => ({
                id: `echeance-${echeance.id}`,
                titre: `Échéance ${
                  echeance.courrierOrigine?.numero ||
                  echeance.numero ||
                  "Dossier"
                }`,
                description:
                  echeance.courrierOrigine?.objet ||
                  "Échéance imminente de traitement",
                type: "ECHEANCE" as const,
                dateDebut: new Date(echeance.dateDepot).toISOString(),
                priorite: (echeance.urgence === "CRITIQUE"
                  ? "HAUTE"
                  : "MOYENNE") as "HAUTE" | "MOYENNE",
                dossier: echeance.courrierOrigine
                  ? {
                      id: echeance.id,
                      numero: echeance.courrierOrigine.numero,
                      objet: echeance.courrierOrigine.objet,
                    }
                  : echeance.numero
                  ? {
                      id: echeance.id,
                      numero: echeance.numero,
                      objet: echeance.objet || "Dossier sans objet",
                    }
                  : undefined,
                coordination: echeance.coordination
                  ? {
                      nom: echeance.coordination.nom,
                      couleur: echeance.coordination.couleur,
                    }
                  : undefined,
                assigneA: echeance.assigneA
                  ? {
                      nom: echeance.assigneA.nom,
                      prenom: echeance.assigneA.prenom || "",
                    }
                  : undefined,
              })
            ),
          ];
        }
      }

      if (responseCoordinations.ok) {
        const coordinationsData = await responseCoordinations.json();
        if (coordinationsData.success) {
          setCoordinations(coordinationsData.data || []);
        }
      }

      setEvenements(evenementsReels);
    } catch (error) {
      console.error("Erreur chargement calendrier:", error);
      toast.error("Erreur lors du chargement des échéances");
      setEvenements([]);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    chargerEvenements();
  }, [chargerEvenements]);

  const handleNouvelEvenement = () => {
    setEvenementSelectionne(null);
    setShowFormulaire(true);
  };

  const handleEvenementClick = (evenement: EvenementCalendrier) => {
    setEvenementSelectionne(evenement);
    setShowFormulaire(true);
  };

  const handleDateClick = (date: Date) => {
    setEvenementSelectionne({
      titre: "",
      description: "",
      type: "REUNION",
      priorite: "MOYENNE",
      dateDebut: date.toISOString().slice(0, 16),
    } as EvenementCalendrierCreate);
    setShowFormulaire(true);
  };

  const handleSaveEvenement = async (
    evenement: EvenementCalendrier | EvenementCalendrierCreate
  ): Promise<void> => {
    try {
      const token = localStorage.getItem("auth-token");
      if (!token) {
        toast.error("Session expirée");
        return;
      }

      const response = await fetch("/api/calendrier/evenements", {
        method: evenement.id ? "PUT" : "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(evenement),
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          toast.success(
            evenement.id
              ? "Événement modifié avec succès"
              : "Événement créé avec succès"
          );
          setShowFormulaire(false);
          chargerEvenements();
        } else {
          toast.error(result.error || "Erreur lors de la sauvegarde");
        }
      } else {
        toast.error("Erreur de connexion");
      }
    } catch (error) {
      console.error("Erreur sauvegarde événement:", error);
      toast.error("Erreur lors de la sauvegarde de l'événement");
    }
  };

  const evenementsFiltres = evenements.filter((evenement) => {
    const correspondType =
      filtreType === "TOUS" || evenement.type === filtreType;
    const correspondPriorite =
      filtrePriorite === "TOUS" || evenement.priorite === filtrePriorite;
    return correspondType && correspondPriorite;
  });

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Calendrier des Échéances
            </h1>
            <p className="text-gray-600 mt-1">Chargement des échéances...</p>
          </div>
        </div>
        <div className="bg-gray-200 rounded-2xl p-6 animate-pulse min-h-[600px]"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Calendrier des Échéances
          </h1>
          <p className="text-gray-600 mt-1">
            Suivi des délais et échéances critiques - {evenements.length}{" "}
            événement(s)
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={handleNouvelEvenement}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Nouvel Événement</span>
          </button>
          <button
            onClick={chargerEvenements}
            className="flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Actualiser</span>
          </button>
        </div>
      </div>

      {showFormulaire && (
        <FormulaireEvenement
          evenement={evenementSelectionne || undefined}
          onSave={handleSaveEvenement}
          onCancel={() => setShowFormulaire(false)}
          mode={evenementSelectionne?.id ? "edit" : "create"}
          coordinations={coordinations}
        />
      )}

      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <div className="flex flex-col sm:flex-row gap-4 justify-between items-center">
          <div className="flex space-x-1 bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setVueActive("calendrier")}
              className={`flex items-center space-x-2 px-4 py-2 rounded-md transition-colors ${
                vueActive === "calendrier"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <Grid3X3 className="w-4 h-4" />
              <span>Calendrier</span>
            </button>
            <button
              onClick={() => setVueActive("liste")}
              className={`flex items-center space-x-2 px-4 py-2 rounded-md transition-colors ${
                vueActive === "liste"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <List className="w-4 h-4" />
              <span>Liste</span>
            </button>
          </div>

          <div className="flex items-center space-x-4">
            <Filter className="w-4 h-4 text-gray-400" />
            <select
              value={filtreType}
              onChange={(e) => setFiltreType(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="TOUS">Tous les types</option>
              <option value="ECHEANCE">Échéances</option>
              <option value="REUNION">Réunions</option>
              <option value="AUDIT">Audits</option>
              <option value="RAPPORT">Rapports</option>
              <option value="FORMATION">Formations</option>
              <option value="VISITE">Visites</option>
            </select>
            <select
              value={filtrePriorite}
              onChange={(e) => setFiltrePriorite(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="TOUS">Toutes priorités</option>
              <option value="HAUTE">Haute</option>
              <option value="MOYENNE">Moyenne</option>
              <option value="BASSE">Basse</option>
            </select>
          </div>
        </div>
      </div>

      {vueActive === "calendrier" ? (
        <CalendrierMensuel
          evenements={evenementsFiltres}
          onEvenementClick={handleEvenementClick}
          onDateClick={handleDateClick}
        />
      ) : (
        <ListeEvenements
          evenements={evenementsFiltres}
          onEvenementClick={handleEvenementClick}
          filtreType={filtreType}
          filtrePriorite={filtrePriorite}
        />
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-2xl border border-gray-200 p-6 text-center">
          <Clock className="w-8 h-8 text-red-600 mx-auto mb-2" />
          <div className="text-2xl font-bold text-gray-900">
            {evenements.filter((e) => e.type === "ECHEANCE").length}
          </div>
          <div className="text-sm text-gray-600">Échéances</div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 text-center">
          <AlertTriangle className="w-8 h-8 text-yellow-600 mx-auto mb-2" />
          <div className="text-2xl font-bold text-gray-900">
            {evenements.filter((e) => e.priorite === "HAUTE").length}
          </div>
          <div className="text-sm text-gray-600">Priorité Haute</div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 text-center">
          <CalendarIcon className="w-8 h-8 text-blue-600 mx-auto mb-2" />
          <div className="text-2xl font-bold text-gray-900">
            {evenements.filter((e) => e.type === "REUNION").length}
          </div>
          <div className="text-sm text-gray-600">Réunions</div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 text-center">
          <Download className="w-8 h-8 text-green-600 mx-auto mb-2" />
          <div className="text-2xl font-bold text-gray-900">
            {evenements.filter((e) => e.type === "RAPPORT").length}
          </div>
          <div className="text-sm text-gray-600">Rapports</div>
        </div>
      </div>
    </div>
  );
}
