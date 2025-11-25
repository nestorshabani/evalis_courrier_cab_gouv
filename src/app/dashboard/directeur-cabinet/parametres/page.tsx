// src/app/dashboard/directeur-cabinet/parametres/page.tsx
"use client";

import { useState, useEffect } from "react";
import {
  Settings,
  Bell,
  User,
  Save,
  Clock,
  Eye,
  BarChart3,
} from "lucide-react";
import { toast } from "sonner";
import { useParametres } from "@/hooks/useParametres";

type SectionParametres = "profil" | "notifications" | "preferences" | "delais";

interface ParametresUtilisateur {
  // Paramètres personnels
  langue: string;
  fuseauHoraire: string;
  themeSombre: boolean;

  // Notifications
  notifNouveauxDossiers: boolean;
  notifRetards: boolean;
  notifRapports: boolean;
  notifValidations: boolean;
  notificationsEmail: boolean;

  // Préférences de supervision
  afficherStatsAccueil: boolean;
  triDossiersParDefaut: string;
  alertesRetards: boolean;

  // Délais de supervision
  delaiAlerteAttribution: number;
  delaiAlerteTraitement: number;
  delaiAlerteValidation: number;
}

const parametresParDefaut: ParametresUtilisateur = {
  langue: "fr",
  fuseauHoraire: "Africa/Lubumbashi",
  themeSombre: false,
  notifNouveauxDossiers: true,
  notifRetards: true,
  notifRapports: true,
  notifValidations: true,
  notificationsEmail: true,
  afficherStatsAccueil: true,
  triDossiersParDefaut: "dateCreation",
  alertesRetards: true,
  delaiAlerteAttribution: 1,
  delaiAlerteTraitement: 5,
  delaiAlerteValidation: 1,
};

