// src/app/dashboard/courriers/components/bouton-export.tsx
"use client";

import { useState } from "react";
import { FileDown, CheckCircle, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { FiltresCourrier } from "./filtres-avances";

interface BoutonExportProps {
  filtres: FiltresCourrier;
  typeListe: "reception" | "envoi" | "tous";
  className?: string;
}

export default function BoutonExport({
  filtres,
  typeListe,
  className,
}: BoutonExportProps) {
  const [isExporting, setIsExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState<
    "idle" | "success" | "error"
  >("idle");

  const handleExport = async () => {
    setIsExporting(true);
    setExportStatus("idle");

    try {
      // Construire les paramètres d'export
      const params = new URLSearchParams();

      // Ajouter les filtres
      Object.entries(filtres).forEach(([key, value]) => {
        if (value && key !== "search") {
          params.append(key, value.toString());
        }
      });

      // Ajouter le type de liste si spécifique
      if (typeListe !== "tous") {
        params.append(
          "type",
          typeListe === "reception" ? "ENTRANT" : "SORTANT"
        );
      }

      const response = await fetch(`/api/courriers/export?${params}`);

      if (!response.ok) {
        throw new Error("Erreur lors de l'export");
      }

      // Télécharger le fichier
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;

      // Récupérer le nom du fichier depuis les headers
      const contentDisposition = response.headers.get("content-disposition");
      let filename = "courriers-export.csv";
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="(.+)"/);
        if (filenameMatch) {
          filename = filenameMatch[1];
        }
      }

      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      setExportStatus("success");
      setTimeout(() => setExportStatus("idle"), 3000);
    } catch (error) {
      console.error("Erreur export:", error);
      setExportStatus("error");
      setTimeout(() => setExportStatus("idle"), 3000);
    } finally {
      setIsExporting(false);
    }
  };

  const getButtonText = () => {
    if (isExporting) return "Export en cours...";
    if (exportStatus === "success") return "Export réussi !";
    if (exportStatus === "error") return "Erreur d'export";
    return "Exporter";
  };

  const getButtonIcon = () => {
    if (isExporting) {
      return (
        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
      );
    }
    if (exportStatus === "success") return <CheckCircle className="w-4 h-4" />;
    if (exportStatus === "error") return <AlertCircle className="w-4 h-4" />;
    return <FileDown className="w-4 h-4" />;
  };

  const getButtonClass = () => {
    const baseClass =
      "flex items-center space-x-2 px-4 py-2 rounded-xl font-medium transition-colors";

    if (exportStatus === "success") {
      return cn(baseClass, "bg-green-600 text-white hover:bg-green-700");
    }
    if (exportStatus === "error") {
      return cn(baseClass, "bg-red-600 text-white hover:bg-red-700");
    }
    if (isExporting) {
      return cn(
        baseClass,
        "bg-blue-600 text-white opacity-50 cursor-not-allowed"
      );
    }
    return cn(baseClass, "bg-blue-600 text-white hover:bg-blue-700");
  };

  return (
    <button
      onClick={handleExport}
      disabled={isExporting}
      className={cn(getButtonClass(), className)}
    >
      {getButtonIcon()}
      <span>{getButtonText()}</span>
    </button>
  );
}
