"use client";

import { useState } from "react";
import { CheckCircle, Clock, Archive, Mail, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { StatutCourrier } from "@prisma/client";

interface ChangerStatutButtonProps {
  courrierId: string;
  currentStatut: StatutCourrier;
  onStatutChange?: (nouveauStatut: StatutCourrier) => void;
  className?: string;
}

const statutConfig = {
  EN_ATTENTE: {
    label: "En attente",
    icon: Clock,
    color: "bg-yellow-100 text-yellow-800 border-yellow-200",
    next: ["ENREGISTRE", "TRAITE", "ARCHIVE"] as StatutCourrier[],
  },
  ENREGISTRE: {
    label: "Enregistré",
    icon: Mail,
    color: "bg-blue-100 text-blue-800 border-blue-200",
    next: ["TRAITE", "ARCHIVE"] as StatutCourrier[],
  },
  TRAITE: {
    label: "Traité",
    icon: CheckCircle,
    color: "bg-green-100 text-green-800 border-green-200",
    next: ["ARCHIVE"] as StatutCourrier[],
  },
  ARCHIVE: {
    label: "Archivé",
    icon: Archive,
    color: "bg-gray-100 text-gray-800 border-gray-200",
    next: [] as StatutCourrier[],
  },
};

export default function ChangerStatutButton({
  courrierId,
  currentStatut,
  onStatutChange,
  className,
}: ChangerStatutButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [commentaire, setCommentaire] = useState("");

  const currentConfig = statutConfig[currentStatut];
  const CurrentIcon = currentConfig.icon;

  const handleStatutChange = async (nouveauStatut: StatutCourrier) => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/courriers/${courrierId}/statut`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          statut: nouveauStatut,
          commentaires: commentaire || undefined,
        }),
      });

      if (!response.ok) {
        throw new Error("Erreur lors du changement de statut");
      }

      setCommentaire("");
      setIsOpen(false);
      onStatutChange?.(nouveauStatut);
    } catch (error) {
      console.error("Erreur changement statut:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={isLoading || currentConfig.next.length === 0}
        className={cn(
          "flex items-center space-x-2 px-3 py-2 rounded-xl border font-medium text-sm transition-colors",
          currentConfig.color,
          isLoading || currentConfig.next.length === 0
            ? "opacity-50 cursor-not-allowed"
            : "hover:shadow-md",
          className
        )}
      >
        <CurrentIcon className="w-4 h-4" />
        <span>{currentConfig.label}</span>
        {currentConfig.next.length > 0 && (
          <ChevronDown
            className={cn(
              "w-4 h-4 transition-transform",
              isOpen && "rotate-180"
            )}
          />
        )}
      </button>

      {isOpen && currentConfig.next.length > 0 && (
        <div className="absolute top-full left-0 mt-2 w-64 bg-white border border-gray-200 rounded-xl shadow-lg z-10">
          <div className="p-4 space-y-3">
            <h3 className="font-medium text-gray-900 text-sm">
              Changer le statut
            </h3>

            <div className="space-y-2">
              {currentConfig.next.map((statut) => {
                const config = statutConfig[statut];
                const Icon = config.icon;
                return (
                  <button
                    key={statut}
                    onClick={() => handleStatutChange(statut)}
                    disabled={isLoading}
                    className={cn(
                      "flex items-center space-x-3 w-full p-3 rounded-lg border text-left transition-colors",
                      config.color,
                      isLoading
                        ? "opacity-50 cursor-not-allowed"
                        : "hover:shadow-sm"
                    )}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="font-medium text-sm">{config.label}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-2">
                Commentaire (optionnel)
              </label>
              <textarea
                value={commentaire}
                onChange={(e) => setCommentaire(e.target.value)}
                placeholder="Raison du changement..."
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
