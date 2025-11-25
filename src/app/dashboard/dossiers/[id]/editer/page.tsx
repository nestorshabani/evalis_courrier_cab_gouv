// src/app/dashboard/dossiers/[id]/editer/page.tsx
"use client";

import { use, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  FileText,
  User,
  Building,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useApi } from "@/hooks/useApi";

interface Coordination {
  id: string;
  nom: string;
  couleur?: string;
}

interface Utilisateur {
  id: string;
  nom: string;
  prenom?: string;
  email: string;
  role: string;
  coordinationId?: string;
}

interface DossierData {
  objet: string;
  description?: string;
  typeExpediteur: string;
  nomExpediteur: string;
  contactExpediteur?: string;
  adresseExpediteur?: string;
  priorite: string;
  statut: string;
  coordinationId: string;
  assigneAId?: string;
  motsCles: string[];
}

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function EditerDossierPage({ params }: PageProps) {
  const router = useRouter();
  const { id } = use(params);
  const { user: currentUser } = useAuth();
  const { apiCall } = useApi();

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [coordinations, setCoordinations] = useState<Coordination[]>([]);
  const [utilisateurs, setUtilisateurs] = useState<Utilisateur[]>([]);

  const [formData, setFormData] = useState({
    objet: "",
    description: "",
    typeExpediteur: "CITOYEN",
    nomExpediteur: "",
    contactExpediteur: "",
    adresseExpediteur: "",
    priorite: "NORMAL",
    coordinationId: "",
    assigneAId: "",
    statut: "ENREGISTRE",
    motsCles: [] as string[],
  });

  // Chargement des données initiales
  useEffect(() => {
    const chargerDonnees = async () => {
      try {
        setIsLoading(true);

        const [dossierData, coordinationsData, utilisateursData] =
          await Promise.all([
            apiCall(`/api/dossiers/${id}`),
            apiCall("/api/coordinations"),
            apiCall("/api/admin/utilisateurs?actifs=true"),
          ]);

        if (dossierData.success) {
          const dossier = dossierData.data as DossierData;
          setFormData({
            objet: dossier.objet,
            description: dossier.description || "",
            typeExpediteur: dossier.typeExpediteur,
            nomExpediteur: dossier.nomExpediteur,
            contactExpediteur: dossier.contactExpediteur || "",
            adresseExpediteur: dossier.adresseExpediteur || "",
            priorite: dossier.priorite,
            coordinationId: dossier.coordinationId,
            assigneAId: dossier.assigneAId || "",
            statut: dossier.statut,
            motsCles: dossier.motsCles || [],
          });
        }

        if (coordinationsData.success) {
          setCoordinations(coordinationsData.data as Coordination[]);
        }

        if (utilisateursData.success) {
          setUtilisateurs(utilisateursData.data as Utilisateur[]);
        }
      } catch (error) {
        console.error("Erreur chargement:", error);
        router.push("/dashboard/dossiers");
      } finally {
        setIsLoading(false);
      }
    };

    chargerDonnees();
  }, [id, router, apiCall]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const result = await apiCall(`/api/dossiers/${id}`, {
        method: "PATCH",
        body: JSON.stringify(formData),
      });

      if (!result.success) {
        throw new Error(result.error || "Erreur lors de la modification");
      }

      router.push(`/dashboard/dossiers/${id}`);
      router.refresh();
    } catch (error) {
      console.error("Erreur modification dossier:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (field: string, value: string | string[]) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const peutModifierStatut =
    currentUser?.role === "SUPER_ADMIN" ||
    currentUser?.role === "DIRECTEUR_CABINET";
  const peutAssigner =
    currentUser?.role === "DIRECTEUR_CABINET" ||
    currentUser?.role === "SUPER_ADMIN";

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex items-center space-x-3">
          <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
          <span className="text-gray-600">Chargement du dossier...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => router.push(`/dashboard/dossiers/${id}`)}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Modifier le Dossier
            </h1>
            <p className="text-gray-600 mt-1">
              Mettre à jour les informations du dossier
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => router.push(`/dashboard/dossiers/${id}`)}
            className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors"
          >
            Annuler
          </button>
          <button
            onClick={handleSubmit}
            disabled={
              isSubmitting ||
              !formData.objet ||
              !formData.nomExpediteur ||
              !formData.coordinationId
            }
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span className="font-medium">
              {isSubmitting ? "Sauvegarde..." : "Sauvegarder"}
            </span>
          </button>
        </div>
      </div>

      {/* Formulaire */}
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-3 gap-6"
      >
        <div className="lg:col-span-2 space-y-6">
          {/* Informations du dossier */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
                <FileText className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Informations du dossier
                </h2>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Objet du dossier *
                </label>
                <input
                  type="text"
                  value={formData.objet}
                  onChange={(e) => handleChange("objet", e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description détaillée
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => handleChange("description", e.target.value)}
                  rows={4}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                />
              </div>
            </div>
          </div>

          {/* Informations de l'expéditeur */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center">
                <User className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Informations de l'expéditeur
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Type d'expéditeur *
                </label>
                <select
                  value={formData.typeExpediteur}
                  onChange={(e) =>
                    handleChange("typeExpediteur", e.target.value)
                  }
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="CITOYEN">Citoyen</option>
                  <option value="ENTREPRISE">Entreprise</option>
                  <option value="ONG">ONG</option>
                  <option value="COMMERCANT">Commerçant</option>
                  <option value="ADMINISTRATION">Administration</option>
                  <option value="AUTRE">Autre</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nom de l'expéditeur *
                </label>
                <input
                  type="text"
                  value={formData.nomExpediteur}
                  onChange={(e) =>
                    handleChange("nomExpediteur", e.target.value)
                  }
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Contact (email ou téléphone)
                </label>
                <input
                  type="text"
                  value={formData.contactExpediteur}
                  onChange={(e) =>
                    handleChange("contactExpediteur", e.target.value)
                  }
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Adresse
                </label>
                <input
                  type="text"
                  value={formData.adresseExpediteur}
                  onChange={(e) =>
                    handleChange("adresseExpediteur", e.target.value)
                  }
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Classification et métadonnées */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-10 h-10 bg-orange-50 rounded-xl flex items-center justify-center">
                <Building className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Classification
                </h2>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Coordination concernée *
                </label>
                <select
                  value={formData.coordinationId}
                  onChange={(e) =>
                    handleChange("coordinationId", e.target.value)
                  }
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="">Sélectionner une coordination</option>
                  {coordinations.map((coordination) => (
                    <option key={coordination.id} value={coordination.id}>
                      {coordination.nom}
                    </option>
                  ))}
                </select>
              </div>

              {peutAssigner && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Assigné à
                  </label>
                  <select
                    value={formData.assigneAId}
                    onChange={(e) => handleChange("assigneAId", e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Non assigné</option>
                    {utilisateurs
                      .filter(
                        (u) =>
                          u.role === "CONSEILLER" || u.role === "CHARGE_ETUDES"
                      )
                      .map((utilisateur) => (
                        <option key={utilisateur.id} value={utilisateur.id}>
                          {utilisateur.prenom} {utilisateur.nom} (
                          {utilisateur.role})
                        </option>
                      ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Priorité *
                </label>
                <select
                  value={formData.priorite}
                  onChange={(e) => handleChange("priorite", e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="NORMAL">Normale</option>
                  <option value="ELEVEE">Élevée</option>
                  <option value="URGENT">Urgente</option>
                  <option value="BASSE">Basse</option>
                </select>
              </div>

              {peutModifierStatut && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Statut
                  </label>
                  <select
                    value={formData.statut}
                    onChange={(e) => handleChange("statut", e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="ENREGISTRE">Enregistré</option>
                    <option value="ATTENTE_ATTRIBUTION">
                      Attente attribution
                    </option>
                    <option value="ATTRIBUE">Assigné</option>
                    <option value="EN_TRAITEMENT">En traitement</option>
                    <option value="EN_VALIDATION">En validation</option>
                    <option value="VALIDE">Validé</option>
                    <option value="CLOTURE">Clôturé</option>
                    <option value="REJETE">Rejeté</option>
                  </select>
                </div>
              )}
            </div>
          </div>

          <div className="bg-blue-50 rounded-2xl border border-blue-200 p-4">
            <div className="flex items-start space-x-3">
              <AlertTriangle className="w-5 h-5 text-blue-600 mt-0.5" />
              <div>
                <h3 className="font-medium text-blue-900 mb-1">
                  Modification en cours
                </h3>
                <p className="text-sm text-blue-700">
                  Toutes les modifications seront enregistrées dans l'historique
                  du dossier et soumises aux règles de validation.
                </p>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
