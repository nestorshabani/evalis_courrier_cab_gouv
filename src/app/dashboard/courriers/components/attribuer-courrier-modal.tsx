"use client";

import { useState, useEffect } from "react";
import { X, User, Search, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface Utilisateur {
  id: string;
  nom: string;
  prenom?: string;
  email: string;
  role: string;
  coordination?: {
    nom: string;
  };
}

interface AttribuerCourrierModalProps {
  isOpen: boolean;
  onClose: () => void;
  courrierId: string;
  courrierObjet: string;
  onAttributionSuccess?: () => void;
}

export default function AttribuerCourrierModal({
  isOpen,
  onClose,
  courrierId,
  courrierObjet,
  onAttributionSuccess,
}: AttribuerCourrierModalProps) {
  const [utilisateurs, setUtilisateurs] = useState<Utilisateur[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [delaiTraitement, setDelaiTraitement] = useState<number>(7);
  const [commentaires, setCommentaires] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchUtilisateurs();
    }
  }, [isOpen]);

  const fetchUtilisateurs = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/admin/utilisateurs?actifs=true");
      if (response.ok) {
        const data = await response.json();
        setUtilisateurs(data.utilisateurs || []);
      }
    } catch (error) {
      console.error("Erreur chargement utilisateurs:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredUtilisateurs = utilisateurs.filter(
    (user) =>
      user.nom.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.prenom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleAttribution = async () => {
    if (!selectedUserId) return;

    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/courriers/${courrierId}/attribuer`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          utilisateurId: selectedUserId,
          delaiTraitementMax: delaiTraitement,
          commentaires: commentaires || undefined,
        }),
      });

      if (!response.ok) {
        throw new Error("Erreur lors de l'attribution");
      }

      onAttributionSuccess?.();
      onClose();
      resetForm();
    } catch (error) {
      console.error("Erreur attribution:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setSelectedUserId("");
    setSearchTerm("");
    setDelaiTraitement(7);
    setCommentaires("");
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-hidden">
        {/* En-tête */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Attribuer le courrier
            </h2>
            <p className="text-sm text-gray-500 mt-1 line-clamp-2">
              {courrierObjet}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contenu */}
        <div className="p-6 space-y-4 overflow-y-auto max-h-[60vh]">
          {/* Recherche utilisateur */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Attribuer à *
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="text"
                placeholder="Rechercher un utilisateur..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Liste utilisateurs */}
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {loading ? (
              <div className="text-center py-4">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
              </div>
            ) : filteredUtilisateurs.length === 0 ? (
              <div className="text-center py-4 text-gray-500">
                Aucun utilisateur trouvé
              </div>
            ) : (
              filteredUtilisateurs.map((user) => (
                <button
                  key={user.id}
                  onClick={() => setSelectedUserId(user.id)}
                  className={cn(
                    "w-full p-3 text-left rounded-xl border transition-colors",
                    selectedUserId === user.id
                      ? "border-blue-500 bg-blue-50"
                      : "border-gray-200 hover:border-gray-300"
                  )}
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <User className="w-4 h-4 text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 text-sm truncate">
                        {user.prenom} {user.nom}
                      </p>
                      <p className="text-gray-500 text-xs truncate">
                        {user.email}
                      </p>
                      <div className="flex items-center space-x-2 mt-1">
                        <span className="inline-flex items-center px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full">
                          {user.role}
                        </span>
                        {user.coordination && (
                          <span className="inline-flex items-center px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full">
                            {user.coordination.nom}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Délai de traitement */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Délai de traitement (jours)
            </label>
            <div className="relative">
              <Clock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="number"
                min="1"
                max="30"
                value={delaiTraitement}
                onChange={(e) => setDelaiTraitement(Number(e.target.value))}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Commentaires */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Instructions (optionnel)
            </label>
            <textarea
              value={commentaires}
              onChange={(e) => setCommentaires(e.target.value)}
              placeholder="Instructions particulières pour le traitement..."
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200 bg-gray-50">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors"
          >
            Annuler
          </button>
          <button
            onClick={handleAttribution}
            disabled={!selectedUserId || isSubmitting}
            className="px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            {isSubmitting ? "Attribution..." : "Attribuer"}
          </button>
        </div>
      </div>
    </div>
  );
}
