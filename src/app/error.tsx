"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";
import Link from "next/link";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function Error({ error, reset }: ErrorProps) {
  useEffect(() => {
    console.error("Erreur application:", error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full text-center space-y-8">
        <div className="space-y-4">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto">
            <AlertTriangle className="w-10 h-10 text-red-600" />
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl font-bold text-gray-900">
              Erreur inattendue
            </h1>
            <p className="text-gray-500">
              Une erreur est survenue. Notre équipe technique a été notifiée.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={reset}
              className="inline-flex items-center px-6 py-3 border border-gray-300 rounded-lg shadow-sm text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors font-medium"
            >
              <RefreshCw className="w-5 h-5 mr-2" />
              Réessayer
            </button>

            <Link
              href="/"
              className="inline-flex items-center px-6 py-3 border border-transparent rounded-lg shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors font-medium"
            >
              <Home className="w-5 h-5 mr-2" />
              Accueil
            </Link>
          </div>

          <div className="text-sm text-gray-500">
            <p>Code d erreur: {error.digest || "N/A"}</p>
            <p>Cabinet du Gouverneur • Support technique</p>
          </div>
        </div>
      </div>
    </div>
  );
}
