//src/app/dashboard/agent-reception/page.tsx
"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Inbox, FileText, Clock, CheckCircle, Plus } from "lucide-react";

interface StatsReception {
  courriersAujourdhui: number;
  courriersSemaine: number;
  enAttenteSaisie: number;
  tauxTraitement: number; // 🔥 CHANGÉ ICI
}

export default function AgentReceptionDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState<StatsReception | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = localStorage.getItem("auth-token");

        if (!token) {
          console.log(
            "⏳ Token non disponible, attente de l'authentification..."
          );
          setLoading(false);
          return;
        }

        const response = await fetch("/api/courriers/statistiques", {
          headers: { Authorization: `Bearer ${token}` },
        });

        console.log("📊 statistiques response status", response.status);

        if (response.ok) {
          const data = await response.json();
          console.log("📊 Données reçues côté client :", data);
          console.log(
            "📊 Avant setStats – data.data.stats :",
            data.data?.stats
          );

          if (data.success && data.data?.stats) {
            setStats(data.data.stats);
          } else {
            console.log("❌ Structure de données inattendue:", data);
            setStats(null);
          }
        } else if (response.status === 401 || response.status === 403) {
          console.log("🔐 Token rejeté, attente du nouveau token...");
          setStats(null);
        }
      } catch (error) {
        console.error("❌ Erreur attrapée dans fetchStats :", error);
        setStats(null);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const actionsRapides = [
    {
      titre: "Nouveau Courrier",
      description: "Enregistrer un nouveau courrier entrant",
      icon: Plus,
      action: () =>
        router.push("/dashboard/agent-reception/courriers/reception/nouveau"),
      couleur: "blue" as const,
    },
    {
      titre: "Voir Courriers",
      description: "Consulter l'historique des réceptions",
      icon: Inbox,
      action: () => router.push("/dashboard/agent-reception/courriers"),
      couleur: "green" as const,
    },
    {
      titre: "Courriers en Attente",
      description: "Courriers non encore attribués",
      icon: Clock,
      action: () =>
        router.push("/dashboard/agent-reception/courriers?statut=EN_ATTENTE"),
      couleur: "yellow" as const,
    },
  ];

  const couleurs = {
    blue: {
      bg: "bg-blue-100",
      hover: "hover:bg-blue-200",
      text: "text-blue-600",
    },
    green: {
      bg: "bg-green-100",
      hover: "hover:bg-green-200",
      text: "text-green-600",
    },
    yellow: {
      bg: "bg-yellow-100",
      hover: "hover:bg-yellow-200",
      text: "text-yellow-600",
    },
    purple: {
      bg: "bg-purple-100",
      hover: "hover:bg-purple-200",
      text: "text-purple-600",
    },
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Tableau de Bord - Réception
            </h1>
            <p className="text-gray-600 mt-1">Chargement...</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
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
            Tableau de Bord - Réception
          </h1>
          <p className="text-gray-600 mt-1">
            Interface de saisie et gestion des courriers entrants
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Aujourd'hui</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats?.courriersAujourdhui || 0}
              </p>
            </div>
            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
              <Inbox className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Cette Semaine</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats?.courriersSemaine || 0}
              </p>
            </div>
            <div className="p-3 bg-green-50 text-green-600 rounded-xl">
              <FileText className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">En Attente</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats?.enAttenteSaisie || 0}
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
                Taux Traitement
              </p>{" "}
              {/* 🔥 CHANGÉ ICI */}
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats?.tauxTraitement || 0}% {/* 🔥 CHANGÉ ICI */}
              </p>
            </div>
            <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
              <CheckCircle className="w-6 h-6" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {actionsRapides.map((action, index) => {
          const Icon = action.icon;
          const couleur = couleurs[action.couleur];

          return (
            <button
              key={index}
              onClick={action.action}
              className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-all duration-200 text-left group hover:border-gray-300"
            >
              <div className="flex items-center space-x-3 mb-3">
                <div
                  className={`p-2 rounded-lg ${couleur.bg} ${couleur.hover} transition-colors`}
                >
                  <Icon className={`w-5 h-5 ${couleur.text}`} />
                </div>
                <h3 className="text-lg font-semibold text-gray-900">
                  {action.titre}
                </h3>
              </div>
              <p className="text-sm text-gray-600">{action.description}</p>
            </button>
          );
        })}
      </div>

      <div className="bg-blue-50 rounded-2xl border border-blue-200 p-6">
        <div className="flex items-start space-x-3">
          <div className="p-2 bg-blue-100 rounded-lg">
            <Inbox className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-blue-900 mb-2">
              Procédure de Réception
            </h3>
            <div className="text-sm text-blue-700 space-y-1">
              <p>
                • Vérifier le double exemplaire du courrier (original + copie)
              </p>
              <p>• Saisir toutes les informations obligatoires</p>
              <p>• Générer l'accusé de réception automatiquement</p>
              <p>• Transmettre digitalement au Directeur de Cabinet</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
