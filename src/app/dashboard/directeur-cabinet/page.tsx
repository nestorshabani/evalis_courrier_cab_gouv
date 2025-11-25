// src/app/dashboard/directeur-cabinet/page.tsx
"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Users,
  FileText,
  Clock,
  CheckCircle,
  AlertTriangle,
  BarChart3,
  ArrowRight,
  Inbox,
  ClipboardList,
} from "lucide-react";

interface StatsDirecteur {
  totalDossiers: number;
  dossiersEnAttente: number;
  dossiersEnRetard: number;
  tauxValidation: number;
  courriersNonAttribues: number;
  performanceMoyenne: number;
}

interface DossierRecent {
  id: string;
  numero: string;
  objet: string;
  statut: string;
  coordination: { nom: string; couleur: string };
  dateAttribution?: string;
  assigneA?: { nom: string; prenom: string };
}

export default function DirecteurCabinetDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState<StatsDirecteur>({
    totalDossiers: 0,
    dossiersEnAttente: 0,
    dossiersEnRetard: 0,
    tauxValidation: 0,
    courriersNonAttribues: 0,
    performanceMoyenne: 0,
  });
  const [dossiersRecents, setDossiersRecents] = useState<DossierRecent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        console.log("🔍 [DASHBOARD] Début chargement dashboard");

        // Récupération cohérente depuis localStorage
        let token: string | null = null;
        if (typeof window !== "undefined") {
          token = localStorage.getItem("auth-token");
        }

        console.log("🔍 [DASHBOARD] Token:", token ? "PRÉSENT" : "ABSENT");

        if (!token) {
          console.warn(
            "⚠️ [DASHBOARD] Token non trouvé → fallback côté client"
          );
          // Fallback cohérent
          setStats({
            totalDossiers: 24,
            dossiersEnAttente: 8,
            dossiersEnRetard: 3,
            tauxValidation: 85,
            courriersNonAttribues: 5,
            performanceMoyenne: 78,
          });
          setDossiersRecents([
            {
              id: "1",
              numero: "DOS-2024-001",
              objet: "Demande de subvention agricole",
              statut: "EN_ATTENTE",
              coordination: { nom: "Agriculture", couleur: "green" },
            },
            {
              id: "2",
              numero: "DOS-2024-002",
              objet: "Projet infrastructure routière",
              statut: "EN_TRAITEMENT",
              coordination: { nom: "Infrastructures", couleur: "blue" },
              assigneA: { nom: "KABEDI", prenom: "Jean" },
            },
          ]);
          setLoading(false);
          return;
        }

        // TESTS INDIVIDUELS AVEC LOGS DÉTAILLÉS
        console.log("🔍 [DASHBOARD] Test des URLs API...");

        const testUrls = [
          "/api/dashboard/stats",
          "/api/dossiers/recent?limit=5",
        ];

        for (const url of testUrls) {
          try {
            console.log(`🔍 [DASHBOARD] Test URL: ${url}`);
            const response = await fetch(url, {
              headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
              },
            });

            console.log(
              `📊 [DASHBOARD] ${url} → Status: ${response.status} ${response.statusText}`
            );

            if (!response.ok) {
              const errorText = await response.text();
              console.error(`❌ [DASHBOARD] ${url} → Erreur:`, errorText);
            } else {
              const data = await response.json();
              console.log(`✅ [DASHBOARD] ${url} → Succès:`, data);
            }
          } catch (error) {
            console.error(`💥 [DASHBOARD] ${url} → Exception:`, error);
          }
        }

        // REQUÊTES ORIGINALES
        console.log("🔍 [DASHBOARD] Lancement des requêtes originales...");
        const [statsResponse, dossiersResponse] = await Promise.all([
          fetch("/api/dashboard/stats", {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }),
          fetch("/api/dossiers/recent?limit=5", {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }),
        ]);

        console.log(
          "🔍 [DASHBOARD] Stats status:",
          statsResponse.status,
          statsResponse.statusText
        );
        console.log(
          "🔍 [DASHBOARD] Dossiers status:",
          dossiersResponse.status,
          dossiersResponse.statusText
        );

        if (statsResponse.ok) {
          const statsData = await statsResponse.json();
          console.log("✅ [DASHBOARD] Stats données:", statsData);
          setStats(statsData);
        } else {
          const errorText = await statsResponse.text();
          console.error("❌ [DASHBOARD] Erreur stats:", errorText);

          if (statsResponse.status === 401) {
            localStorage.removeItem("auth-token");
          }
        }

        if (dossiersResponse.ok) {
          const dossiersData = await dossiersResponse.json();
          console.log("✅ [DASHBOARD] Dossiers données:", dossiersData);
          setDossiersRecents(dossiersData.dossiers || []);
        } else {
          const errorText = await dossiersResponse.text();
          console.error("❌ [DASHBOARD] Erreur dossiers:", errorText);

          if (dossiersResponse.status === 401) {
            localStorage.removeItem("auth-token");
          }
        }
      } catch (error) {
        console.error("❌ [DASHBOARD] Erreur chargement dashboard:", error);
        // Fallback sans throw
        setStats({
          totalDossiers: 24,
          dossiersEnAttente: 8,
          dossiersEnRetard: 3,
          tauxValidation: 85,
          courriersNonAttribues: 5,
          performanceMoyenne: 78,
        });
        setDossiersRecents([
          {
            id: "1",
            numero: "DOS-2024-001",
            objet: "Demande de subvention agricole",
            statut: "EN_ATTENTE",
            coordination: { nom: "Agriculture", couleur: "green" },
          },
          {
            id: "2",
            numero: "DOS-2024-002",
            objet: "Projet infrastructure routière",
            statut: "EN_TRAITEMENT",
            coordination: { nom: "Infrastructures", couleur: "blue" },
            assigneA: { nom: "KABEDI", prenom: "Jean" },
          },
        ]);
      } finally {
        console.log("🔍 [DASHBOARD] Fin chargement, setLoading(false)");
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const actionsRapides = [
    {
      titre: "Attribution Dossiers",
      description: "Attribuer les dossiers aux conseillers et chargés d'études",
      icon: Users,
      action: () =>
        router.push("/dashboard/directeur-cabinet/dossiers/en-attente"),
      couleur: "blue" as const,
    },
    {
      titre: "Validation Dossiers",
      description: "Valider les dossiers soumis par les équipes",
      icon: CheckCircle,
      action: () =>
        router.push("/dashboard/directeur-cabinet/dossiers/validation"),
      couleur: "green" as const,
    },
    {
      titre: "Rapports Performance",
      description: "Analyser les performances des équipes et coordinations",
      icon: BarChart3,
      action: () => router.push("/dashboard/directeur-cabinet/rapports"),
      couleur: "purple" as const,
    },
    {
      titre: "Courriers en Attente",
      description: "Gérer les courriers non encore attribués",
      icon: Inbox,
      action: () => router.push("/dashboard/directeur-cabinet/courriers"),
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

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Tableau de Bord - Directeur de Cabinet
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
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Tableau de Bord - Directeur de Cabinet
          </h1>
          <p className="text-gray-600 mt-1">
            Supervision générale et pilotage opérationnel du Cabinet
          </p>
        </div>
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">
                Dossiers Totaux
              </p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats.totalDossiers}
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
                En Attente d&apos;Attribution
              </p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats.dossiersEnAttente}
              </p>
            </div>
            <div className="p-3 bg-yellow-50 text-yellow-600 rounded-xl">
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
              <p className="text-2xl font-bold text-gray-900 mt-1">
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
                Taux de Validation
              </p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats.tauxValidation}%
              </p>
            </div>
            <div className="p-3 bg-green-50 text-green-600 rounded-xl">
              <CheckCircle className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">
                Courriers Non Attribués
              </p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats.courriersNonAttribues}
              </p>
            </div>
            <div className="p-3 bg-orange-50 text-orange-600 rounded-xl">
              <Inbox className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">
                Performance Moyenne
              </p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats.performanceMoyenne}%
              </p>
            </div>
            <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
              <BarChart3 className="w-6 h-6" />
            </div>
          </div>
        </div>
      </div>

      {/* Actions Rapides */}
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

      {/* Dossiers Récents */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900">
            Dossiers Récents
          </h2>
          <button
            onClick={() => router.push("/dashboard/directeur-cabinet/dossiers")}
            className="text-sm font-medium text-blue-600 hover:text-blue-700"
          >
            Voir tous
          </button>
        </div>

        <div className="space-y-4">
          {dossiersRecents.length > 0 ? (
            dossiersRecents.map((dossier) => {
              const couleurStatut = getCouleurStatut(dossier.statut);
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
                    </div>
                  </div>

                  <div className="flex items-center space-x-4">
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-900">
                        {dossier.coordination.nom}
                      </p>
                      {dossier.assigneA && (
                        <p className="text-sm text-gray-600">
                          {dossier.assigneA.prenom} {dossier.assigneA.nom}
                        </p>
                      )}
                    </div>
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
              <ClipboardList className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p>Aucun dossier récent</p>
            </div>
          )}
        </div>
      </div>

      {/* Alertes Importantes */}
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
                traitement. Veuillez relancer les équipes concernées.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
