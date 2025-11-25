//src/app/dashboard/conseiller/parametres/page.tsx

"use client";

import { useState } from "react";
import { Settings, Bell, Moon, Sun, Globe, Save, Loader } from "lucide-react";
import { toast } from "sonner";

export default function ParametresPage() {

  const [isLoading, setIsLoading] = useState(false);
  const [settings, setSettings] = useState({
    // Préférences de notification
    notificationsEmail: true,
    notificationsPush: true,
    notifNouveauxDossiers: true,
    notifRetards: true,
    notifValidations: true,

    // Préférences d'affichage
    themeSombre: false,
    langue: "fr",

    // Préférences générales
    rappelEcheances: true,
  });

  const handleSettingChange = (
    key: keyof typeof settings,
    value: boolean | string
  ) => {
    setSettings((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleSaveSettings = async () => {
    try {
      setIsLoading(true);

      // Simuler la sauvegarde
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Appliquer le thème
      if (settings.themeSombre) {
        document.documentElement.classList.add("dark");
        localStorage.setItem("theme", "dark");
      } else {
        document.documentElement.classList.remove("dark");
        localStorage.setItem("theme", "light");
      }

      toast.success("Paramètres sauvegardés avec succès");
    } catch (error) {
      console.error("Erreur sauvegarde paramètres:", error);
      toast.error("Erreur lors de la sauvegarde des paramètres");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Paramètres</h1>
          <p className="text-gray-600 mt-1">
            Personnalisez votre expérience utilisateur
          </p>
        </div>

        <button
          onClick={handleSaveSettings}
          disabled={isLoading}
          className="flex items-center space-x-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors"
        >
          {isLoading ? (
            <Loader className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          <span>{isLoading ? "Sauvegarde..." : "Sauvegarder"}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Notifications */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center space-x-3 mb-6">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Bell className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                Notifications
              </h3>
              <p className="text-sm text-gray-600">
                Gérez vos préférences de notifications
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-900">
                  Notifications par email
                </p>
                <p className="text-sm text-gray-500">
                  Recevoir les notifications par email
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.notificationsEmail}
                  onChange={(e) =>
                    handleSettingChange("notificationsEmail", e.target.checked)
                  }
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-900">
                  Notifications push
                </p>
                <p className="text-sm text-gray-500">
                  Notifications dans l'application
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.notificationsPush}
                  onChange={(e) =>
                    handleSettingChange("notificationsPush", e.target.checked)
                  }
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-900">
                  Nouveaux dossiers
                </p>
                <p className="text-sm text-gray-500">
                  Alertes pour nouveaux dossiers assignés
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.notifNouveauxDossiers}
                  onChange={(e) =>
                    handleSettingChange(
                      "notifNouveauxDossiers",
                      e.target.checked
                    )
                  }
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-900">
                  Dossiers en retard
                </p>
                <p className="text-sm text-gray-500">
                  Alertes pour dossiers dépassant les délais
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.notifRetards}
                  onChange={(e) =>
                    handleSettingChange("notifRetards", e.target.checked)
                  }
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>
          </div>
        </div>

        {/* Apparence */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center space-x-3 mb-6">
            <div className="p-2 bg-purple-100 rounded-lg">
              {settings.themeSombre ? (
                <Moon className="w-5 h-5 text-purple-600" />
              ) : (
                <Sun className="w-5 h-5 text-purple-600" />
              )}
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Apparence</h3>
              <p className="text-sm text-gray-600">
                Personnalisez l'apparence de l'application
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-900">Mode sombre</p>
                <p className="text-sm text-gray-500">Activer le thème sombre</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.themeSombre}
                  onChange={(e) =>
                    handleSettingChange("themeSombre", e.target.checked)
                  }
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Langue
              </label>
              <select
                value={settings.langue}
                onChange={(e) => handleSettingChange("langue", e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="fr">Français</option>
                <option value="en">English</option>
              </select>
            </div>
          </div>
        </div>

        {/* Préférences générales */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center space-x-3 mb-6">
            <div className="p-2 bg-green-100 rounded-lg">
              <Settings className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                Préférences générales
              </h3>
              <p className="text-sm text-gray-600">
                Paramètres généraux de l'application
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-900">
                  Rappels d'échéances
                </p>
                <p className="text-sm text-gray-500">
                  Alertes pour les délais approchants
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.rappelEcheances}
                  onChange={(e) =>
                    handleSettingChange("rappelEcheances", e.target.checked)
                  }
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>
          </div>
        </div>

        {/* Aide et support */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center space-x-3 mb-6">
            <div className="p-2 bg-orange-100 rounded-lg">
              <Globe className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                Aide et support
              </h3>
              <p className="text-sm text-gray-600">Ressources et assistance</p>
            </div>
          </div>

          <div className="space-y-3">
            <button
              onClick={() => window.open("/guide-utilisation", "_blank")}
              className="w-full text-left p-3 text-sm text-gray-700 rounded-lg hover:bg-gray-50 transition-colors border border-gray-200"
            >
              <p className="font-medium">Guide d'utilisation</p>
              <p className="text-gray-500">Documentation complète du système</p>
            </button>

            <button
              onClick={() => window.open("/contact-support", "_blank")}
              className="w-full text-left p-3 text-sm text-gray-700 rounded-lg hover:bg-gray-50 transition-colors border border-gray-200"
            >
              <p className="font-medium">Contact support</p>
              <p className="text-gray-500">Contacter l'équipe technique</p>
            </button>

            <button
              onClick={() => window.open("/faq", "_blank")}
              className="w-full text-left p-3 text-sm text-gray-700 rounded-lg hover:bg-gray-50 transition-colors border border-gray-200"
            >
              <p className="font-medium">FAQ</p>
              <p className="text-gray-500">Questions fréquemment posées</p>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
