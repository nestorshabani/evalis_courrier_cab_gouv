// src/app/dashboard/page.tsx
import {
  Clock,
  CheckCircle,
  AlertTriangle,
  FileText,
  Inbox,
} from "lucide-react";
import { AuthServerService } from "@/lib/auth-server";
import { StatsService } from "@/lib/stats-service";
import StatCard from "./components/stat-card";
import DossiersChart from "./components/dossiers-chart.tsx";
import PriorityDistribution from "./components/priority-distribution";
import CoordinationPerformance from "./components/coordination";
import RecentDossiers from "./components/recent-dossier";
import UpcomingEvents from "./components/upcoming-events";
import QuickActionsGrid from "./components/quick-actions-grid";
import { redirect } from "next/navigation";

// FONCTION : Déterminer le dashboard selon le rôle
function getDashboardPathByRole(role: string): string {
  const dashboardPaths: Record<string, string> = {
    SUPER_ADMIN: "/dashboard",
    DIRECTEUR_CABINET: "/dashboard/directeur-cabinet",
    MINISTRE_FINANCES: "/dashboard/ministre-finances",
    CONSEILLER: "/dashboard/conseiller",
    CHARGE_ETUDES: "/dashboard/charge-etudes",
    AGENT_RECEPTION: "/dashboard/agent-reception",
  };
  return dashboardPaths[role] || "/dashboard";
}

export default async function DashboardPage() {
  const user = await AuthServerService.getCurrentUser();

  if (!user) {
    redirect("/login");
  }

 
  const correctDashboard = getDashboardPathByRole(user.role);
  if (correctDashboard !== "/dashboard") {
    redirect(correctDashboard);
  }

  // ONTINUER SEULEMENT POUR SUPER_ADMIN
  const isAgentReception = user.role === "AGENT_RECEPTION";
  const stats = await StatsService.getStatsUtilisateur(
    user.id,
    user.role,
    user.coordinationId || undefined
  );

  // FONCTION SÉCURISÉE POUR ACCÉDER AUX STATS
  const getStatValue = (statName: string): number => {
    // Vérifier si la propriété existe dans l'objet stats
    if (stats && typeof stats === "object" && statName in stats) {
      const value = (stats as unknown as Record<string, unknown>)[statName];
      return typeof value === "number" ? value : 0;
    }
    return 0;
  };

  return (
    <div className="space-y-6 p-6">
      {/* EN-TÊTE PROFESSIONNEL */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Tableau de Bord - Cabinet du Gouverneur
          </h1>
          <p className="text-gray-600 mt-1">
            {isAgentReception
              ? "Gestion des courriers entrants et sortants"
              : "Vue d'ensemble des activités et performance du cabinet"}
          </p>
        </div>
        <div className="text-sm text-gray-500 bg-blue-50 px-3 py-2 rounded-lg border border-blue-200">
          {new Date().toLocaleDateString("fr-FR", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </div>
      </div>

      {/* QUICK ACTIONS GRID - COMPOSANT EXISTANT */}
      <QuickActionsGrid user={user} />

      {/*  MÉTRIQUES COHÉRENTES PAR RÔLE */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {isAgentReception ? (
          // STATS COURRIERS COHÉRENTES
          <>
            <StatCard
              title="Courriers Aujourd'hui"
              value={getStatValue("courriersAujourdhui").toLocaleString()}
              icon={Inbox}
              description="Courriers enregistrés aujourd'hui"
              variant="primary"
            />

            <StatCard
              title="En Attente Attribution"
              value={getStatValue("courriersEnAttente").toLocaleString()}
              icon={Clock}
              description="Courriers non attribués"
              variant="warning"
            />

            <StatCard
              title="Taux Saisie Rapide"
              value={`${getStatValue("tauxSaisieRapide")}%`}
              icon={CheckCircle}
              description="Saisie dans l'heure"
              variant="success"
            />

            <StatCard
              title="Cette Semaine"
              value={getStatValue("courriersSemaine").toLocaleString()}
              icon={FileText}
              description="Courriers cette semaine"
              variant="primary"
            />
          </>
        ) : (
          //  STATS DOSSIERS COHÉRENTES
          <>
            <StatCard
              title="Dossiers Totaux"
              value={getStatValue("totalDossiers").toLocaleString()}
              icon={FileText}
              trend={{ value: 12.5, type: "positive" }}
              description="Total des dossiers du système"
              variant="primary"
            />

            <StatCard
              title="En Attente"
              value={getStatValue("dossiersEnAttente").toLocaleString()}
              icon={Clock}
              trend={{ value: 5.2, type: "negative" }}
              description="Attente attribution/traitement"
              variant="warning"
            />

            <StatCard
              title="Complétés Aujourd'hui"
              value={getStatValue(
                "dossiersCompletesAujourdhui"
              ).toLocaleString()}
              icon={CheckCircle}
              description="Dossiers clôturés aujourd'hui"
              variant="success"
            />

            <StatCard
              title="Dossiers en Retard"
              value={getStatValue("dossiersEnRetard").toLocaleString()}
              icon={AlertTriangle}
              description="Hors délai de traitement"
              variant="error"
            />
          </>
        )}
      </div>

      {/* CONTENU CONDITIONNEL COHÉRENT */}
      {!isAgentReception && (
        <>
          {/* CONTENU PRINCIPAL - ARCHITECTURE COHÉRENTE */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* COLONNE GAUCHE - GRAPHIQUES PRINCIPAUX */}
            <div className="xl:col-span-2 space-y-6">
              {/* ÉVOLUTION DES DOSSIERS */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Évolution des Dossiers
                  </h3>
                  <select className="text-sm border border-gray-300 rounded-xl px-3 py-2 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option>7 derniers jours</option>
                    <option>30 derniers jours</option>
                    <option>90 derniers jours</option>
                  </select>
                </div>
                <DossiersChart />
              </div>

              {/* PERFORMANCE PAR COORDINATION */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-6">
                  Performance par Coordination
                </h3>
                <CoordinationPerformance />
              </div>
            </div>

            {/* COLONNE DROITE - INFORMATIONS CONTEXTUELLES */}
            <div className="space-y-6">
              {/* DISTRIBUTION PAR PRIORITÉ */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Distribution des Priorités
                </h3>
                <PriorityDistribution />
              </div>

              {/* ÉVÉNEMENTS À VENIR */}
              <UpcomingEvents />
            </div>
          </div>

          {/* DOSSIERS RÉCENTS - UNIQUEMENT POUR AUTRES RÔLES */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">
                Dossiers Récents
              </h3>
              <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">
                Voir tous les dossiers
              </button>
            </div>
            <RecentDossiers />
          </div>
        </>
      )}

      {/* MESSAGE COHÉRENT POUR AGENT_RECEPTION */}
      {isAgentReception && (
        <div className="bg-blue-50 rounded-2xl border border-blue-200 p-6">
          <div className="flex items-start space-x-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <FileText className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-blue-900 mb-2">
                Interface Réception - Rôle Spécifique
              </h3>
              <div className="text-sm text-blue-700 space-y-1">
                <p>
                  • Votre rôle se limite à la gestion des courriers entrants
                </p>
                <p>
                  • Vous ne voyez pas le traitement des dossiers (workflow
                  métier)
                </p>
                <p>
                  • Accédez à l&apos;interface complète via &quot;Tableau de
                  Bord - Réception&quot;
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
