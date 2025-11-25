// src/app/dashboard/directeur-cabinet/dossiers/attribution/page.tsx
"use client";

import { useState, useEffect } from "react";
import { Search, Users, CheckCircle, X, FileText } from "lucide-react";

interface DossierAAttribuer {
  id: string;
  numero: string;
  objet: string;
  description?: string;
  typeExpediteur: string;
  nomExpediteur: string;
  dateDepot: string;
  priorite: "URGENT" | "ELEVEE" | "NORMAL" | "BASSE";
  coordinationProposee?: {
    id: string;
    nom: string;
    couleur?: string;
  };
  courrierOrigine?: {
    documents: Array<{
      id: string;
      nomFichier: string;
      typeDocument: string;
    }>;
  };
}

interface Coordination {
  id: string;
  nom: string;
  description?: string;
  couleur?: string;
  utilisateurs: Array<{
    id: string;
    nom: string;
    prenom: string;
    role: "CONSEILLER" | "CHARGE_ETUDES";
    chargeTravail: number;
  }>;
}

interface AttributionData {
  coordinationId: string;
  assigneAId: string;
  delaiTraitementMax: number;
  commentaire?: string;
}

export default function AttributionDossiersPage() {
  const [dossiers, setDossiers] = useState<DossierAAttribuer[]>([]);
  const [coordinations, setCoordinations] = useState<Coordination[]>([]);
  const [loading, setLoading] = useState(true);
  const [attributing, setAttributing] = useState<string | null>(null);
  const [recherche, setRecherche] = useState("");
  const [filtrePriorite, setFiltrePriorite] = useState<string>("TOUS");

  // États pour la modale d'attribution
  const [dossierSelectionne, setDossierSelectionne] =
    useState<DossierAAttribuer | null>(null);
  const [attributionEnCours, setAttributionEnCours] = useState<AttributionData>(
    {
      coordinationId: "",
      assigneAId: "",
      delaiTraitementMax: 7, // Valeur par défaut 7 jours
    }
  );

  useEffect(() => {
    chargerDonnees();
  }, []);

  const chargerDonnees = async () => {
    try {
      const token = localStorage.getItem("auth-token");
      const [dossiersResponse, coordinationsResponse] = await Promise.all([
        fetch("/api/dossiers/en-attente", {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch("/api/coordinations", {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (dossiersResponse.ok) {
        const data = await dossiersResponse.json();
        setDossiers(data.dossiers);
      }

      if (coordinationsResponse.ok) {
        const data = await coordinationsResponse.json();
        setCoordinations(data.coordinations);
      }
    } catch (error) {
      console.error("Erreur chargement données:", error);
    } finally {
      setLoading(false);
    }
  };

  const filtrerDossiers = dossiers.filter((dossier) => {
    const correspondRecherche =
      dossier.objet.toLowerCase().includes(recherche.toLowerCase()) ||
      dossier.nomExpediteur.toLowerCase().includes(recherche.toLowerCase()) ||
      dossier.numero.toLowerCase().includes(recherche.toLowerCase());

    const correspondPriorite =
      filtrePriorite === "TOUS" || dossier.priorite === filtrePriorite;

    return correspondRecherche && correspondPriorite;
  });

  const attribuerDossier = async (dossierId: string) => {
    if (!attributionEnCours.coordinationId || !attributionEnCours.assigneAId) {
      alert("Veuillez sélectionner une coordination et un assigné");
      return;
    }

    setAttributing(dossierId);
    try {
      const token = localStorage.getItem("auth-token");
      const response = await fetch(`/api/dossiers/${dossierId}/attribuer`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(attributionEnCours),
      });

      if (response.ok) {
        // Recharger les données
        await chargerDonnees();
        setDossierSelectionne(null);
        setAttributionEnCours({
          coordinationId: "",
          assigneAId: "",
          delaiTraitementMax: 7,
        });
      } else {
        throw new Error("Erreur lors de l'attribution");
      }
    } catch (error) {
      console.error("Erreur attribution:", error);
      alert("Erreur lors de l'attribution du dossier");
    } finally {
      setAttributing(null);
    }
  };

  const getCouleurPriorite = (priorite: string) => {
    switch (priorite) {
      case "URGENT":
        return {
          bg: "bg-red-100",
          text: "text-red-800",
          border: "border-red-200",
        };
      case "ELEVEE":
        return {
          bg: "bg-orange-100",
          text: "text-orange-800",
          border: "border-orange-200",
        };
      case "NORMAL":
        return {
          bg: "bg-blue-100",
          text: "text-blue-800",
          border: "border-blue-200",
        };
      case "BASSE":
        return {
          bg: "bg-gray-100",
          text: "text-gray-800",
          border: "border-gray-200",
        };
      default:
        return {
          bg: "bg-gray-100",
          text: "text-gray-800",
          border: "border-gray-200",
        };
    }
  };

  const getUtilisateursCoordination = (coordinationId: string) => {
    const coordination = coordinations.find((c) => c.id === coordinationId);
    return coordination?.utilisateurs || [];
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Attribution des Dossiers
            </h1>
            <p className="text-gray-600 mt-1">
              Chargement des dossiers en attente...
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="bg-gray-200 rounded-2xl p-6 animate-pulse">
              <div className="h-6 bg-gray-300 rounded mb-2 w-3/4"></div>
              <div className="h-4 bg-gray-300 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Attribution des Dossiers
          </h1>
          <p className="text-gray-600 mt-1">
            Attribuez les dossiers aux coordinations et membres d&apos;équipe
          </p>
        </div>
        <div className="text-sm text-gray-500">
          {dossiers.length} dossier(s) en attente
        </div>
      </div>

      {/* Filtres et recherche */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Rechercher par objet, expéditeur ou numéro..."
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        <select
          value={filtrePriorite}
          onChange={(e) => setFiltrePriorite(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        >
          <option value="TOUS">Toutes les priorités</option>
          <option value="URGENT">Urgent</option>
          <option value="ELEVEE">Élevée</option>
          <option value="NORMAL">Normale</option>
          <option value="BASSE">Basse</option>
        </select>
      </div>

      {/* Liste des dossiers */}
      <div className="grid grid-cols-1 gap-4">
        {filtrerDossiers.length > 0 ? (
          filtrerDossiers.map((dossier) => {
            const couleurPriorite = getCouleurPriorite(dossier.priorite);
            return (
              <div
                key={dossier.id}
                className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <div
                        className={`px-3 py-1 rounded-full text-sm font-medium ${couleurPriorite.bg} ${couleurPriorite.text}`}
                      >
                        {dossier.priorite}
                      </div>
                      <span className="text-sm font-mono text-gray-500">
                        {dossier.numero}
                      </span>
                    </div>

                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {dossier.objet}
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
                      <div>
                        <span className="font-medium">Expéditeur:</span>{" "}
                        {dossier.nomExpediteur}
                      </div>
                      <div>
                        <span className="font-medium">Type:</span>{" "}
                        {dossier.typeExpediteur}
                      </div>
                      <div>
                        <span className="font-medium">Déposé le:</span>{" "}
                        {new Date(dossier.dateDepot).toLocaleDateString(
                          "fr-FR"
                        )}
                      </div>
                      {dossier.coordinationProposee && (
                        <div>
                          <span className="font-medium">
                            Coordination suggérée:
                          </span>{" "}
                          <span className="text-blue-600">
                            {dossier.coordinationProposee.nom}
                          </span>
                        </div>
                      )}
                    </div>

                    {dossier.description && (
                      <p className="text-sm text-gray-600 mt-3 line-clamp-2">
                        {dossier.description}
                      </p>
                    )}
                  </div>

                  <button
                    onClick={() => setDossierSelectionne(dossier)}
                    className="ml-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
                  >
                    <Users className="w-4 h-4" />
                    <span>Attribuer</span>
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center py-12 bg-white rounded-2xl border border-gray-200">
            <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Aucun dossier en attente
            </h3>
            <p className="text-gray-600">
              Tous les dossiers ont été attribués ou aucun nouveau dossier
              n&apos;est en attente.
            </p>
          </div>
        )}
      </div>

      {/* Modale d'attribution */}
      {dossierSelectionne && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-gray-900">
                  Attribuer le dossier
                </h2>
                <button
                  onClick={() => setDossierSelectionne(null)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-gray-600 mt-1">
                {dossierSelectionne.numero} - {dossierSelectionne.objet}
              </p>
            </div>

            <div className="p-6 space-y-6">
              {/* Sélection coordination */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Coordination *
                </label>
                <select
                  value={attributionEnCours.coordinationId}
                  onChange={(e) => {
                    setAttributionEnCours({
                      ...attributionEnCours,
                      coordinationId: e.target.value,
                      assigneAId: "", // Réinitialiser l'assigné quand la coordination change
                    });
                  }}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  required
                >
                  <option value="">Sélectionnez une coordination</option>
                  {coordinations.map((coordination) => (
                    <option key={coordination.id} value={coordination.id}>
                      {coordination.nom}
                    </option>
                  ))}
                </select>
              </div>

              {/* Sélection assigné */}
              {attributionEnCours.coordinationId && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Assigné à *
                  </label>
                  <select
                    value={attributionEnCours.assigneAId}
                    onChange={(e) =>
                      setAttributionEnCours({
                        ...attributionEnCours,
                        assigneAId: e.target.value,
                      })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  >
                    <option value="">Sélectionnez un membre</option>
                    {getUtilisateursCoordination(
                      attributionEnCours.coordinationId
                    ).map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.prenom} {user.nom} ({user.role}) - Charge:{" "}
                        {user.chargeTravail}%
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Délai de traitement */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Délai de traitement maximum (jours) *
                </label>
                <input
                  type="number"
                  min="1"
                  max="30"
                  value={attributionEnCours.delaiTraitementMax}
                  onChange={(e) =>
                    setAttributionEnCours({
                      ...attributionEnCours,
                      delaiTraitementMax: parseInt(e.target.value) || 7,
                    })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <p className="text-sm text-gray-500 mt-1">
                  Nombre de jours maximum pour traiter ce dossier
                </p>
              </div>

              {/* Commentaire */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Instructions / Commentaire (optionnel)
                </label>
                <textarea
                  rows={3}
                  placeholder="Instructions particulières pour le traitement..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  onChange={(e) =>
                    setAttributionEnCours({
                      ...attributionEnCours,
                      commentaire: e.target.value,
                    })
                  }
                />
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 flex justify-end space-x-3">
              <button
                onClick={() => setDossierSelectionne(null)}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={() => attribuerDossier(dossierSelectionne.id)}
                disabled={
                  !attributionEnCours.coordinationId ||
                  !attributionEnCours.assigneAId ||
                  attributing === dossierSelectionne.id
                }
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
              >
                {attributing === dossierSelectionne.id ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Attribution...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    <span>Confirmer l&apos;attribution</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
