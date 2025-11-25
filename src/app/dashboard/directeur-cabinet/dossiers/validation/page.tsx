// src/app/dashboard/directeur-cabinet/dossiers/validation/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Filter,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  FileText,
  Eye,
  Users,
  Building,
  Calendar,
} from "lucide-react";

interface DossierValidation {
  id: string;
  numero: string;
  objet: string;
  description?: string;
  typeExpediteur: string;
  nomExpediteur: string;
  dateSoumission: string;
  dateAttribution?: string;
  datePriseEnCharge?: string;
  delaiTraitementMax?: number;
  priorite: "URGENT" | "ELEVEE" | "NORMAL" | "BASSE";
  coordination: {
    id: string;
    nom: string;
    couleur?: string;
  };
  assigneA: {
    id: string;
    nom: string;
    prenom: string;
    role: "CONSEILLER" | "CHARGE_ETUDES";
  };
  traitePar: {
    id: string;
    nom: string;
    prenom: string;
  };
  documents: Array<{
    id: string;
    type: string;
    titre: string;
    dateCreation: string;
    auteur: {
      nom: string;
      prenom: string;
    };
  }>;
  recommandation:
    | "APPROBATION"
    | "REJET"
    | "MODIFICATION"
    | "COMPLEMENTS_REQUIS"
    | "INFORMATION_PURE";
  commentairesTraitement?: string;
  estEnRetard: boolean;
}

interface ValidationData {
  decision: "VALIDÉ" | "REJETÉ" | "MODIFICATIONS_DEMANDÉES";
  commentaire: string;
  modificationsDemandees?: string;
}

