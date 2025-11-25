// src/app/dashboard/directeur-cabinet/rapports/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  FileText,
  CheckCircle,
  Clock,
  Target,
  Shield,
  LucideIcon,
} from "lucide-react";

import KPIExecutiveCard from "./components/kpi-executive-card";
import RapportListItem from "./components/rapport-list-item";
import GenerationControls from "./components/generation-controls";
import ExportActions from "./components/export-actions";

interface RapportPerformance {
  id: string;
  periode: "HEBDOMADAIRE" | "MENSUEL" | "TRIMESTRIEL" | "ANNUEL";
  dateDebut: string;
  dateFin: string;
  titre: string;
  totalDossiersEntrants: number;
  totalDossiersTraites: number;
  tauxTraitement: number;
  delaiMoyenTraitement: number;
  tauxRespectDelais: number;
  totalDossiersEnRetard: number;
  dateGeneration: string;
}

interface KPIExecutive {
  label: string;
  value: number;
  evolution: number;
  target: number;
  icon: LucideIcon;
  color: "blue" | "green" | "orange" | "purple" | "red";
}

export default function RapportsPerformancePage() {
  const _router = useRouter();
  const [rapports, setRapports] = useState<RapportPerformance[]>([]);
  const [rapportSelectionne, setRapportSelectionne] =
    useState<RapportPerformance | null>(null);
  const [loading, setLoading] = useState(true);
  const [periodeFiltre, setPeriodeFiltre] = useState<string>("TOUTES");
  const [dateDebut, setDateDebut] = useState<string>("");
  const [dateFin, setDateFin] = useState<string>("");
  const [modeVisualisation, setModeVisualisation] = useState<
    "TABLEAU" | "GRAPHIQUE"
  >("TABLEAU");
  const [generating, setGenerating] = useState(false);

  // KPI dynamiques calculés depuis les rapports
  const [kpis, setKpis] = useState<KPIExecutive[]>([
    {
      label: "Dossiers Traités",
      value: 0,
      evolution: 0,
      target: 0,
      icon: FileText,
      color: "blue",
    },
    {
      label: "Taux de Traitement",
      value: 0,
      evolution: 0,
      target: 85,
      icon: CheckCircle,
      color: "green",
    },
    {
      label: "Délai Moyen (jours)",
      value: 0,
      evolution: 0,
      target: 3.5,
      icon: Clock,
      color: "orange",
    },
    {
      label: "Respect Délais",
      value: 0,
      evolution: 0,
      target: 90,
      icon: Target,
      color: "purple",
    },
  ]);

  // Chargement des rapports
  const chargerRapports = useCallback(async () => {
    try {
      const token = localStorage.getItem("auth-token");
      const response = await fetch("/api/rapports/performance", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setRapports(data.data.rapports);
          if (data.data.rapports.length > 0) {
            setRapportSelectionne(data.data.rapports[0]);
          }
        }
      } else {
        throw new Error("Erreur lors du chargement des rapports");
      }
    } catch (error) {
      console.error("Erreur chargement rapports:", error);
      setRapports([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Calcul des KPI dynamiques
  const calculerKPIDynamiques = useCallback(() => {
    if (rapports.length === 0) return;

    const dernierRapport = rapports[0];
    const rapportPrecedent = rapports[1];

    // Calcul des évolutions
    const evolutionDossiersTraites = rapportPrecedent
      ? ((dernierRapport.totalDossiersTraites -
          rapportPrecedent.totalDossiersTraites) /
          rapportPrecedent.totalDossiersTraites) *
        100
      : 0;

    const evolutionTauxTraitement = rapportPrecedent
      ? dernierRapport.tauxTraitement - rapportPrecedent.tauxTraitement
      : 0;

    const evolutionDelaiMoyen = rapportPrecedent
      ? rapportPrecedent.delaiMoyenTraitement -
        dernierRapport.delaiMoyenTraitement
      : 0;

    const evolutionRespectDelais = rapportPrecedent
      ? dernierRapport.tauxRespectDelais - rapportPrecedent.tauxRespectDelais
      : 0;

    setKpis([
      {
        label: "Dossiers Traités",
        value: dernierRapport.totalDossiersTraites,
        evolution: evolutionDossiersTraites,
        target: Math.round(dernierRapport.totalDossiersTraites * 1.1),
        icon: FileText,
        color: "blue",
      },
      {
        label: "Taux de Traitement",
        value: dernierRapport.tauxTraitement,
        evolution: evolutionTauxTraitement,
        target: 85,
        icon: CheckCircle,
        color: "green",
      },
      {
        label: "Délai Moyen (jours)",
        value: dernierRapport.delaiMoyenTraitement,
        evolution: evolutionDelaiMoyen,
        target: 3.5,
        icon: Clock,
        color: "orange",
      },
      {
        label: "Respect Délais",
        value: dernierRapport.tauxRespectDelais,
        evolution: evolutionRespectDelais,
        target: 90,
        icon: Target,
        color: "purple",
      },
    ]);
  }, [rapports]);

  // Effects
  useEffect(() => {
    chargerRapports();
  }, [chargerRapports]);

  useEffect(() => {
    calculerKPIDynamiques();
  }, [calculerKPIDynamiques]);

  const genererRapport = async () => {
    if (!dateDebut || !dateFin) {
      alert("Veuillez sélectionner une période");
      return;
    }

    setGenerating(true);
    try {
      const token = localStorage.getItem("auth-token");
      const response = await fetch("/api/rapports/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          dateDebut,
          dateFin,
          periode: "MENSUEL",
        }),
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          await chargerRapports();
          setDateDebut("");
          setDateFin("");
        } else {
          alert("Erreur: " + result.error);
        }
      } else {
        const errorData = await response.json();
        alert("Erreur: " + (errorData.error || "Erreur de génération"));
      }
    } catch (error) {
      console.error("Erreur génération rapport:", error);
      alert("Erreur lors de la génération du rapport");
    } finally {
      setGenerating(false);
    }
  };

  const exporterRapport = async (format: "PDF" | "EXCEL") => {
    if (!rapportSelectionne) return;

    try {
      const token = localStorage.getItem("auth-token");

      const rapportData = {
        periode: rapportSelectionne.periode,
        dateDebut: rapportSelectionne.dateDebut,
        dateFin: rapportSelectionne.dateFin,
        titre: rapportSelectionne.titre,
        indicateurs: {
          totalDossiersEntrants: rapportSelectionne.totalDossiersEntrants,
          totalDossiersTraites: rapportSelectionne.totalDossiersTraites,
          tauxTraitement: rapportSelectionne.tauxTraitement,
          delaiMoyenTraitement: rapportSelectionne.delaiMoyenTraitement,
          tauxRespectDelais: rapportSelectionne.tauxRespectDelais,
          totalDossiersEnRetard: rapportSelectionne.totalDossiersEnRetard,
        },
      };

      const response = await fetch(
        `/api/rapports/generer?format=${format.toLowerCase()}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(rapportData),
        }
      );

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `rapport-${rapportSelectionne.id}.${format.toLowerCase()}`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        alert("Erreur lors de l'export");
      }
    } catch (error) {
      console.error("Erreur export rapport:", error);
      alert("Erreur lors de l'export du rapport");
    }
  };

  const handlePrintAll = () => {
    window.print();
  };

  const handleExportToAdmin = async () => {
    if (!rapportSelectionne) return;

    try {
      await exporterRapport("EXCEL");
      console.log(
        "Rapport exporté vers l'administration:",
        rapportSelectionne.id
      );
    } catch (error) {
      console.error("Erreur export administration:", error);
    }
  };

  const filtrerRapports = rapports.filter((rapport) => {
    if (periodeFiltre === "TOUTES") return true;
    return rapport.periode === periodeFiltre;
  });

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Rapports de Performance
            </h1>
            <p className="text-gray-600 mt-1">
              Chargement des données analytiques...
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-gray-200 rounded-2xl p-6 animate-pulse">
              <div className="h-6 bg-gray-300 rounded mb-4 w-3/4"></div>
              <div className="h-4 bg-gray-300 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête institutionnel */}
      <div className="bg-gradient-to-r from-blue-900 to-blue-800 rounded-2xl p-8 text-white">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center space-x-3 mb-2">
              <Shield className="w-8 h-8" />
              <h1 className="text-2xl font-bold">
                Rapports de Performance Institutionnels
              </h1>
            </div>
            <p className="text-blue-100 text-lg">
              Tableaux de bord exécutifs - Cabinet du Gouverneur du Maniema
            </p>
            <p className="text-blue-200 text-sm mt-1">
              Données certifiées et analyses stratégiques pour le pilotage
              opérationnel
            </p>
          </div>
          <div className="bg-white/10 rounded-xl p-4 text-center">
            <div className="text-2xl font-bold">{new Date().getFullYear()}</div>
            <div className="text-blue-200 text-sm">Exercice en cours</div>
          </div>
        </div>
      </div>

      {/* KPI Executive dynamiques */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {kpis.map((kpi, index) => (
          <KPIExecutiveCard
            key={index}
            label={kpi.label}
            value={kpi.value}
            evolution={kpi.evolution}
            target={kpi.target}
            icon={kpi.icon}
            color={kpi.color}
          />
        ))}
      </div>

      {/* Contrôles de génération */}
      <GenerationControls
        dateDebut={dateDebut}
        dateFin={dateFin}
        periodeFiltre={periodeFiltre}
        modeVisualisation={modeVisualisation}
        onDateDebutChange={setDateDebut}
        onDateFinChange={setDateFin}
        onPeriodeFiltreChange={setPeriodeFiltre}
        onModeVisualisationChange={setModeVisualisation}
        onGenererRapport={genererRapport}
        generating={generating}
      />

      {/* Liste des rapports */}
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">
              Rapports Disponibles
            </h3>
            <div className="text-sm text-gray-600">
              {filtrerRapports.length} rapport(s) généré(s)
            </div>
          </div>
        </div>

        <div className="divide-y divide-gray-200">
          {filtrerRapports.length > 0 ? (
            filtrerRapports.map((rapport) => (
              <RapportListItem
                key={rapport.id}
                rapport={rapport}
                isSelected={rapportSelectionne?.id === rapport.id}
                onSelect={() => setRapportSelectionne(rapport)}
                onExport={exporterRapport}
              />
            ))
          ) : (
            <div className="p-12 text-center">
              <BarChart3 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Aucun rapport disponible
              </h3>
              <p className="text-gray-600 max-w-md mx-auto">
                Générez votre premier rapport périodique pour commencer
                l&apos;analyse des performances.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Actions globales */}
      <ExportActions
        onPrintAll={handlePrintAll}
        onExportToAdmin={handleExportToAdmin}
        hasRapports={rapports.length > 0}
      />
    </div>
  );
}
