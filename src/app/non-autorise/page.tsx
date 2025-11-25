// src/app/non-autorise/page.tsx
"use client";

import { useRouter } from "next/navigation";
import { Shield, ArrowLeft, Home } from "lucide-react";

export default function NonAutorisePage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
        <div className="p-8 text-center">
          {/* Icône */}
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Shield className="w-10 h-10 text-red-600" />
          </div>

          {/* Titre et message */}
          <h1 className="text-2xl font-bold text-gray-900 mb-3">
            Accès Non Autorisé
          </h1>
          <p className="text-gray-600 mb-2">
            Vous n'avez pas les permissions nécessaires pour accéder à cette
            page.
          </p>
          <p className="text-sm text-gray-500 mb-8">
            Si vous pensez qu'il s'agit d'une erreur, contactez votre
            administrateur.
          </p>

          {/* Actions */}
          <div className="space-y-3">
            <button
              onClick={() => router.push("/dashboard")}
              className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-medium"
            >
              <Home className="w-4 h-4" />
              <span>Retour au Tableau de Bord</span>
            </button>

            <button
              onClick={() => router.back()}
              className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-colors font-medium"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Page Précédente</span>
            </button>
          </div>

          {/* Informations supplémentaires */}
          <div className="mt-8 pt-6 border-t border-gray-200">
            <p className="text-xs text-gray-500">
              Code d'erreur:{" "}
              <code className="bg-gray-100 px-2 py-1 rounded">
                403_FORBIDDEN
              </code>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
