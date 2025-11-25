// src/app/dashboard/ministre-finances/parametres/page.tsx
"use client";

import { useState, useEffect } from "react";
import {
  Settings,
  Bell,
  User,
  Save,
  DollarSign,
  BarChart3,
  Shield,
  TrendingUp,
  Building,
  FileText,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { useParametres } from "@/hooks/useParametres";

type SectionParametres =
  | "profil"
  | "notifications"
  | "preferences"
  | "securite";

interface ParametresMinistre {
  // Paramètres personnels
  langue: string;
  fuseauHoraire: string;
  themeSombre: boolean;

  // Notifications spécifiques au ministre
  notifDossiersValidation: boolean;
  notifAlertesBudget: boolean;
  notifRapportsSectoriels: boolean;
  notifDecisionsImportantes: boolean;
  notificationsEmail: boolean;

  // Préférences ministre
  afficherIndicateursFinanciers: boolean;
  confirmationValidation: boolean;
  formatRapports: string;
  seuilAlerteBudget: number;

  // Sécurité
  verifDeuxFacteurs: boolean;
  journalAuditDetaille: boolean;
}

const parametresParDefaut: ParametresMinistre = {
  langue: "fr",
  fuseauHoraire: "Africa/Lubumbashi",
  themeSombre: false,
  notifDossiersValidation: true,
  notifAlertesBudget: true,
  notifRapportsSectoriels: true,
  notifDecisionsImportantes: true,
  notificationsEmail: true,
  afficherIndicateursFinanciers: true,
  confirmationValidation: true,
  formatRapports: "pdf",
  seuilAlerteBudget: 80,
  verifDeuxFacteurs: false,
  journalAuditDetaille: true,
};

export default function ParametresPageMinistreFinances() {
  const { parametres, stats, isLoading, sauvegarderParametres, isSaving } =
    useParametres();

  const [parametresLocaux, setParametresLocaux] =
    useState<ParametresMinistre>(parametresParDefaut);
  const [sectionActive, setSectionActive] =
    useState<SectionParametres>("profil");

  // Mettre à jour les paramètres locaux quand les données sont chargées
  useEffect(() => {
    if (parametres) {
      setParametresLocaux({
        langue: parametres.langue || "fr",
        fuseauHoraire: parametres.fuseauHoraire || "Africa/Lubumbashi",
        themeSombre: false,
        notifDossiersValidation: true,
        notifAlertesBudget: true,
        notifRapportsSectoriels: true,
        notifDecisionsImportantes: true,
        notificationsEmail: parametres.notificationsEmail || true,
        afficherIndicateursFinanciers: true,
        confirmationValidation: true,
        formatRapports: "pdf",
        seuilAlerteBudget: 80,
        verifDeuxFacteurs: parametres.verifDeuxFacteurs || false,
        journalAuditDetaille: true,
      });
    }
  }, [parametres]);

  const handleChange = (
    champ: keyof ParametresMinistre,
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
    {
      id: "securite" as SectionParametres,
      nom: "Sécurité",
      icon: Shield,
    },
  ];

  return (
    <div className="space-y-6">
      {/* En-tête ADAPTÉ ministre */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Paramètres Ministre des Finances
          </h1>
          <p className="text-gray-600 mt-1">
            Gérer vos préférences et paramètres de supervision financière
          </p>
        </div>

        <button
          onClick={handleSauvegarder}
          disabled={isSaving}
          className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-xl hover:bg-green-700 disabled:bg-green-400 transition-all duration-200 shadow-sm hover:shadow-md"
        >
          <Save className="w-4 h-4" />
          <span className="font-medium">
            {isSaving ? "Sauvegarde..." : "Sauvegarder"}
          </span>
        </button>
      </div>

      {/* Statistiques FINANCIÈRES ministre */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-2xl p-4 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm font-medium">
                Dossiers à Valider
              </p>
              <p className="text-2xl font-bold mt-1">
                {stats?.dossiersEnValidation || 0}
              </p>
            </div>
            <div className="p-2 bg-green-400 rounded-xl">
              <FileText className="w-5 h-5" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl p-4 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium">Budget Alloué</p>
              <p className="text-2xl font-bold mt-1">
                {stats?.budgetTotal
                  ? `${(stats.budgetTotal / 1000000).toFixed(0)}M`
                  : "0"}
              </p>
            </div>
            <div className="p-2 bg-blue-400 rounded-xl">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl p-4 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm font-medium">
                Taux Validation
              </p>
              <p className="text-2xl font-bold mt-1">
                {stats?.tauxValidation || 0}%
              </p>
            </div>
            <div className="p-2 bg-purple-400 rounded-xl">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl p-4 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-orange-100 text-sm font-medium">Délai Moyen</p>
              <p className="text-2xl font-bold mt-1">
                {stats?.delaiMoyenValidation || 0}j
              </p>
            </div>
            <div className="p-2 bg-orange-400 rounded-xl">
              <BarChart3 className="w-5 h-5" />
            </div>
          </div>
        </div>
      </div>

      {/* Navigation par sections */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4">
        <div className="flex space-x-1 overflow-x-auto">
          {sections.map(({ id, nom, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setSectionActive(id)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all duration-200 whitespace-nowrap ${
                sectionActive === id
                  ? "bg-green-100 text-green-700"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="font-medium">{nom}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Contenu des sections ADAPTÉ ministre */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        {sectionActive === "profil" && (
          <div>
            <div className="flex items-center space-x-3 mb-6">
              <User className="w-6 h-6 text-green-600" />
              <h2 className="text-lg font-semibold text-gray-900">
                Profil et Préférences Ministérielles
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
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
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
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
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
                  Format des rapports
                </label>
                <select
                  value={parametresLocaux.formatRapports}
                  onChange={(e) =>
                    handleChange("formatRapports", e.target.value)
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                >
                  <option value="pdf">PDF (Recommandé)</option>
                  <option value="excel">Excel</option>
                  <option value="html">HTML</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Seuil d'alerte budgétaire (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={parametresLocaux.seuilAlerteBudget}
                  onChange={(e) =>
                    handleChange("seuilAlerteBudget", parseInt(e.target.value))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Alerte lorsque l'exécution dépasse ce pourcentage
                </p>
              </div>
            </div>
          </div>
        )}

        {sectionActive === "notifications" && (
          <div>
            <div className="flex items-center space-x-3 mb-6">
              <Bell className="w-6 h-6 text-purple-600" />
              <h2 className="text-lg font-semibold text-gray-900">
                Notifications Ministérielles
              </h2>
            </div>

            <div className="space-y-4">
              {[
                {
                  key: "notifDossiersValidation",
                  label: "Dossiers en attente de validation",
                  description:
                    "Alertes pour les dossiers soumis à votre approbation financière",
                },
                {
                  key: "notifAlertesBudget",
                  label: "Alertes budgétaires",
                  description:
                    "Notifications pour les dépassements et écarts budgétaires",
                },
                {
                  key: "notifRapportsSectoriels",
                  label: "Rapports sectoriels disponibles",
                  description:
                    "Alertes pour les nouveaux rapports financiers générés",
                },
                {
                  key: "notifDecisionsImportantes",
                  label: "Décisions importantes",
                  description:
                    "Notifications pour les décisions stratégiques requises",
                },
                {
                  key: "notificationsEmail",
                  label: "Notifications par email",
                  description:
                    "Recevoir des copies des notifications ministérielles par email",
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
                        key as keyof ParametresMinistre
                      ] as boolean
                    }
                    onChange={(e) =>
                      handleChange(
                        key as keyof ParametresMinistre,
                        e.target.checked
                      )
                    }
                    className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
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
                    Afficher les indicateurs financiers
                  </p>
                  <p className="text-sm text-gray-500">
                    Afficher les KPIs financiers sur le tableau de bord
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={parametresLocaux.afficherIndicateursFinanciers}
                  onChange={(e) =>
                    handleChange(
                      "afficherIndicateursFinanciers",
                      e.target.checked
                    )
                  }
                  className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    Confirmation de validation
                  </p>
                  <p className="text-sm text-gray-500">
                    Demander confirmation avant de valider les dossiers
                    importants
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={parametresLocaux.confirmationValidation}
                  onChange={(e) =>
                    handleChange("confirmationValidation", e.target.checked)
                  }
                  className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                />
              </div>
            </div>

            <div className="mt-6 p-4 bg-green-50 rounded-xl border border-green-200">
              <div className="flex items-start space-x-3">
                <Building className="w-5 h-5 text-green-600 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-green-900 mb-1">
                    Bonnes pratiques ministérielles
                  </h3>
                  <ul className="text-xs text-green-700 space-y-1">
                    <li>
                      • Examiner systématiquement l'impact budgétaire des
                      décisions
                    </li>
                    <li>
                      • Valider les dossiers dans les délais réglementaires
                    </li>
                    <li>
                      • Consulter les rapports sectoriels avant prise de
                      décision
                    </li>
                    <li>
                      • Documenter les justifications des validations/rejets
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {sectionActive === "securite" && (
          <div>
            <div className="flex items-center space-x-3 mb-6">
              <Shield className="w-6 h-6 text-red-600" />
              <h2 className="text-lg font-semibold text-gray-900">
                Sécurité du Compte Ministériel
              </h2>
            </div>

            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    Vérification en deux étapes
                  </p>
                  <p className="text-sm text-gray-500">
                    Ajouter une couche de sécurité supplémentaire pour la
                    connexion
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={parametresLocaux.verifDeuxFacteurs}
                  onChange={(e) =>
                    handleChange("verifDeuxFacteurs", e.target.checked)
                  }
                  className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    Journal d'audit détaillé
                  </p>
                  <p className="text-sm text-gray-500">
                    Enregistrer toutes les actions importantes dans le journal
                    d'audit
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={parametresLocaux.journalAuditDetaille}
                  onChange={(e) =>
                    handleChange("journalAuditDetaille", e.target.checked)
                  }
                  className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                />
              </div>

              <div className="p-4 bg-red-50 rounded-xl border border-red-200">
                <div className="flex items-start space-x-3">
                  <AlertTriangle className="w-5 h-5 text-red-600 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-semibold text-red-900 mb-1">
                      Sécurité renforcée - Compte Ministériel
                    </h3>
                    <p className="text-xs text-red-700">
                      Votre compte bénéficie de mesures de sécurité avancées en
                      raison de son accès aux données financières sensibles.
                      Toutes vos actions sont tracées et soumises aux protocoles
                      de sécurité gouvernementaux.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
