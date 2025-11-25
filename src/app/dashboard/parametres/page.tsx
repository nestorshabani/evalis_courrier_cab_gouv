//src/app/dashboard/parametres/page.tsx

//src/app/dashboard/parametres/page.tsx
"use client";

import { useState, useEffect } from "react";
import {
  Settings,
  Shield,
  Bell,
  Database,
  Users,
  FileText,
  Save,
  Clock,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { useParametres } from "@/hooks/useParametres";

type SectionParametres =
  | "general"
  | "securite"
  | "notifications"
  | "systeme"
  | "workflow"
  | "delais";

interface ParametresSysteme {
  nomCabinet: string;
  langue: string;
  fuseauHoraire: string;
  complexiteMdp: boolean;
  expirationMdp: number;
  verifDeuxFacteurs: boolean;
  tentativesMaxConnexion: number;
  dureeVerrouillageCompte: number;
  notifNouveauxDossiers: boolean;
  notifRetards: boolean;
  notifRapports: boolean;
  notifValidations: boolean;
  tailleMaxFichier: number;
  autoSauvegarde: boolean;
  frequenceSauvegarde: number;
  retentionLogs: number;
  delaisParDefaut?: {
    // Rendre optionnel avec ?
    attribution: number;
    traitement: number;
    validation: number;
  };
  creationAutoDossiers: boolean;
  notificationsEmail: boolean;
  relancesAutomatiques: boolean;
}

const parametresParDefaut: ParametresSysteme = {
  nomCabinet: "Cabinet du Gouverneur du Maniema",
  langue: "fr",
  fuseauHoraire: "Africa/Lubumbashi",
  complexiteMdp: true,
  expirationMdp: 90,
  verifDeuxFacteurs: false,
  tentativesMaxConnexion: 5,
  dureeVerrouillageCompte: 30,
  notifNouveauxDossiers: true,
  notifRetards: true,
  notifRapports: true,
  notifValidations: true,
  tailleMaxFichier: 10,
  autoSauvegarde: true,
  frequenceSauvegarde: 24,
  retentionLogs: 365,
  delaisParDefaut: {
    // Maintenant optionnel mais fourni par défaut
    attribution: 2,
    traitement: 7,
    validation: 2,
  },
  creationAutoDossiers: false,
  notificationsEmail: true,
  relancesAutomatiques: true,
};

export default function ParametresPage() {
  const {
    parametres,
    stats,
    configurationsDelai,
    isLoading,
    sauvegarderParametres,
    isSaving,
  } = useParametres();

  const [parametresLocaux, setParametresLocaux] =
    useState<ParametresSysteme>(parametresParDefaut);
  const [sectionActive, setSectionActive] =
    useState<SectionParametres>("general");

  useEffect(() => {
    if (parametres) {
      setParametresLocaux({
        ...parametresParDefaut,
        ...parametres,
        delaisParDefaut:
          parametres.delaisParDefaut || parametresParDefaut.delaisParDefaut,
      });
    }
  }, [parametres]);

  const handleChange = (
    champ: keyof ParametresSysteme,
    valeur: string | number | boolean
  ) => {
    setParametresLocaux((prev) => ({
      ...prev,
      [champ]: valeur,
    }));
  };

  const handleChangeDelai = (
    champ: keyof NonNullable<ParametresSysteme["delaisParDefaut"]>,
    valeur: number
  ) => {
    setParametresLocaux((prev) => ({
      ...prev,
      delaisParDefaut: {
        ...(prev.delaisParDefaut || parametresParDefaut.delaisParDefaut!),
        [champ]: valeur,
      },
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
    { id: "general" as SectionParametres, nom: "Général", icon: Settings },
    { id: "securite" as SectionParametres, nom: "Sécurité", icon: Shield },
    {
      id: "notifications" as SectionParametres,
      nom: "Notifications",
      icon: Bell,
    },
    { id: "systeme" as SectionParametres, nom: "Système", icon: Database },
    { id: "workflow" as SectionParametres, nom: "Workflow", icon: FileText },
    { id: "delais" as SectionParametres, nom: "Délais", icon: Clock },
  ];

  // Valeurs sécurisées pour les délais
  const delaisActuels =
    parametresLocaux.delaisParDefaut || parametresParDefaut.delaisParDefaut!;

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Paramètres Système
          </h1>
          <p className="text-gray-600 mt-1">
            Administration complète du système - {stats?.totalUtilisateurs || 0}{" "}
            utilisateurs actifs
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

      {/* Statistiques système */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Utilisateurs</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats?.totalUtilisateurs || 0}
              </p>
            </div>
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <Users className="w-5 h-5" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Dossiers</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats?.totalDossiers || 0}
              </p>
            </div>
            <div className="p-2 bg-green-50 text-green-600 rounded-xl">
              <FileText className="w-5 h-5" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Actifs</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats?.dossiersActifs || 0}
              </p>
            </div>
            <div className="p-2 bg-orange-50 text-orange-600 rounded-xl">
              <Clock className="w-5 h-5" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Courriers</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats?.totalCourriers || 0}
              </p>
            </div>
            <div className="p-2 bg-purple-50 text-purple-600 rounded-xl">
              <FileText className="w-5 h-5" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Logs/mois</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats?.journalEntriesMois || 0}
              </p>
            </div>
            <div className="p-2 bg-red-50 text-red-600 rounded-xl">
              <Database className="w-5 h-5" />
            </div>
          </div>
        </div>
      </div>

      {/* Contenu des sections */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        {sectionActive === "general" && (
          <div>
            <div className="flex items-center space-x-3 mb-6">
              <Settings className="w-6 h-6 text-blue-600" />
              <h2 className="text-lg font-semibold text-gray-900">
                Paramètres Généraux
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nom du Cabinet
                </label>
                <input
                  type="text"
                  value={parametresLocaux.nomCabinet}
                  onChange={(e) => handleChange("nomCabinet", e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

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

        {sectionActive === "securite" && (
          <div>
            <div className="flex items-center space-x-3 mb-6">
              <Shield className="w-6 h-6 text-green-600" />
              <h2 className="text-lg font-semibold text-gray-900">Sécurité</h2>
            </div>

            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    Complexité des mots de passe
                  </p>
                  <p className="text-sm text-gray-500">
                    Exiger des mots de passe complexes (min. 8 caractères,
                    majuscule, minuscule, chiffre)
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={parametresLocaux.complexiteMdp}
                  onChange={(e) =>
                    handleChange("complexiteMdp", e.target.checked)
                  }
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Expiration des mots de passe (jours)
                  </label>
                  <input
                    type="number"
                    value={parametresLocaux.expirationMdp}
                    onChange={(e) =>
                      handleChange("expirationMdp", parseInt(e.target.value))
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tentatives max de connexion
                  </label>
                  <input
                    type="number"
                    value={parametresLocaux.tentativesMaxConnexion}
                    onChange={(e) =>
                      handleChange(
                        "tentativesMaxConnexion",
                        parseInt(e.target.value)
                      )
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    Vérification en deux facteurs
                  </p>
                  <p className="text-sm text-gray-500">
                    Activer l'authentification à deux facteurs pour les
                    administrateurs
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={parametresLocaux.verifDeuxFacteurs}
                  onChange={(e) =>
                    handleChange("verifDeuxFacteurs", e.target.checked)
                  }
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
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
                  label: "Nouveaux dossiers",
                  description:
                    "Recevoir des notifications pour les nouveaux dossiers assignés",
                },
                {
                  key: "notifRetards",
                  label: "Dossiers en retard",
                  description:
                    "Alertes pour les dossiers en retard de traitement",
                },
                {
                  key: "notifRapports",
                  label: "Rapports périodiques",
                  description:
                    "Notifications pour les rapports hebdomadaires et mensuels",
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
                    "Envoyer des notifications par email en plus des alertes internes",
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
                        key as keyof ParametresSysteme
                      ] as boolean
                    }
                    onChange={(e) =>
                      handleChange(
                        key as keyof ParametresSysteme,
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

        {sectionActive === "systeme" && (
          <div>
            <div className="flex items-center space-x-3 mb-6">
              <Database className="w-6 h-6 text-orange-600" />
              <h2 className="text-lg font-semibold text-gray-900">Système</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Taille maximale des fichiers (MB)
                </label>
                <input
                  type="number"
                  value={parametresLocaux.tailleMaxFichier}
                  onChange={(e) =>
                    handleChange("tailleMaxFichier", parseInt(e.target.value))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Rétention des logs (jours)
                </label>
                <input
                  type="number"
                  value={parametresLocaux.retentionLogs}
                  onChange={(e) =>
                    handleChange("retentionLogs", parseInt(e.target.value))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Fréquence sauvegarde (heures)
                </label>
                <input
                  type="number"
                  value={parametresLocaux.frequenceSauvegarde}
                  onChange={(e) =>
                    handleChange(
                      "frequenceSauvegarde",
                      parseInt(e.target.value)
                    )
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    Sauvegarde automatique
                  </p>
                  <p className="text-sm text-gray-500">
                    Sauvegarder automatiquement la base de données
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={parametresLocaux.autoSauvegarde}
                  onChange={(e) =>
                    handleChange("autoSauvegarde", e.target.checked)
                  }
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
              </div>
            </div>
          </div>
        )}

        {sectionActive === "workflow" && (
          <div>
            <div className="flex items-center space-x-3 mb-6">
              <FileText className="w-6 h-6 text-indigo-600" />
              <h2 className="text-lg font-semibold text-gray-900">Workflow</h2>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    Création automatique des dossiers
                  </p>
                  <p className="text-sm text-gray-500">
                    Créer automatiquement un dossier pour chaque courrier
                    entrant
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={parametresLocaux.creationAutoDossiers}
                  onChange={(e) =>
                    handleChange("creationAutoDossiers", e.target.checked)
                  }
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    Relances automatiques
                  </p>
                  <p className="text-sm text-gray-500">
                    Envoyer automatiquement des relances pour les dossiers en
                    retard
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={parametresLocaux.relancesAutomatiques}
                  onChange={(e) =>
                    handleChange("relancesAutomatiques", e.target.checked)
                  }
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
              </div>
            </div>
          </div>
        )}

        {sectionActive === "delais" && (
          <div>
            <div className="flex items-center space-x-3 mb-6">
              <Clock className="w-6 h-6 text-cyan-600" />
              <h2 className="text-lg font-semibold text-gray-900">
                Délais par Défaut
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Attribution (jours)
                </label>
                <input
                  type="number"
                  value={delaisActuels.attribution}
                  onChange={(e) =>
                    handleChangeDelai("attribution", parseInt(e.target.value))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Délai maximum pour attribuer un dossier
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Traitement (jours)
                </label>
                <input
                  type="number"
                  value={delaisActuels.traitement}
                  onChange={(e) =>
                    handleChangeDelai("traitement", parseInt(e.target.value))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Délai maximum pour traiter un dossier
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Validation (jours)
                </label>
                <input
                  type="number"
                  value={delaisActuels.validation}
                  onChange={(e) =>
                    handleChangeDelai("validation", parseInt(e.target.value))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Délai maximum pour valider un dossier
                </p>
              </div>
            </div>

            {/* Configurations de délai par coordination */}
            <div className="mt-8">
              <h3 className="text-md font-semibold text-gray-900 mb-4">
                Configurations par Coordination
              </h3>
              {configurationsDelai && configurationsDelai.length > 0 ? (
                <div className="space-y-3">
                  {configurationsDelai.map((config) => (
                    <div
                      key={config.id}
                      className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border"
                    >
                      <div>
                        <p className="font-medium text-gray-900">
                          {config.coordination.nom}
                          {config.typeDossier && ` - ${config.typeDossier}`}
                        </p>
                        <p className="text-sm text-gray-500">
                          Attribution: {config.delaiAttributionMax}j |
                          Traitement: {config.delaiTraitementMax}j | Validation:{" "}
                          {config.delaiValidationMax}j
                        </p>
                      </div>
                      <span
                        className={`px-2 py-1 text-xs rounded-full ${
                          config.actif
                            ? "bg-green-100 text-green-800"
                            : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {config.actif ? "Actif" : "Inactif"}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <AlertTriangle className="w-8 h-8 mx-auto mb-2" />
                  <p>Aucune configuration de délai spécifique</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
