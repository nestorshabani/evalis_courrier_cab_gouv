// src/app/dashboard/notes-techniques/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Brain,
  Plus,
  Edit,
  Download,
  User,
  Search,
  Filter,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

interface NoteTechnique {
  id: string;
  titre: string;
  dossier: {
    id: string;
    numero: string;
    objet: string;
  };
  dateCreation: string;
  statut: "BROUILLON" | "SOUMIS" | "VALIDE";
  auteur: {
    id: string;
    nom: string;
    prenom?: string;
  };
}

export default function NotesTechniquesPage() {
  const router = useRouter();
  const [notes, setNotes] = useState<NoteTechnique[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filtreStatut, setFiltreStatut] = useState("");

  const chargerNotes = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (searchTerm) params.append("search", searchTerm);
      if (filtreStatut) params.append("statut", filtreStatut);

      const response = await fetch(`/api/notes-techniques?${params}`);
      const result = await response.json();

      if (result.success) {
        setNotes(result.data.notes);
      } else {
        toast.error("Erreur lors du chargement des notes techniques");
      }
    } catch (error) {
      console.error("Erreur chargement notes:", error);
      toast.error("Erreur de connexion au serveur");
    } finally {
      setLoading(false);
    }
  }, [searchTerm, filtreStatut]);

  useEffect(() => {
    chargerNotes();
  }, [chargerNotes]);

  const getStatutColor = (statut: string) => {
    switch (statut) {
      case "BROUILLON":
        return "text-yellow-600 bg-yellow-50";
      case "SOUMIS":
        return "text-blue-600 bg-blue-50";
      case "VALIDE":
        return "text-green-600 bg-green-50";
      default:
        return "text-gray-600 bg-gray-50";
    }
  };

  const handleNouvelleNote = () => {
    // Rediriger vers la page de création
    router.push("/dashboard/notes-techniques/nouvelle");
  };

  const handleEditNote = (noteId: string) => {
    router.push(`/dashboard/notes-techniques/${noteId}/editer`);
  };

  const handleDownloadNote = async (noteId: string) => {
    try {
      const response = await fetch(`/api/notes-techniques/${noteId}/export`);
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `note-technique-${noteId}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        toast.success("Note technique téléchargée");
      } else {
        toast.error("Erreur lors du téléchargement");
      }
    } catch (error) {
      console.error("Erreur téléchargement:", error);
      toast.error("Erreur lors du téléchargement");
    }
  };

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Notes Techniques</h1>
          <p className="text-gray-600 mt-1">
            Rédaction et gestion des analyses complexes
          </p>
        </div>

        <button
          onClick={handleNouvelleNote}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all duration-200"
        >
          <Plus className="w-4 h-4" />
          <span className="font-medium">Nouvelle Note</span>
        </button>
      </div>

      {/* Barre de recherche et filtres */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-center space-x-4 mb-6">
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="text"
                placeholder="Rechercher une note technique..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-gray-400" />
            <select
              value={filtreStatut}
              onChange={(e) => setFiltreStatut(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Tous les statuts</option>
              <option value="BROUILLON">Brouillon</option>
              <option value="SOUMIS">Soumis</option>
              <option value="VALIDE">Validé</option>
            </select>
          </div>
        </div>

        {/* Liste des notes techniques */}
        {loading ? (
          <div className="text-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">Chargement des notes techniques...</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-gray-200">
            {notes.length === 0 ? (
              <div className="text-center py-12">
                <Brain className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 text-lg">
                  Aucune note technique trouvée
                </p>
                <p className="text-gray-400 text-sm mt-1">
                  {searchTerm || filtreStatut
                    ? "Aucun résultat ne correspond à vos critères"
                    : "Commencez par créer votre première note technique"}
                </p>
              </div>
            ) : (
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Note Technique
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Dossier
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Date
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Statut
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {notes.map((note) => (
                    <tr
                      key={note.id}
                      className="hover:bg-gray-50 transition-colors duration-150"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-purple-100 rounded-lg">
                            <Brain className="w-4 h-4 text-purple-600" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">
                              {note.titre}
                            </p>
                            <div className="flex items-center space-x-2 text-sm text-gray-500 mt-1">
                              <User className="w-4 h-4" />
                              <span>
                                {note.auteur.prenom
                                  ? `${note.auteur.prenom} ${note.auteur.nom}`
                                  : note.auteur.nom}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {note.dossier.numero}
                          </p>
                          <p className="text-sm text-gray-500">
                            {note.dossier.objet}
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {new Date(note.dateCreation).toLocaleDateString(
                          "fr-FR"
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getStatutColor(
                            note.statut
                          )}`}
                        >
                          {note.statut === "BROUILLON"
                            ? "Brouillon"
                            : note.statut === "SOUMIS"
                            ? "Soumis"
                            : "Validé"}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleEditNote(note.id)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDownloadNote(note.id)}
                            className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
