// src/app/dashboard/dossiers/components/dossiers-table.tsx
"use client";

import { Dossier } from "@/types/dossier";
import DossiersTableView from "./dossiers-table-view";
import DossiersGridView from "./dossiers-table-view";

interface DossiersTableProps {
  dossiers: Dossier[];
  viewMode: "table" | "grid";
}

export default function DossiersTable({
  dossiers,
  viewMode,
}: DossiersTableProps) {
  if (dossiers.length === 0) {
    return (
      <div className="text-center py-12 bg-gray-50 rounded-xl border-2 border-dashed border-gray-300">
        <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
          <span className="text-2xl">📁</span>
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Aucun dossier trouvé
        </h3>
        <p className="text-gray-500 max-w-sm mx-auto">
          Aucun dossier ne correspond à vos critères de recherche. Essayez de
          modifier vos filtres ou créez un nouveau dossier.
        </p>
      </div>
    );
  }

  return (
    <div>
      {viewMode === "table" ? (
        <DossiersTableView dossiers={dossiers} />
      ) : (
        <DossiersGridView dossiers={dossiers} />
      )}
    </div>
  );
}