export default function ParametresPageDC() {
  const { parametres, stats, isLoading, sauvegarderParametres, isSaving } =
    useParametres();

  const [parametresLocaux, setParametresLocaux] =
    useState<ParametresUtilisateur>(parametresParDefaut);
  const [sectionActive, setSectionActive] =
    useState<SectionParametres>("profil");

  // Calculer les statistiques spécifiques pour le directeur de cabinet
  const dossiersEnAttente =
    (stats?.totalDossiers || 0) - (stats?.dossiersActifs || 0);
  const dossiersEnValidation = Math.floor((stats?.dossiersActifs || 0) * 0.3); // Estimation

  // Mettre à jour les paramètres locaux quand les données sont chargées
  useEffect(() => {
    if (parametres) {
      // Adapter les paramètres système aux paramètres utilisateur
      setParametresLocaux({
        langue: parametres.langue || "fr",
        fuseauHoraire: parametres.fuseauHoraire || "Africa/Lubumbashi",
        themeSombre: false, // À implémenter si nécessaire
        notifNouveauxDossiers: parametres.notifNouveauxDossiers || true,
        notifRetards: parametres.notifRetards || true,
        notifRapports: parametres.notifRapports || true,
        notifValidations: parametres.notifValidations || true,
        notificationsEmail: parametres.notificationsEmail || true,
        afficherStatsAccueil: true,
        triDossiersParDefaut: "dateCreation",
        alertesRetards: true,
        delaiAlerteAttribution: 1,
        delaiAlerteTraitement: 5,
        delaiAlerteValidation: 1,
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
    { id: "delais" as SectionParametres, nom: "Alertes", icon: Clock },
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
            Gérer vos préférences et paramètres de supervision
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

      {/* Statistiques de supervision */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl p-4 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium">
                Dossiers Actifs
              </p>
              <p className="text-2xl font-bold mt-1">
                {stats?.dossiersActifs || 0}
              </p>
            </div>
            <div className="p-2 bg-blue-400 rounded-xl">
              <Eye className="w-5 h-5" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-2xl p-4 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm font-medium">En Attente</p>
              <p className="text-2xl font-bold mt-1">{dossiersEnAttente}</p>
            </div>
            <div className="p-2 bg-green-400 rounded-xl">
              <Clock className="w-5 h-5" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl p-4 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm font-medium">
                En Validation
              </p>
              <p className="text-2xl font-bold mt-1">{dossiersEnValidation}</p>
            </div>
            <div className="p-2 bg-purple-400 rounded-xl">
              <BarChart3 className="w-5 h-5" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl p-4 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-orange-100 text-sm font-medium">En Retard</p>
              <p className="text-2xl font-bold mt-1">
                {stats?.dossiersEnRetard || 0}
              </p>
            </div>
            <div className="p-2 bg-orange-400 rounded-xl">
              <Clock className="w-5 h-5" />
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
            </div>
          </div>
        )}

        {sectionActive === "notifications" && (
          <div>
            <div className="flex items-center space-x-3 mb-6">
              <Bell className="w-6 h-6 text-purple-600" />
              <h2 className="text-lg font-semibold text-gray-900">
                Notifications
              </h2>
            </div>

            <div className="space-y-4">
              {[
                {
                  key: "notifNouveauxDossiers",
                  label: "Nouveaux dossiers en attente",
                  description:
                    "Alertes pour les nouveaux dossiers nécessitant une attribution",
                },
                {
                  key: "notifRetards",
                  label: "Dossiers en retard",
                  description: "Alertes pour les dossiers dépassant les délais",
                },
                {
                  key: "notifRapports",
                  label: "Rapports de performance",
                  description: "Notifications pour les rapports périodiques",
                },
                {
                  key: "notifValidations",
                  label: "Validations requises",
                  description: "Alertes lorsque votre validation est requise",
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
                Préférences de Supervision
              </h2>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    Afficher les statistiques à l'accueil
                  </p>
                  <p className="text-sm text-gray-500">
                    Afficher le tableau de bord des statistiques sur la page
                    d'accueil
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={parametresLocaux.afficherStatsAccueil}
                  onChange={(e) =>
                    handleChange("afficherStatsAccueil", e.target.checked)
                  }
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    Alertes de retard automatiques
                  </p>
                  <p className="text-sm text-gray-500">
                    Recevoir des alertes automatiques pour les dossiers en
                    retard
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={parametresLocaux.alertesRetards}
                  onChange={(e) =>
                    handleChange("alertesRetards", e.target.checked)
                  }
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tri par défaut des dossiers
                </label>
                <select
                  value={parametresLocaux.triDossiersParDefaut}
                  onChange={(e) =>
                    handleChange("triDossiersParDefaut", e.target.value)
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="dateCreation">Date de création</option>
                  <option value="priorite">Priorité</option>
                  <option value="delai">Délai restant</option>
                  <option value="statut">Statut</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {sectionActive === "delais" && (
          <div>
            <div className="flex items-center space-x-3 mb-6">
              <Clock className="w-6 h-6 text-cyan-600" />
              <h2 className="text-lg font-semibold text-gray-900">
                Alertes de Délais
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Alerte attribution (jours)
                </label>
                <input
                  type="number"
                  value={parametresLocaux.delaiAlerteAttribution}
                  onChange={(e) =>
                    handleChange(
                      "delaiAlerteAttribution",
                      parseInt(e.target.value)
                    )
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Alerter si non attribué depuis X jours
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Alerte traitement (jours)
                </label>
                <input
                  type="number"
                  value={parametresLocaux.delaiAlerteTraitement}
                  onChange={(e) =>
                    handleChange(
                      "delaiAlerteTraitement",
                      parseInt(e.target.value)
                    )
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Alerter si en traitement depuis X jours
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Alerte validation (jours)
                </label>
                <input
                  type="number"
                  value={parametresLocaux.delaiAlerteValidation}
                  onChange={(e) =>
                    handleChange(
                      "delaiAlerteValidation",
                      parseInt(e.target.value)
                    )
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Alerter si en validation depuis X jours
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
