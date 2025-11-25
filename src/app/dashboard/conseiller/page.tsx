// src/app/dashboard/conseiller/page.tsx

"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  FileText,
  Clock,
  AlertTriangle,
  CheckCircle,
  BarChart3,
  ArrowRight,
  Edit,
  Calendar,
} from "lucide-react";

interface StatsConseiller {
  dossiersAssignes: number;
  dossiersEnCours: number;
  dossiersEnRetard: number;
  notesTechniquesRedigees: number;
  tauxValidation: number;
  delaiMoyenTraitement: number;
}

interface DossierRecent {
  id: string;
  numero: string;
  objet: string;
  statut: string;
  priorite: string;
  coordination: { nom: string; couleur: string };
  datePriseEnCharge?: string;
  delaiTraitementMax: number;
  estEnRetard?: boolean;
}

export default function ConseillerDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState<StatsConseiller>({
    dossiersAssignes: 0,
    dossiersEnCours: 0,
    dossiersEnRetard: 0,
    notesTechniquesRedigees: 0,
    tauxValidation: 0,
    delaiMoyenTraitement: 0,
  });
  const [dossiersRecents, setDossiersRecents] = useState<DossierRecent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        console.log("🔍 [CONSEILLER] Début chargement dashboard");

        let token: string | null = null;
        if (typeof window !== "undefined") {
          token = localStorage.getItem("auth-token");
        }

        console.log("🔍 [CONSEILLER] Token:", token ? "PRÉSENT" : "ABSENT");

        if (!token) {
          console.warn("⚠️ [CONSEILLER] Token non trouvé → fallback");
          setStats({
            dossiersAssignes: 12,
            dossiersEnCours: 8,
            dossiersEnRetard: 2,
            notesTechniquesRedigees: 15,
            tauxValidation: 85,
            delaiMoyenTraitement: 3.2,
          });
          setDossiersRecents([
            {
              id: "1",
              numero: "DOS-2024-001",
              objet: "Analyse projet développement économique",
              statut: "EN_TRAITEMENT",
              priorite: "URGENT",
              coordination: {
                nom: "Développement Économique",
                couleur: "blue",
              },
              datePriseEnCharge: "2024-01-15",
              delaiTraitementMax: 7,
              estEnRetard: false,
            },
            {
              id: "2",
              numero: "DOS-2024-002",
              objet: "Étude impact environnemental",
              statut: "EN_VALIDATION",
              priorite: "NORMAL",
              coordination: { nom: "Environnement", couleur: "green" },
              datePriseEnCharge: "2024-01-10",
              delaiTraitementMax: 10,
              estEnRetard: false,
            },
          ]);
          setLoading(false);
          return;
        }

        const testUrls = [
          "/api/dashboard/stats",
          "/api/dossiers/mes-dossiers?limit=5",
        ];

        for (const url of testUrls) {
          try {
            console.log(`🔍 [CONSEILLER] Test URL: ${url}`);
            const response = await fetch(url, {
              headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
              },
            });
            console.log(`📊 [CONSEILLER] ${url} → Status: ${response.status}`);
          } catch (error) {
            console.error(`💥 [CONSEILLER] ${url} → Exception:`, error);
          }
        }

        const [statsResponse, dossiersResponse] = await Promise.all([
          fetch("/api/dashboard/stats", {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }),
          fetch("/api/dossiers/mes-dossiers?limit=5", {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }),
        ]);

        if (statsResponse.ok) {
          const statsData = await statsResponse.json();
          console.log("✅ [CONSEILLER] Stats données:", statsData);
          setStats(statsData);
        } else {
          const errorText = await statsResponse.text();
          console.error("❌ [CONSEILLER] Erreur stats:", errorText);
          if (statsResponse.status === 401) {
            localStorage.removeItem("auth-token");
          }
        }

        if (dossiersResponse.ok) {
          const dossiersData = await dossiersResponse.json();
          console.log("✅ [CONSEILLER] Dossiers données:", dossiersData);
          setDossiersRecents(dossiersData.dossiers || []);
        } else {
          const errorText = await dossiersResponse.text();
          console.error("❌ [CONSEILLER] Erreur dossiers:", errorText);
          if (dossiersResponse.status === 401) {
            localStorage.removeItem("auth-token");
          }
        }
      } catch (error) {
        console.error("❌ [CONSEILLER] Erreur chargement dashboard:", error);
        setStats({
          dossiersAssignes: 12,
          dossiersEnCours: 8,
          dossiersEnRetard: 2,
          notesTechniquesRedigees: 15,
          tauxValidation: 85,
          delaiMoyenTraitement: 3.2,
        });
        setDossiersRecents([
          {
            id: "1",
            numero: "DOS-2024-001",
            objet: "Analyse projet développement économique",
            statut: "EN_TRAITEMENT",
            priorite: "URGENT",
            coordination: { nom: "Développement Économique", couleur: "blue" },
            datePriseEnCharge: "2024-01-15",
            delaiTraitementMax: 7,
            estEnRetard: false,
          },
          {
            id: "2",
            numero: "DOS-2024-002",
            objet: "Étude impact environnemental",
            statut: "EN_VALIDATION",
            priorite: "NORMAL",
            coordination: { nom: "Environnement", couleur: "green" },
            datePriseEnCharge: "2024-01-10",
            delaiTraitementMax: 10,
            estEnRetard: false,
          },
        ]);
      } finally {
        console.log("🔍 [CONSEILLER] Fin chargement, setLoading(false)");
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const actionsRapides = [
    {
      titre: "Mes Dossiers",
      description: "Consulter et traiter vos dossiers assignés",
      icon: FileText,
      action: () => router.push("/dashboard/conseiller/mes-dossiers"),
      couleur: "blue" as const,
    },
    {
      titre: "Rédiger Note",
      description: "Créer une nouvelle note technique",
      icon: Edit,
      action: () =>
        router.push("/dashboard/conseiller/notes-techniques/nouvelle"),
      couleur: "green" as const,
    },
    {
      titre: "Notes Techniques",
      description: "Consulter vos notes techniques rédigées",
      icon: BarChart3,
      action: () => router.push("/dashboard/conseiller/notes-techniques"),
      couleur: "purple" as const,
    },
    {
      titre: "Calendrier",
      description: "Voir vos échéances et délais",
      icon: Calendar,
      action: () => router.push("/dashboard/calendrier"),
      couleur: "orange" as const,
    },
  ];

  const couleurs = {
    blue: {
      bg: "bg-blue-100",
      hover: "hover:bg-blue-200",
      text: "text-blue-600",
      border: "border-blue-200",
    },
    green: {
      bg: "bg-green-100",
      hover: "hover:bg-green-200",
      text: "text-green-600",
      border: "border-green-200",
    },
    purple: {
      bg: "bg-purple-100",
      hover: "hover:bg-purple-200",
      text: "text-purple-600",
      border: "border-purple-200",
    },
    orange: {
      bg: "bg-orange-100",
      hover: "hover:bg-orange-200",
      text: "text-orange-600",
      border: "border-orange-200",
    },
    red: {
      bg: "bg-red-100",
      hover: "hover:bg-red-200",
      text: "text-red-600",
      border: "border-red-200",
    },
    yellow: {
      bg: "bg-yellow-100",
      hover: "hover:bg-yellow-200",
      text: "text-yellow-600",
      border: "border-yellow-200",
    },
    gray: {
      bg: "bg-gray-100",
      hover: "hover:bg-gray-200",
      text: "text-gray-600",
      border: "border-gray-200",
    },
  };

  const getCouleurStatut = (statut: string) => {
    switch (statut) {
      case "EN_ATTENTE":
        return couleurs.yellow;
      case "EN_TRAITEMENT":
        return couleurs.blue;
      case "EN_VALIDATION":
        return couleurs.orange;
      case "VALIDE":
        return couleurs.green;
      case "REJETE":
        return couleurs.red;
      default:
        return couleurs.gray;
    }
  };

  const getCouleurPriorite = (priorite: string) => {
    switch (priorite) {
      case "URGENT":
        return couleurs.red;
      case "ELEVEE":
        return couleurs.orange;
      case "NORMAL":
        return couleurs.blue;
      case "BASSE":
        return couleurs.gray;
      default:
        return couleurs.gray;
    }
  };

  const getJoursRestants = (dossier: DossierRecent) => {
    if (!dossier.datePriseEnCharge) return null;

    const datePriseEnCharge = new Date(dossier.datePriseEnCharge);
    const dateEcheance = new Date(datePriseEnCharge);
    dateEcheance.setDate(dateEcheance.getDate() + dossier.delaiTraitementMax);

    const aujourdhui = new Date();
    const diffTime = dateEcheance.getTime() - aujourdhui.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    return diffDays;
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Tableau de Bord - Conseiller
            </h1>
            <p className="text-gray-600 mt-1">Chargement...</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-gray-200 rounded-2xl p-6 animate-pulse">
              <div className="h-8 bg-gray-300 rounded mb-2"></div>
              <div className="h-4 bg-gray-300 rounded"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Tableau de Bord - Conseiller
          </h1>
          <p className="text-gray-600 mt-1">
            Analyse stratégique et recommandations techniques
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">
                Dossiers Assignés
              </p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats.dossiersAssignes}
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
              <p className="text-sm font-medium text-gray-600">
                En Cours de Traitement
              </p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats.dossiersEnCours}
              </p>
            </div>
            <div className="p-3 bg-orange-50 text-orange-600 rounded-xl">
              <Clock className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">
                Dossiers en Retard
              </p>
              <p className="text-2xl font-bold text-red-600 mt-1">
                {stats.dossiersEnRetard}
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
              <p className="text-sm font-medium text-gray-600">
                Notes Techniques
              </p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats.notesTechniquesRedigees}
              </p>
            </div>
            <div className="p-3 bg-green-50 text-green-600 rounded-xl">
              <Edit className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">
                Taux de Validation
              </p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats.tauxValidation}%
              </p>
            </div>
            <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
              <CheckCircle className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Délai Moyen</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats.delaiMoyenTraitement}j
              </p>
            </div>
            <div className="p-3 bg-gray-50 text-gray-600 rounded-xl">
              <BarChart3 className="w-6 h-6" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {actionsRapides.map((action, index) => {
          const {
            icon: Icon,
            titre,
            description,
            action: onAction,
            couleur,
          } = action;
          const couleurStyle = couleurs[couleur];

          return (
            <button
              key={index}
              onClick={onAction}
              className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-all duration-200 text-left group hover:border-gray-300"
            >
              <div className="flex items-center space-x-3 mb-3">
                <div
                  className={`p-2 rounded-lg ${couleurStyle.bg} ${couleurStyle.hover} transition-colors`}
                >
                  <Icon className={`w-5 h-5 ${couleurStyle.text}`} />
                </div>
                <h3 className="text-lg font-semibold text-gray-900">{titre}</h3>
              </div>
              <p className="text-sm text-gray-600 mb-4">{description}</p>
              <div className="flex items-center text-sm font-medium text-gray-500 group-hover:text-gray-700">
                Accéder <ArrowRight className="w-4 h-4 ml-1" />
              </div>
            </button>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900">
            Dossiers Récents
          </h2>
          <button
            onClick={() => router.push("/dashboard/conseiller/mes-dossiers")}
            className="text-sm font-medium text-blue-600 hover:text-blue-700"
          >
            Voir tous
          </button>
        </div>

        <div className="space-y-4">
          {dossiersRecents.length > 0 ? (
            dossiersRecents.map((dossier) => {
              const couleurStatut = getCouleurStatut(dossier.statut);
              const couleurPriorite = getCouleurPriorite(dossier.priorite);
              const joursRestants = getJoursRestants(dossier);
              const estEnRetard = joursRestants !== null && joursRestants < 0;

              return (
                <div
                  key={dossier.id}
                  className="flex items-center justify-between p-4 border border-gray-100 rounded-lg hover:bg-gray-50"
                >
                  <div className="flex items-center space-x-4">
                    <div className={`p-2 rounded-lg ${couleurStatut.bg}`}>
                      <FileText className={`w-4 h-4 ${couleurStatut.text}`} />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">
                        {dossier.numero}
                      </p>
                      <p className="text-sm text-gray-600">{dossier.objet}</p>
                      <div className="flex items-center space-x-2 mt-1">
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full ${couleurPriorite.bg} ${couleurPriorite.text}`}
                        >
                          {dossier.priorite}
                        </span>
                        <span className="text-xs text-gray-500">
                          {dossier.coordination.nom}
                        </span>
                        {joursRestants !== null && (
                          <span
                            className={`text-xs font-medium ${
                              estEnRetard
                                ? "text-red-600"
                                : joursRestants <= 2
                                ? "text-orange-600"
                                : "text-green-600"
                            }`}
                          >
                            {estEnRetard
                              ? `Retard: ${Math.abs(joursRestants)}j`
                              : `${joursRestants}j restant(s)`}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-4">
                    <div
                      className={`px-3 py-1 rounded-full text-xs font-medium ${couleurStatut.bg} ${couleurStatut.text}`}
                    >
                      {dossier.statut.replace("_", " ")}
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-8 text-gray-500">
              <FileText className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p>Aucun dossier récent</p>
            </div>
          )}
        </div>
      </div>

      {stats.dossiersEnRetard > 0 && (
        <div className="bg-red-50 rounded-2xl border border-red-200 p-6">
          <div className="flex items-start space-x-3">
            <div className="p-2 bg-red-100 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-red-900 mb-2">
                Attention : Dossiers en Retard
              </h3>
              <p className="text-sm text-red-700">
                {stats.dossiersEnRetard} dossier(s) dépasse(nt) les délais de
                traitement. Veuillez prioriser leur traitement.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
