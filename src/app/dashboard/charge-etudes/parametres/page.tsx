// src/app/dashboard/charge-etudes/parametres/page.tsx
"use client";

import { useState, useEffect } from "react";
import { Settings, Bell, User, Shield, Save, Eye } from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/hooks/useApi";

type SectionParametres = "profil" | "notifications" | "securite";

interface ParametresUtilisateur {
  // Profil
  nom: string;
  prenom?: string;
  telephone?: string;
  email: string;

  // Préférences
  langue: string;
  fuseauHoraire: string;
  themeSombre: boolean;
  notificationsEmail: boolean;
  notificationsPush: boolean;

  // Sécurité
  motDePasseActuel?: string;
  nouveauMotDePasse?: string;
  confirmerMotDePasse?: string;
}

const parametresParDefaut: ParametresUtilisateur = {
  nom: "",
  prenom: "",
  telephone: "",
  email: "",
  langue: "fr",
  fuseauHoraire: "Africa/Lubumbashi",
  themeSombre: false,
  notificationsEmail: true,
  notificationsPush: true,
};

export default function ChargeEtudesParametresPage() {
  const { apiCall } = useApi();
  const [parametres, setParametres] =
    useState<ParametresUtilisateur>(parametresParDefaut);
  const [sectionActive, setSectionActive] =
    useState<SectionParametres>("profil");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Charger les paramètres utilisateur
  const chargerParametres = async () => {
    try {
      setIsLoading(true);
      const response = await apiCall("/api/parametres/utilisateur");

      if (response.success) {
        setParametres({
          ...parametresParDefaut,
          ...(response.data as ParametresUtilisateur),
        });
      }
    } catch (error) {
      console.error("Erreur chargement paramètres:", error);
      toast.error("Erreur lors du chargement des paramètres");
    } finally {
      setIsLoading(false);
    }
  };

  // Sauvegarder les paramètres
  const sauvegarderParametres = async () => {
    try {
      setIsSaving(true);

      // Préparer les données à sauvegarder
      const donneesSauvegarde = {
        ...parametres,
        // Ne pas envoyer les champs de mot de passe vides
        ...(parametres.motDePasseActuel
          ? {
              motDePasseActuel: parametres.motDePasseActuel,
              nouveauMotDePasse: parametres.nouveauMotDePasse,
            }
          : {}),
      };

      const response = await apiCall("/api/parametres/utilisateur", {
        method: "PUT",
        body: JSON.stringify(donneesSauvegarde),
      });

      if (response.success) {
        toast.success("Paramètres sauvegardés avec succès");
        // Recharger les paramètres pour s'assurer de la synchronisation
        await chargerParametres();
      } else {
        throw new Error(response.error || "Erreur lors de la sauvegarde");
      }
    } catch (error) {
      console.error("Erreur sauvegarde paramètres:", error);
      toast.error("Erreur lors de la sauvegarde des paramètres");
    } finally {
      setIsSaving(false);
    }
  };

  const handleChange = (
    champ: keyof ParametresUtilisateur,
    valeur: string | boolean
  ) => {
    setParametres((prev) => ({
      ...prev,
      [champ]: valeur,
    }));
  };

  // Charger les paramètres au montage du composant
  useEffect(() => {
    chargerParametres();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sections = [
    { id: "profil" as SectionParametres, nom: "Mon Profil", icon: User },
    {
      id: "notifications" as SectionParametres,
      nom: "Notifications",
      icon: Bell,
    },
    { id: "securite" as SectionParametres, nom: "Sécurité", icon: Shield },
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50/50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg font-medium">
            Chargement de vos paramètres...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50/50">
      <div className="space-y-6 p-6">
        {/* En-tête */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg">
                <Settings className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Mes Paramètres
                </h1>
                <p className="text-gray-600 mt-1">
                  Gérez vos préférences personnelles et votre sécurité
                </p>
              </div>
            </div>

            <button
              onClick={sauvegarderParametres}
              disabled={isSaving}
              className="flex items-center space-x-2 px-6 py-3 bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 disabled:from-blue-400 disabled:to-blue-500 transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              <Save className="w-5 h-5" />
              <span className="font-semibold">
                {isSaving ? "Sauvegarde..." : "Sauvegarder"}
              </span>
            </button>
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
                    ? "bg-blue-100 text-blue-700 border border-blue-200"
                    : "text-gray-600 hover:bg-gray-100 border border-transparent"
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
                  Informations Personnelles
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nom *
                  </label>
                  <input
                    type="text"
                    value={parametres.nom}
                    onChange={(e) => handleChange("nom", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Prénom
                  </label>
                  <input
                    type="text"
                    value={parametres.prenom || ""}
                    onChange={(e) => handleChange("prenom", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email *
                  </label>
                  <input
                    type="email"
                    value={parametres.email}
                    onChange={(e) => handleChange("email", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Téléphone
                  </label>
                  <input
                    type="tel"
                    value={parametres.telephone || ""}
                    onChange={(e) => handleChange("telephone", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Langue
                  </label>
                  <select
                    value={parametres.langue}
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
                    value={parametres.fuseauHoraire}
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

              <div className="mt-6 pt-6 border-t border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      Mode sombre
                    </p>
                    <p className="text-sm text-gray-500">
                      Activer l'interface en mode sombre
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={parametres.themeSombre}
                    onChange={(e) =>
                      handleChange("themeSombre", e.target.checked)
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
                  Préférences de Notifications
                </h2>
              </div>

              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      Notifications par email
                    </p>
                    <p className="text-sm text-gray-500">
                      Recevoir des notifications par email pour les dossiers
                      assignés
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={parametres.notificationsEmail}
                    onChange={(e) =>
                      handleChange("notificationsEmail", e.target.checked)
                    }
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      Notifications internes
                    </p>
                    <p className="text-sm text-gray-500">
                      Afficher les notifications dans l'application
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={parametres.notificationsPush}
                    onChange={(e) =>
                      handleChange("notificationsPush", e.target.checked)
                    }
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-start space-x-3">
                    <Eye className="w-5 h-5 text-blue-600 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-blue-900">
                        Types de notifications reçues
                      </p>
                      <p className="text-sm text-blue-700 mt-1">
                        En tant que Chargé d'Études, vous recevrez des
                        notifications pour :
                      </p>
                      <ul className="text-sm text-blue-600 mt-2 space-y-1">
                        <li>• Nouveaux dossiers assignés</li>
                        <li>• Dossiers en approche d'échéance</li>
                        <li>• Dossiers en retard</li>
                        <li>• Demandes de validation</li>
                        <li>• Rappels de traitement</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {sectionActive === "securite" && (
            <div>
              <div className="flex items-center space-x-3 mb-6">
                <Shield className="w-6 h-6 text-green-600" />
                <h2 className="text-lg font-semibold text-gray-900">
                  Sécurité du Compte
                </h2>
              </div>

              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Mot de passe actuel
                    </label>
                    <input
                      type="password"
                      value={parametres.motDePasseActuel || ""}
                      onChange={(e) =>
                        handleChange("motDePasseActuel", e.target.value)
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="••••••••"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <p className="text-sm text-gray-500 mb-4">
                      Laissez ces champs vides si vous ne souhaitez pas modifier
                      votre mot de passe
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nouveau mot de passe
                    </label>
                    <input
                      type="password"
                      value={parametres.nouveauMotDePasse || ""}
                      onChange={(e) =>
                        handleChange("nouveauMotDePasse", e.target.value)
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="••••••••"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Confirmer le mot de passe
                    </label>
                    <input
                      type="password"
                      value={parametres.confirmerMotDePasse || ""}
                      onChange={(e) =>
                        handleChange("confirmerMotDePasse", e.target.value)
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="••••••••"
                    />
                  </div>
                </div>

                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-start space-x-3">
                    <Shield className="w-5 h-5 text-green-600 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-green-900">
                        Recommandations de sécurité
                      </p>
                      <ul className="text-sm text-green-700 mt-2 space-y-1">
                        <li>
                          • Utilisez un mot de passe d'au moins 8 caractères
                        </li>
                        <li>
                          • Combinez lettres, chiffres et caractères spéciaux
                        </li>
                        <li>• Ne réutilisez pas d'anciens mots de passe</li>
                        <li>• Changez votre mot de passe régulièrement</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bandeau d'information sur les permissions */}
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-6">
          <div className="flex items-start space-x-4">
            <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-blue-900">
                Paramètres disponibles pour votre rôle
              </h3>
              <p className="text-sm text-blue-700 mt-1">
                En tant que{" "}
                <span className="font-semibold">Chargé d'Études</span>, vous
                pouvez modifier vos paramètres personnels, vos préférences de
                notifications et la sécurité de votre compte. Les paramètres
                système globaux sont réservés aux administrateurs.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
