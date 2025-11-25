// src/app/dashboard/directeur-cabinet/rapports/components/export-actions.tsx
"use client";

import { Printer, Mail } from "lucide-react";

interface ExportActionsProps {
  onPrintAll: () => void;
  onExportToAdmin: () => void;
  hasRapports?: boolean;
}

export default function ExportActions({
  onPrintAll,
  onExportToAdmin,
  hasRapports = false,
}: ExportActionsProps) {
  return (
    <div className="flex justify-center space-x-4 pt-4">
      <button
        onClick={onPrintAll}
        disabled={!hasRapports}
        className="px-6 py-3 bg-white border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
      >
        <Printer className="w-5 h-5" />
        <span>Imprimer tous les rapports</span>
      </button>
      <button
        onClick={onExportToAdmin}
        disabled={!hasRapports}
        className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
      >
        <Mail className="w-5 h-5" />
        <span>Exporter vers l&apos;administration</span>
      </button>
    </div>
  );
}
