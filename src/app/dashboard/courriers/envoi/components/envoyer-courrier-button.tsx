// src/app/dashboard/courriers/envoi/components/envoyer-courrier-button.tsx
"use client";

import { useState } from "react";
import { Send, CheckCircle, FileCheck } from "lucide-react";
import { cn } from "@/lib/utils";

interface EnvoyerCourrierButtonProps {
  courrierId: string;
  courrierNumero: string;
  currentStatut: "EN_ATTENTE" | "ENREGISTRE" | "TRAITE" | "ARCHIVE";
  onSuccess?: (nouveauStatut: string) => void;
  className?: string;
}

export default function EnvoyerCourrierButton({ 
  courrierId, 
  courrierNumero, 
  currentStatut,
  onSuccess,
  className 
}: EnvoyerCourrierButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);

  const handleEnvoi = async () => {
    if (currentStatut === "ARCHIVE") {
      console.warn("Impossible d'envoyer un courrier archivé");
      return;
    }

    setIsLoading(true);
    
    try {
      // Appel API réel pour mettre à jour le statut
      const response = await fetch(`/api/courriers/${courrierId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          statut: "TRAITE", // Statut conforme au schéma
          dateTraitement: new Date().toISOString(),
          commentaires: `Courrier envoyé le ${new Date().toLocaleDateString('fr-FR')}`
        }),
      });

      if (!response.ok) {
        throw new Error("Erreur lors de la mise à jour du statut");
      }

      // Journalisation de l'action d'envoi
      await fetch("/api/actions-traitement", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          typeAction: "ENVOI_COURRIER",
          courrierId: courrierId,
          description: `Envoi du courrier ${courrierNumero}`,
          dateDebut: new Date().toISOString(),
          dateFin: new Date().toISOString(),
        }),
      });

      setShowConfirmation(true);
      setTimeout(() => {
        setShowConfirmation(false);
        onSuccess?.("TRAITE");
      }, 3000);

    } catch (error) {
      console.error("Erreur lors de l'envoi:", error);
      // Gestion d'erreur utilisateur (toast, notification, etc.)
    } finally {
      setIsLoading(false);
    }
  };

  // Vérification si l'action est possible
  const canSend = currentStatut !== "ARCHIVE" && currentStatut !== "TRAITE";

  if (!canSend && !showConfirmation) {
    return (
      <div className={cn(
        "flex items-center space-x-2 px-4 py-2 bg-gray-100 text-gray-500 rounded-xl border border-gray-200 cursor-not-allowed",
        className
      )}>
        <FileCheck className="w-4 h-4" />
        <span className="font-medium">
          {currentStatut === "TRAITE" ? "Déjà traité" : "Archivé"}
        </span>
      </div>
    );
  }

  if (showConfirmation) {
    return (
      <div className={cn(
        "flex items-center space-x-2 px-4 py-2 bg-green-100 text-green-700 rounded-xl border border-green-200 animate-pulse",
        className
      )}>
        <CheckCircle className="w-4 h-4" />
        <span className="font-medium">Courrier traité</span>
      </div>
    );
  }

  return (
    <button
      onClick={handleEnvoi}
      disabled={isLoading || !canSend}
      className={cn(
        "flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-xl hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all duration-200 shadow-sm hover:shadow-md",
        className
      )}
    >
      {isLoading ? (
        <>
          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          <span className="font-medium">Traitement...</span>
        </>
      ) : (
        <>
          <Send className="w-4 h-4" />
          <span className="font-medium">Marquer comme traité</span>
        </>
      )}
    </button>
  );
}