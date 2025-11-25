// src/app/dashboard/agent-reception/parametres/page.tsx
"use client";

import { useState, useEffect } from "react";
import { Settings, Bell, User, Save, Mail, FileText } from "lucide-react";
import { toast } from "sonner";
import { useParametres } from "@/hooks/useParametres";

type SectionParametres = "profil" | "notifications" | "preferences";

interface ParametresUtilisateur {
  // Paramètres personnels
  langue: string;
  fuseauHoraire: string;
  themeSombre: boolean;

  // Notifications spécifiques à la réception
  notifNouveauxCourriers: boolean;
  notifCourriersImportants: boolean;
  notifAccusesReception: boolean;
  notificationsEmail: boolean;

  // Préférences de réception
  afficherAideSaisie: boolean;
  confirmationEnregistrement: boolean;
  formatDatePrefere: string;
}

const parametresParDefaut: ParametresUtilisateur = {
  langue: "fr",
  fuseauHoraire: "Africa/Lubumbashi",
  themeSombre: false,
  notifNouveauxCourriers: true,
  notifCourriersImportants: true,
  notifAccusesReception: true,
  notificationsEmail: true,
  afficherAideSaisie: true,
  confirmationEnregistrement: true,
  formatDatePrefere: "dd/MM/yyyy",
};

