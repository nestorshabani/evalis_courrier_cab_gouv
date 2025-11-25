"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function HomePage() {
  const router = useRouter();
  const [progress, setProgress] = useState(5); // Commence à 5%

  useEffect(() => {
    // Pourcentages fixes et professionnels
    const percentages = [5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100];
    let currentIndex = 0;

    const progressTimer = setInterval(() => {
      if (currentIndex < percentages.length) {
        setProgress(percentages[currentIndex]);
        currentIndex++;
      } else {
        clearInterval(progressTimer);
      }
    }, 300); // Changement toutes les 300ms

    // Redirection après 4 secondes
    const redirectTimer = setTimeout(() => {
      router.push("/login");
    }, 4000);

    return () => {
      clearInterval(progressTimer);
      clearTimeout(redirectTimer);
    };
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-gray-100">
      <div className="text-center space-y-8 w-full max-w-sm mx-4">
        {/* Logo */}
        <div className="flex justify-center">
          <div className="w-24 h-24 bg-blue-600 rounded-full flex items-center justify-center shadow-xl">
            <svg
              className="w-12 h-12 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2v16z"
              />
            </svg>
          </div>
        </div>

        {/* Texte */}
        <div className="space-y-3">
          <h1 className="text-2xl font-bold text-gray-900">
            Cabinet du Gouverneur
          </h1>
        </div>

        {/* Progress Bar 3 couleurs RDC */}
        <div className="space-y-2">
          <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
            <div
              className="h-2 rounded-full transition-all duration-300 ease-out"
              style={{
                width: `${progress}%`,
                background:
                  "linear-gradient(90deg, #007FFF 0%, #007FFF 33%, #F7D618 33%, #F7D618 66%, #CE1126 66%, #CE1126 100%)",
              }}
            />
          </div>
          <p className="text-xs text-gray-500">Chargement {progress}%</p>
        </div>
      </div>
    </div>
  );
}