export default function ValidationDossiersPage() {
  const router = useRouter();
  const [dossiers, setDossiers] = useState<DossierValidation[]>([]);
  const [loading, setLoading] = useState(true);
  const [validating, setValidating] = useState<string | null>(null);
  const [recherche, setRecherche] = useState("");
  const [filtreStatut] = useState<string>("TOUS");
  const [filtrePriorite, setFiltrePriorite] = useState<string>("TOUS");

  // États pour la modale de validation
  const [dossierSelectionne, setDossierSelectionne] =
    useState<DossierValidation | null>(null);
  const [validationEnCours, setValidationEnCours] = useState<ValidationData>({
    decision: "VALIDÉ",
    commentaire: "",
    modificationsDemandees: "",
  });
  const [, setDocumentsSelectionnes] = useState<string[]>([]);

  useEffect(() => {
    chargerDossiersValidation();
  }, []);

  const chargerDossiersValidation = async () => {
    try {
      const token = localStorage.getItem("auth-token");
      const response = await fetch("/api/dossiers/en-validation", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        const dossiersAvecDocuments = (data.dossiers || []).map(
          (dossier: DossierValidation) => ({
            ...dossier,
            documents: dossier.documents || [],
            assigneA: dossier.assigneA || {
              id: "",
              nom: "",
              prenom: "",
              role: "CHARGE_ETUDES",
            },
            coordination: dossier.coordination || {
              id: "",
              nom: "",
              couleur: "",
            },
            traitePar: dossier.traitePar || { id: "", nom: "", prenom: "" },
          })
        );

        setDossiers(dossiersAvecDocuments);
      } else {
        throw new Error("Erreur lors du chargement des dossiers");
      }
    } catch (error) {
      console.error("Erreur chargement dossiers:", error);
      setDossiers([]);
    } finally {
      setLoading(false);
    }
  };

  const filtrerDossiers = (dossiers || []).filter((dossier) => {
    // CORRECTION : Vérifier que assigneA existe
    const nomAssigné = dossier.assigneA
      ? `${dossier.assigneA.prenom || ""} ${
          dossier.assigneA.nom || ""
        }`.toLowerCase()
      : "";

    const correspondRecherche =
      dossier.objet.toLowerCase().includes(recherche.toLowerCase()) ||
      dossier.numero.toLowerCase().includes(recherche.toLowerCase()) ||
      dossier.nomExpediteur.toLowerCase().includes(recherche.toLowerCase()) ||
      nomAssigné.includes(recherche.toLowerCase());

    const correspondStatut = filtreStatut === "TOUS" || true;
    const correspondPriorite =
      filtrePriorite === "TOUS" || dossier.priorite === filtrePriorite;

    return correspondRecherche && correspondStatut && correspondPriorite;
  });

  const validerDossier = async (dossierId: string) => {
    if (
      !validationEnCours.commentaire &&
      validationEnCours.decision !== "VALIDÉ"
    ) {
      alert("Veuillez saisir un commentaire pour justifier votre décision");
      return;
    }

    setValidating(dossierId);
    try {
      const token = localStorage.getItem("auth-token");
      const response = await fetch(`/api/dossiers/${dossierId}/valider`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(validationEnCours),
      });

      if (response.ok) {
        // Recharger les données
        await chargerDossiersValidation();
        setDossierSelectionne(null);
        setValidationEnCours({
          decision: "VALIDÉ",
          commentaire: "",
          modificationsDemandees: "",
        });
        setDocumentsSelectionnes([]);
      } else {
        throw new Error("Erreur lors de la validation");
      }
    } catch (error) {
      console.error("Erreur validation:", error);
      alert("Erreur lors de la validation du dossier");
    } finally {
      setValidating(null);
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

  const getCouleurRecommandation = (recommandation: string) => {
    switch (recommandation) {
      case "APPROBATION":
        return {
          bg: "bg-green-100",
          text: "text-green-800",
          border: "border-green-200",
        };
      case "REJET":
        return {
          bg: "bg-red-100",
          text: "text-red-800",
          border: "border-red-200",
        };
      case "MODIFICATION":
        return {
          bg: "bg-yellow-100",
          text: "text-yellow-800",
          border: "border-yellow-200",
        };
      case "COMPLEMENTS_REQUIS":
        return {
          bg: "bg-blue-100",
          text: "text-blue-800",
          border: "border-blue-200",
        };
      case "INFORMATION_PURE":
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

  const getIconRecommandation = (recommandation: string) => {
    switch (recommandation) {
      case "APPROBATION":
        return CheckCircle;
      case "REJET":
        return XCircle;
      case "MODIFICATION":
        return AlertTriangle;
      case "COMPLEMENTS_REQUIS":
        return Clock;
      case "INFORMATION_PURE":
        return FileText;
      default:
        return FileText;
    }
  };

  const calculerDelaiRestant = (dateSoumission: string, delaiMax?: number) => {
    if (!delaiMax) return { texte: "Non défini", couleur: "text-gray-500" };

    const dateSoumissionObj = new Date(dateSoumission);
    const dateLimite = new Date(dateSoumissionObj);
    dateLimite.setDate(dateLimite.getDate() + delaiMax);
    const aujourdhui = new Date();

    const joursRestants = Math.ceil(
      (dateLimite.getTime() - aujourdhui.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (joursRestants < 0) {
      return {
        texte: `Dépassé de ${Math.abs(joursRestants)}j`,
        couleur: "text-red-600",
      };
    } else if (joursRestants === 0) {
      return { texte: "Échéance aujourd'hui", couleur: "text-orange-600" };
    } else if (joursRestants <= 2) {
      return { texte: `${joursRestants} jour(s)`, couleur: "text-orange-600" };
    } else {
      return { texte: `${joursRestants} jour(s)`, couleur: "text-green-600" };
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Validation des Dossiers
            </h1>
            <p className="text-gray-600 mt-1">
              Chargement des dossiers en attente de validation...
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
            Validation des Dossiers
          </h1>
          <p className="text-gray-600 mt-1">
            Examinez et validez les dossiers soumis par les équipes
          </p>
        </div>
        <div className="text-sm text-gray-500">
          {(dossiers || []).length} dossier(s) en attente de validation
        </div>
      </div>

      {/* Filtres et recherche */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Rechercher par objet, numéro, expéditeur ou assigné..."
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

        <button className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors flex items-center space-x-2">
          <Filter className="w-4 h-4" />
          <span>Filtrer</span>
        </button>
      </div>

      {/* Liste des dossiers */}
      <div className="grid grid-cols-1 gap-4">
        {filtrerDossiers.length > 0 ? (
          filtrerDossiers.map((dossier) => {
            const couleurPriorite = getCouleurPriorite(dossier.priorite);
            const couleurRecommandation = getCouleurRecommandation(
              dossier.recommandation
            );
            const IconRecommandation = getIconRecommandation(
              dossier.recommandation
            );
            const delaiRestant = calculerDelaiRestant(
              dossier.dateSoumission,
              dossier.delaiTraitementMax
            );

            return (
              <div
                key={dossier.id}
                className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    {/* En-tête du dossier */}
                    <div className="flex items-center space-x-3 mb-3">
                      <div
                        className={`px-3 py-1 rounded-full text-sm font-medium ${couleurPriorite.bg} ${couleurPriorite.text}`}
                      >
                        {dossier.priorite}
                      </div>
                      <span className="text-sm font-mono text-gray-500">
                        {dossier.numero}
                      </span>
                      <div
                        className={`px-3 py-1 rounded-full text-sm font-medium ${couleurRecommandation.bg} ${couleurRecommandation.text} flex items-center space-x-1`}
                      >
                        <IconRecommandation className="w-4 h-4" />
                        <span>{dossier.recommandation.replace("_", " ")}</span>
                      </div>
                      {dossier.estEnRetard && (
                        <div className="px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800 flex items-center space-x-1">
                          <AlertTriangle className="w-4 h-4" />
                          <span>RETARD</span>
                        </div>
                      )}
                    </div>

                    {/* Objet et description */}
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {dossier.objet}
                    </h3>

                    {dossier.description && (
                      <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                        {dossier.description}
                      </p>
                    )}

                    {/* Informations détaillées */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm text-gray-600 mb-4">
                      <div className="flex items-center space-x-2">
                        <Users className="w-4 h-4 text-gray-400" />
                        <span>
                          <span className="font-medium">Assigné à:</span>{" "}
                          {dossier.assigneA?.prenom} {dossier.assigneA?.nom}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Building className="w-4 h-4 text-gray-400" />
                        <span>
                          <span className="font-medium">Coordination:</span>{" "}
                          {dossier.coordination?.nom}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        <span>
                          <span className="font-medium">Soumis le:</span>{" "}
                          {new Date(dossier.dateSoumission).toLocaleDateString(
                            "fr-FR"
                          )}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Clock className="w-4 h-4 text-gray-400" />
                        <span className={delaiRestant.couleur}>
                          <span className="font-medium">Délai restant:</span>{" "}
                          {delaiRestant.texte}
                        </span>
                      </div>
                    </div>

                    {/* Documents joints */}
                    {(dossier.documents || []).length > 0 && (
                      <div className="mb-4">
                        <p className="text-sm font-medium text-gray-700 mb-2">
                          Documents produits:
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {(dossier.documents || []).map((doc) => (
                            <div
                              key={doc.id}
                              className="flex items-center space-x-2 px-3 py-2 bg-gray-50 rounded-lg border border-gray-200"
                            >
                              <FileText className="w-4 h-4 text-gray-400" />
                              <span className="text-sm text-gray-700">
                                {doc.titre}
                              </span>
                              <span className="text-xs text-gray-500">
                                (
                                {new Date(doc.dateCreation).toLocaleDateString(
                                  "fr-FR"
                                )}
                                )
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Commentaires du traitement */}
                    {dossier.commentairesTraitement && (
                      <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                        <p className="text-sm font-medium text-blue-900 mb-1">
                          Commentaires de l&apos;équipe:
                        </p>
                        <p className="text-sm text-blue-800">
                          {dossier.commentairesTraitement}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="ml-6 flex flex-col space-y-2">
                    <button
                      onClick={() => setDossierSelectionne(dossier)}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
                    >
                      <Eye className="w-4 h-4" />
                      <span>Examiner</span>
                    </button>

                    <button
                      onClick={() =>
                        router.push(
                          `/dashboard/directeur-cabinet/dossiers/${dossier.id}`
                        )
                      }
                      className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors flex items-center space-x-2"
                    >
                      <FileText className="w-4 h-4" />
                      <span>Détails</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center py-12 bg-white rounded-2xl border border-gray-200">
            <CheckCircle className="w-16 h-16 text-green-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Aucun dossier en attente de validation
            </h3>
            <p className="text-gray-600">
              Tous les dossiers soumis ont été validés ou aucun nouveau dossier
              n&apos;est en attente.
            </p>
          </div>
        )}
      </div>

      {/* Modale de validation */}
      {dossierSelectionne && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-gray-900">
                  Validation du dossier
                </h2>
                <button
                  onClick={() => setDossierSelectionne(null)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>
              <p className="text-gray-600 mt-1">
                {dossierSelectionne.numero} - {dossierSelectionne.objet}
              </p>
            </div>

            <div className="p-6 space-y-6">
              {/* Recommandation de l'équipe */}
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Recommandation de l&apos;équipe
                </h3>
                <div className="flex items-center space-x-3">
                  <div
                    className={`p-2 rounded-lg ${
                      getCouleurRecommandation(
                        dossierSelectionne.recommandation
                      ).bg
                    }`}
                  >
                    {(() => {
                      const Icon = getIconRecommandation(
                        dossierSelectionne.recommandation
                      );
                      return (
                        <Icon
                          className={`w-5 h-5 ${
                            getCouleurRecommandation(
                              dossierSelectionne.recommandation
                            ).text
                          }`}
                        />
                      );
                    })()}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">
                      {dossierSelectionne.recommandation.replace("_", " ")}
                    </p>
                    {dossierSelectionne.commentairesTraitement && (
                      <p className="text-sm text-gray-600 mt-1">
                        {dossierSelectionne.commentairesTraitement}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Décision de validation */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Votre décision *
                </label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    {
                      value: "VALIDÉ",
                      label: "Valider",
                      icon: CheckCircle,
                      color: "green",
                    },
                    {
                      value: "MODIFICATIONS_DEMANDÉES",
                      label: "Modifications",
                      icon: AlertTriangle,
                      color: "yellow",
                    },
                    {
                      value: "REJETÉ",
                      label: "Rejeter",
                      icon: XCircle,
                      color: "red",
                    },
                  ].map((decision) => {
                    const Icon = decision.icon;
                    return (
                      <button
                        key={decision.value}
                        onClick={() =>
                          setValidationEnCours({
                            ...validationEnCours,
                            decision: decision.value as
                              | "VALIDÉ"
                              | "REJETÉ"
                              | "MODIFICATIONS_DEMANDÉES",
                          })
                        }
                        className={`p-4 border-2 rounded-xl text-left transition-all ${
                          validationEnCours.decision === decision.value
                            ? `border-${decision.color}-500 bg-${decision.color}-50`
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <Icon
                            className={`w-5 h-5 text-${decision.color}-600`}
                          />
                          <div>
                            <p className="font-semibold text-gray-900">
                              {decision.label}
                            </p>
                            <p className="text-sm text-gray-600 mt-1">
                              {decision.value === "VALIDÉ" &&
                                "Approuver le dossier tel quel"}
                              {decision.value === "MODIFICATIONS_DEMANDÉES" &&
                                "Demander des modifications"}
                              {decision.value === "REJETÉ" &&
                                "Rejeter le dossier"}
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Commentaire */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Commentaire {validationEnCours.decision !== "VALIDÉ" && "*"}
                </label>
                <textarea
                  rows={4}
                  placeholder={
                    validationEnCours.decision === "VALIDÉ"
                      ? "Commentaire optionnel pour la validation..."
                      : "Veuillez justifier votre décision..."
                  }
                  value={validationEnCours.commentaire}
                  onChange={(e) =>
                    setValidationEnCours({
                      ...validationEnCours,
                      commentaire: e.target.value,
                    })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Modifications demandées (si applicable) */}
              {validationEnCours.decision === "MODIFICATIONS_DEMANDÉES" && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Modifications demandées *
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Décrivez précisément les modifications requises..."
                    value={validationEnCours.modificationsDemandees}
                    onChange={(e) =>
                      setValidationEnCours({
                        ...validationEnCours,
                        modificationsDemandees: e.target.value,
                      })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              )}
            </div>

            <div className="p-6 border-t border-gray-200 flex justify-end space-x-3">
              <button
                onClick={() => setDossierSelectionne(null)}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={() => validerDossier(dossierSelectionne.id)}
                disabled={
                  validating === dossierSelectionne.id ||
                  (validationEnCours.decision !== "VALIDÉ" &&
                    !validationEnCours.commentaire) ||
                  (validationEnCours.decision === "MODIFICATIONS_DEMANDÉES" &&
                    !validationEnCours.modificationsDemandees)
                }
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
              >
                {validating === dossierSelectionne.id ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Validation...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    <span>Confirmer la décision</span>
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