export default function ParametresPageAgentReception() {
  const { parametres, stats, isLoading, sauvegarderParametres, isSaving } =
    useParametres();

  const [parametresLocaux, setParametresLocaux] =
    useState<ParametresUtilisateur>(parametresParDefaut);
  const [sectionActive, setSectionActive] =
    useState<SectionParametres>("profil");

  // Mettre à jour les paramètres locaux quand les données sont chargées
  useEffect(() => {
    if (parametres) {
      // Adapter les paramètres système aux paramètres utilisateur
      setParametresLocaux({
        langue: parametres.langue || "fr",
        fuseauHoraire: parametres.fuseauHoraire || "Africa/Lubumbashi",
        themeSombre: false,
        notifNouveauxCourriers: true,
        notifCourriersImportants: true,
        notifAccusesReception: true,
        notificationsEmail: parametres.notificationsEmail || true,
        afficherAideSaisie: true,
        confirmationEnregistrement: true,
        formatDatePrefere: "dd/MM/yyyy",
      });
    }
  }, [parametres]);

  const handleChange = (
    champ: keyof ParametresUtilisateur,
    valeur: string | number | boolean
  ) => {
    setParametresLocaux((prev) => ({
      ...prev,
      [champ]: valeur,
    }));
  };

  const handleSauvegarder = async () => {
    try {
      await sauvegarderParametres(parametresLocaux);
      toast.success("Paramètres sauvegardés avec succès");
    } catch {
      toast.error("Erreur lors de la sauvegarde des paramètres");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  const sections = [
    { id: "profil" as SectionParametres, nom: "Profil", icon: User },
    {
      id: "notifications" as SectionParametres,
      nom: "Notifications",
      icon: Bell,
    },
    {
      id: "preferences" as SectionParametres,
      nom: "Préférences",
      icon: Settings,
    },
  ];

  return (
    <div className="space-y-6">
      {/* En-tête adapté */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Paramètres Personnels
          </h1>
          <p className="text-gray-600 mt-1">
            Gérer vos préférences et paramètres de réception
          </p>
        </div>

        <button
          onClick={handleSauvegarder}
          disabled={isSaving}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:bg-blue-400 transition-all duration-200"
        >
          <Save className="w-4 h-4" />
          <span className="font-medium">
            {isSaving ? "Sauvegarde..." : "Sauvegarder"}
          </span>
        </button>
      </div>

      {/* Statistiques de réception */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl p-4 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium">
                Courriers Aujourd'hui
              </p>
              <p className="text-2xl font-bold mt-1">
                {stats?.courriersAujourdhui || 0}
              </p>
            </div>
            <div className="p-2 bg-blue-400 rounded-xl">
              <Mail className="w-5 h-5" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-2xl p-4 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm font-medium">
                Courriers Ce Mois
              </p>
              <p className="text-2xl font-bold mt-1">
                {stats?.courriersCeMois || 0}
              </p>
            </div>
            <div className="p-2 bg-green-400 rounded-xl">
              <FileText className="w-5 h-5" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl p-4 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm font-medium">
                Dossiers Créés
              </p>
              <p className="text-2xl font-bold mt-1">
                {stats?.dossiersCrees || 0}
              </p>
            </div>
            <div className="p-2 bg-purple-400 rounded-xl">
              <FileText className="w-5 h-5" />
            </div>
          </div>
        </div>
      </div>

      {/* Navigation par sections */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4">
        <div className="flex space-x-1">
          {sections.map(({ id, nom, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setSectionActive(id)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all duration-200 ${
                sectionActive === id
                  ? "bg-blue-100 text-blue-700"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="font-medium">{nom}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Contenu des sections */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        {sectionActive === "profil" && (
          <div>
            <div className="flex items-center space-x-3 mb-6">
              <User className="w-6 h-6 text-blue-600" />
              <h2 className="text-lg font-semibold text-gray-900">
                Profil et Préférences
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Langue
                </label>
                <select
                  value={parametresLocaux.langue}
                  onChange={(e) => handleChange("langue", e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="fr">Français</option>
                  <option value="en">English</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Fuseau horaire
                </label>
                <select
                  value={parametresLocaux.fuseauHoraire}
                  onChange={(e) =>
                    handleChange("fuseauHoraire", e.target.value)
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="Africa/Lubumbashi">
                    Afrique/Lubumbashi (UTC+2)
                  </option>
                  <option value="Africa/Kinshasa">
                    Afrique/Kinshasa (UTC+1)
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Format de date préféré
                </label>
                <select
                  value={parametresLocaux.formatDatePrefere}
                  onChange={(e) =>
                    handleChange("formatDatePrefere", e.target.value)
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="dd/MM/yyyy">JJ/MM/AAAA</option>
                  <option value="MM/dd/yyyy">MM/JJ/AAAA</option>
                  <option value="yyyy-MM-dd">AAAA-MM-JJ</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {sectionActive === "notifications" && (
          <div>
            <div className="flex items-center space-x-3 mb-6">
              <Bell className="w-6 h-6 text-purple-600" />
              <h2 className="text-lg font-semibold text-gray-900">
                Notifications de Réception
              </h2>
            </div>

            <div className="space-y-4">
              {[
                {
                  key: "notifNouveauxCourriers",
                  label: "Nouveaux courriers entrants",
                  description:
                    "Alertes pour les nouveaux courriers à enregistrer",
                },
                {
                  key: "notifCourriersImportants",
                  label: "Courriers importants",
                  description:
                    "Notifications pour les courriers prioritaires ou urgents",
                },
                {
                  key: "notifAccusesReception",
                  label: "Accusés de réception",
                  description: "Confirmations d'enregistrement des courriers",
                },
                {
                  key: "notificationsEmail",
                  label: "Notifications par email",
                  description:
                    "Recevoir des copies des notifications par email",
                },
              ].map(({ key, label, description }) => (
                <div key={key} className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{label}</p>
                    <p className="text-sm text-gray-500">{description}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={
                      parametresLocaux[
                        key as keyof ParametresUtilisateur
                      ] as boolean
                    }
                    onChange={(e) =>
                      handleChange(
                        key as keyof ParametresUtilisateur,
                        e.target.checked
                      )
                    }
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {sectionActive === "preferences" && (
          <div>
            <div className="flex items-center space-x-3 mb-6">
              <Settings className="w-6 h-6 text-orange-600" />
              <h2 className="text-lg font-semibold text-gray-900">
                Préférences de Réception
              </h2>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    Afficher l'aide à la saisie
                  </p>
                  <p className="text-sm text-gray-500">
                    Afficher des conseils et exemples lors de la saisie des
                    courriers
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={parametresLocaux.afficherAideSaisie}
                  onChange={(e) =>
                    handleChange("afficherAideSaisie", e.target.checked)
                  }
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    Confirmation d'enregistrement
                  </p>
                  <p className="text-sm text-gray-500">
                    Afficher une confirmation après l'enregistrement d'un
                    courrier
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={parametresLocaux.confirmationEnregistrement}
                  onChange={(e) =>
                    handleChange("confirmationEnregistrement", e.target.checked)
                  }
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="mt-6 p-4 bg-blue-50 rounded-xl border border-blue-200">
              <div className="flex items-start space-x-3">
                <Mail className="w-5 h-5 text-blue-600 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-blue-900 mb-1">
                    Bonnes pratiques de réception
                  </h3>
                  <ul className="text-xs text-blue-700 space-y-1">
                    <li>
                      • Vérifier l'exhaustivité des informations avant
                      enregistrement
                    </li>
                    <li>• Classer les courriers par type d'expéditeur</li>
                    <li>• Générer systématiquement les accusés de réception</li>
                    <li>
                      • Signaler les courriers urgents au Directeur de Cabinet
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
