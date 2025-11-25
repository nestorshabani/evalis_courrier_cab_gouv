//src/app/dashboard/directeur-cabinet/dalais-echeances/page.tsx

"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Clock,
  AlertTriangle,
  TrendingUp,
  Users,
  Building,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import IndicateursRetards from "./components/indicateurs-retards";
import TableauDelais from "./components/tableau-delais";

interface CoordinationDelai {
  coordination: string;
  couleur: string;
  delaiMoyen: number;
  totalDossiers: number;
}

interface TendanceRetard {
  date: string;
  retards: number;
}

interface DossierDetail {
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
  priorite?: "HAUTE" | "MOYENNE" | "BASSE";
  delaiRestant?: number;
}

interface DelaisData {
  retards: {
    total: number;
    critiques: number;
    echeanceProche: number;
    tauxRetard: number;
  };
  delaisMoyens: CoordinationDelai[];
  tendanceRetards: TendanceRetard[];
  dossiersDetail: {
    enRetard: DossierDetail[];
    echeanceProche: DossierDetail[];
    retardCritique: DossierDetail[];
  };
}

export default function DelaisEcheancesPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [delaisData, setDelaisData] = useState<DelaisData | null>(null);
  const [vueActive, setVueActive] = useState<
    "retard" | "echeance" | "critique"
  >("retard");

  const chargerDelais = useCallback(async () => {
    try {
      setLoading(true);

      const token = localStorage.getItem("auth-token");
      if (!token) {
        toast.error("Session expirée");
        router.push("/login");
        return;
      }

      const response = await fetch("/api/supervision/delais", {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setDelaisData(data.data);
        } else {
          toast.error(data.error || "Erreur de chargement");
        }
      } else {
        toast.error("Erreur de connexion");
      }
    } catch (error) {
      console.error("Erreur chargement délais:", error);
      toast.error("Erreur lors du chargement des délais");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    chargerDelais();
  }, [chargerDelais]);

  const getCouleurDelai = (delai: number) => {
    if (delai > 15) return "text-red-600";
    if (delai > 7) return "text-orange-600";
    return "text-green-600";
  };

  const handleRelancer = (dossierId: string) => {
    console.log("Relancer dossier:", dossierId);
    toast.success("Relance programmée");
  };

  const handleReassigner = (dossierId: string) => {
    console.log("Réassigner dossier:", dossierId);
    toast.info("Ouverture de la réassignation");
  };

  const indicateurs = [
    {
      label: "Dossiers en Retard",
      valeur: delaisData?.retards.total || 0,
      variation: 12,
      couleur: "rouge" as const,
      icon: AlertTriangle,
    },
    {
      label: "Retards Critiques",
      valeur: delaisData?.retards.critiques || 0,
      variation: 8,
      couleur: "rouge" as const,
      icon: Clock,
    },
    {
      label: "Échéances Proches",
      valeur: delaisData?.retards.echeanceProche || 0,
      variation: -5,
      couleur: "jaune" as const,
      icon: TrendingUp,
    },
    {
      label: "Taux de Retard",
      valeur: delaisData?.retards.tauxRetard || 0,
      variation: 3,
      couleur: "bleu" as const,
      icon: Users,
    },
  ];

  const getDossiersPourVue = () => {
    switch (vueActive) {
      case "retard":
        return delaisData?.dossiersDetail.enRetard || [];
      case "echeance":
        return delaisData?.dossiersDetail.echeanceProche || [];
      case "critique":
        return delaisData?.dossiersDetail.retardCritique || [];
      default:
        return delaisData?.dossiersDetail.enRetard || [];
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Délais et Échéances
            </h1>
            <p className="text-gray-600 mt-1">Chargement des indicateurs...</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-gray-200 rounded-2xl p-6 animate-pulse">
              <div className="h-8 bg-gray-300 rounded mb-4 w-1/2 mx-auto"></div>
              <div className="h-6 bg-gray-300 rounded w-3/4 mx-auto"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Délais et Échéances
          </h1>
          <p className="text-gray-600 mt-1">
            Supervision des délais de traitement et échéances critiques
          </p>
        </div>
        <button
          onClick={chargerDelais}
          className="flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Actualiser</span>
        </button>
      </div>

      {/* Indicateurs avec composant */}
      <IndicateursRetards indicateurs={indicateurs} />

      {/* Navigation entre vues */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <div className="flex space-x-1 bg-gray-100 rounded-lg p-1 w-fit">
          {[
            {
              id: "retard" as const,
              label: "Dossiers en Retard",
              count: delaisData?.dossiersDetail.enRetard.length || 0,
            },
            {
              id: "echeance" as const,
              label: "Échéances Proches",
              count: delaisData?.dossiersDetail.echeanceProche.length || 0,
            },
            {
              id: "critique" as const,
              label: "Retards Critiques",
              count: delaisData?.dossiersDetail.retardCritique.length || 0,
            },
          ].map((vue) => (
            <button
              key={vue.id}
              onClick={() => setVueActive(vue.id)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-md transition-colors ${
                vueActive === vue.id
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <span>{vue.label}</span>
              <span
                className={`px-2 py-1 rounded-full text-xs font-medium ${
                  vueActive === vue.id
                    ? "bg-blue-100 text-blue-800"
                    : "bg-gray-200 text-gray-600"
                }`}
              >
                {vue.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Tableau des délais avec composant */}
      <TableauDelais
        dossiers={getDossiersPourVue()}
        type={vueActive}
        onRelancer={handleRelancer}
        onReassigner={handleReassigner}
      />

      {/* Délais moyens par coordination */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center space-x-2">
          <Building className="w-5 h-5 text-blue-600" />
          <span>Délais moyens par coordination</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {delaisData?.delaisMoyens && delaisData.delaisMoyens.length > 0 ? (
            delaisData.delaisMoyens.map((coordination, index) => (
              <div
                key={index}
                className="border border-gray-200 rounded-xl p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: coordination.couleur }}
                    ></div>
                    <span className="font-medium text-gray-900">
                      {coordination.coordination}
                    </span>
                  </div>
                  <span
                    className={`text-lg font-bold ${getCouleurDelai(
                      coordination.delaiMoyen
                    )}`}
                  >
                    {coordination.delaiMoyen}j
                  </span>
                </div>
                <div className="text-sm text-gray-600">
                  {coordination.totalDossiers} dossier(s) traités
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-full text-center py-8 text-gray-500">
              Aucune donnée de délai disponible
            </div>
          )}
        </div>
      </div>

      {/* Actions rapides */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Actions prioritaires
          </h3>
          <div className="space-y-3">
            <button
              onClick={() =>
                router.push("/dashboard/directeur-cabinet/calendrier")
              }
              className="w-full text-left p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <div className="font-medium text-gray-900">
                Voir le calendrier des échéances
              </div>
              <div className="text-sm text-gray-600">
                {delaisData?.retards.echeanceProche || 0} échéance(s) proche(s)
              </div>
            </button>

            <button
              onClick={() =>
                router.push(
                  "/dashboard/directeur-cabinet/dossiers?filtre=retard"
                )
              }
              className="w-full text-left p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <div className="font-medium text-gray-900">
                Examiner les dossiers en retard
              </div>
              <div className="text-sm text-gray-600">
                {delaisData?.retards.total || 0} dossier(s) en retard
              </div>
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Tendances récentes
          </h3>
          <div className="space-y-2">
            {delaisData?.tendanceRetards &&
            delaisData.tendanceRetards.length > 0 ? (
              delaisData.tendanceRetards.slice(-5).map((jour, index) => (
                <div key={index} className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">
                    {new Date(jour.date).toLocaleDateString("fr-FR", {
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                  <span className="font-medium text-gray-900">
                    {jour.retards} retard(s)
                  </span>
                </div>
              ))
            ) : (
              <div className="text-center py-4 text-gray-500">
                Aucune tendance disponible
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
