// src/app/dashboard/coordonnations/[id]/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Building,
  Users,
  FileText,
  Edit,
  Mail,
  Phone,
  UserCheck,
  Clock,
  ArrowLeft,
  Settings,
  UserCog,
} from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/hooks/useApi";
import { useRequireAuth } from "@/hooks/useRequireAuth";

// Interface COHÉRENTE avec le schéma Prisma
interface Utilisateur {
  id: string;
  nom: string;
  prenom?: string;
  email: string;
  role: string;
  estActif: boolean;
}

interface CoordinationDetail {
  id: string;
  nom: string;
  description: string;
  responsableId: string; // MODIFICATION: responsableId au lieu de responsable
  responsable?: Utilisateur; // AJOUT: Données du responsable
  email?: string;
  telephone?: string;
  dateCreation: string;
  dateMiseAJour: string;
  couleur?: string;
  ordreAffichage?: number;

  // Relations EXACTES selon schéma Prisma
  utilisateurs?: Utilisateur[];

  dossiers?: {
    id: string;
    numero: string;
    objet: string;
    statut: string;
    priorite: string;
    dateCreation: string;
    assigneA?: {
      nom: string;
      prenom?: string;
    };
  }[];

  configurationsDelai?: {
    id: string;
    typeDossier?: string;
    delaiAttributionMax: number;
    delaiTraitementMax: number;
    delaiValidationMax: number;
    actif: boolean;
  }[];
}

export default function CoordinationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { apiCall } = useApi();
  const { isLoading: authLoading, isAuthenticated } = useRequireAuth();

  const [coordination, setCoordination] = useState<CoordinationDetail | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("membres");

  const getCoordinationMock = useCallback(
    (): CoordinationDetail => ({
      id: params.id as string,
      nom: "Coordination Finances",
      description:
        "Gestion des ressources financières et budgétaires de la province",
      responsableId: "user_responsable", // MODIFICATION
      responsable: {
        // AJOUT: Données du responsable
        id: "user_responsable",
        nom: "MINISTRE",
        prenom: "Finances",
        email: "ministre.finances@maniema.cd",
        role: "MINISTRE_FINANCES",
        estActif: true,
      },
      email: "finances@maniema.cd",
      telephone: "+243 97 000 0002",
      dateCreation: "2024-01-01T00:00:00.000Z",
      dateMiseAJour: "2024-01-15T00:00:00.000Z",
      couleur: "#10B981",
      ordreAffichage: 2,
      utilisateurs: [
        {
          id: "user_1",
          nom: "KABANGE",
          prenom: "Jean",
          email: "jean.kabange@maniema.cd",
          role: "CONSEILLER",
          estActif: true,
        },
        {
          id: "user_2",
          nom: "MUKENDI",
          prenom: "Marie",
          email: "marie.mukendi@maniema.cd",
          role: "CHARGE_ETUDES",
          estActif: true,
        },
      ],
      dossiers: [
        {
          id: "dossier_1",
          numero: "DOS-2024-001",
          objet: "Budget provincial 2024",
          statut: "EN_TRAITEMENT",
          priorite: "URGENT",
          dateCreation: "2024-01-10T00:00:00.000Z",
          assigneA: {
            nom: "KABANGE",
            prenom: "Jean",
          },
        },
      ],
      configurationsDelai: [
        {
          id: "config_1",
          typeDossier: "Budget",
          delaiAttributionMax: 24,
          delaiTraitementMax: 72,
          delaiValidationMax: 48,
          actif: true,
        },
      ],
    }),
    [params.id]
  );

  // Chargement des données COHÉRENT avec schéma Prisma
  useEffect(() => {
    if (authLoading || !isAuthenticated) return;

    const loadCoordinationDetail = async () => {
      try {
        setIsLoading(true);
        const response = await apiCall(`/api/coordinations/${params.id}`);

        if (response.success) {
          setCoordination(response.data as CoordinationDetail);
        } else {
          throw new Error(response.error || "Erreur lors du chargement");
        }
      } catch (error) {
        console.error("Erreur chargement détail coordination:", error);
        toast.error("Erreur lors du chargement des détails");
        // Fallback mock cohérent avec schéma
        setCoordination(getCoordinationMock());
      } finally {
        setIsLoading(false);
      }
    };

    loadCoordinationDetail();
  }, [apiCall, params.id, authLoading, isAuthenticated, getCoordinationMock]);

  // Fonction pour obtenir le nom du responsable
  const getNomResponsable = useCallback(() => {
    if (coordination?.responsable) {
      return `${coordination.responsable.prenom || ""} ${
        coordination.responsable.nom
      }`.trim();
    }
    return "Non assigné";
  }, [coordination]);

  // Calculs COHÉRENTS avec les données du schéma - VERSION SÉCURISÉE
  const stats = {
    totalMembres: coordination?.utilisateurs?.length || 0,
    membresActifs:
      coordination?.utilisateurs?.filter((u) => u.estActif).length || 0,
    totalDossiers: coordination?.dossiers?.length || 0,
    dossiersEnCours:
      coordination?.dossiers?.filter((d) =>
        ["ATTRIBUE", "EN_TRAITEMENT", "EN_VALIDATION"].includes(d.statut)
      ).length || 0,
    configurationsActives:
      coordination?.configurationsDelai?.filter((c) => c.actif).length || 0,
  };

  // Gestion des actions
  const handleModifier = useCallback(() => {
    router.push(`/dashboard/coordonnations/${coordination?.id}/modifier`);
  }, [coordination?.id, router]);

  const handleConfigurer = useCallback(() => {
    toast.info(`Configuration de ${coordination?.nom}`);
  }, [coordination]);

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Vérification de l'authentification...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement des détails...</p>
        </div>
      </div>
    );
  }

  if (!coordination) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Building className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg">Coordination non trouvée</p>
          <button
            onClick={() => router.push("/dashboard/coordonnations")}
            className="mt-4 text-blue-600 hover:text-blue-700 font-medium"
          >
            Retour aux coordinations
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête avec navigation */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => router.push("/dashboard/coordonnations")}
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Retour aux coordinations</span>
          </button>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleConfigurer}
            className="flex items-center space-x-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all"
          >
            <Settings className="w-4 h-4" />
            <span>Configurer</span>
          </button>
          <button
            onClick={handleModifier}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all"
          >
            <Edit className="w-4 h-4" />
            <span>Modifier</span>
          </button>
        </div>
      </div>

      {/* Carte principale de la coordination */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-center space-x-4">
            <div
              className="p-3 rounded-xl"
              style={{
                backgroundColor: coordination.couleur
                  ? `${coordination.couleur}20`
                  : "#EFF6FF",
                color: coordination.couleur || "#3B82F6",
              }}
            >
              <Building className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {coordination.nom}
              </h1>
              <p className="text-gray-600 mt-1">{coordination.description}</p>
            </div>
          </div>

          <div className="text-right">
            <div className="inline-flex items-center px-3 py-1 rounded-full bg-green-100 text-green-800 text-sm font-medium">
              <UserCheck className="w-4 h-4 mr-1" />
              Active
            </div>
            <p className="text-sm text-gray-500 mt-2">
              Créée le{" "}
              {new Date(coordination.dateCreation).toLocaleDateString("fr-FR")}
            </p>
          </div>
        </div>

        {/* Informations de contact COHÉRENTES avec schéma */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="space-y-3">
            <h3 className="text-sm font-medium text-gray-500">Responsable</h3>
            <div className="flex items-center space-x-2">
              <UserCog className="w-5 h-5 text-gray-400" />
              <span className="text-gray-900 font-medium">
                {getNomResponsable()}
              </span>
              {coordination.responsable && (
                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                  {coordination.responsable.role.replace("_", " ")}
                </span>
              )}
            </div>
          </div>

          {coordination.email && (
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-gray-500">Email</h3>
              <div className="flex items-center space-x-2">
                <Mail className="w-5 h-5 text-gray-400" />
                <span className="text-gray-900">{coordination.email}</span>
              </div>
            </div>
          )}

          {coordination.telephone && (
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-gray-500">Téléphone</h3>
              <div className="flex items-center space-x-2">
                <Phone className="w-5 h-5 text-gray-400" />
                <span className="text-gray-900">{coordination.telephone}</span>
              </div>
            </div>
          )}
        </div>

        {/* Le reste du code reste identique... */}
        {/* Statistiques COHÉRENTES avec les relations du schéma */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-gray-50 rounded-xl p-4 text-center">
            <Users className="w-6 h-6 text-gray-600 mx-auto mb-2" />
            <div className="text-lg font-bold text-gray-900">
              {stats.totalMembres}
            </div>
            <div className="text-sm text-gray-600">Membres</div>
          </div>

          <div className="bg-gray-50 rounded-xl p-4 text-center">
            <UserCheck className="w-6 h-6 text-green-600 mx-auto mb-2" />
            <div className="text-lg font-bold text-gray-900">
              {stats.membresActifs}
            </div>
            <div className="text-sm text-gray-600">Actifs</div>
          </div>

          <div className="bg-gray-50 rounded-xl p-4 text-center">
            <FileText className="w-6 h-6 text-blue-600 mx-auto mb-2" />
            <div className="text-lg font-bold text-gray-900">
              {stats.totalDossiers}
            </div>
            <div className="text-sm text-gray-600">Dossiers</div>
          </div>

          <div className="bg-gray-50 rounded-xl p-4 text-center">
            <Clock className="w-6 h-6 text-orange-600 mx-auto mb-2" />
            <div className="text-lg font-bold text-gray-900">
              {stats.configurationsActives}
            </div>
            <div className="text-sm text-gray-600">Config. délais</div>
          </div>
        </div>

        {/* Navigation par onglets */}
        <div className="border-b border-gray-200 mb-6">
          <nav className="flex space-x-8">
            {[
              { id: "membres", label: "Membres", count: stats.totalMembres },
              { id: "dossiers", label: "Dossiers", count: stats.totalDossiers },
              {
                id: "delais",
                label: "Configurations Délais",
                count: stats.configurationsActives,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                {tab.label}
                <span className="ml-2 bg-gray-100 text-gray-900 py-0.5 px-2 rounded-full text-xs">
                  {tab.count}
                </span>
              </button>
            ))}
          </nav>
        </div>

        {/* Contenu des onglets COHÉRENT avec les relations du schéma */}
        {activeTab === "membres" && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Membres de la coordination
            </h3>
            {coordination.utilisateurs &&
            coordination.utilisateurs.length > 0 ? (
              <div className="grid gap-3">
                {coordination.utilisateurs.map((utilisateur) => (
                  <div
                    key={utilisateur.id}
                    className="flex items-center justify-between p-4 border border-gray-200 rounded-xl"
                  >
                    <div className="flex items-center space-x-3">
                      <div
                        className={`w-3 h-3 rounded-full ${
                          utilisateur.estActif ? "bg-green-500" : "bg-gray-300"
                        }`}
                      />
                      <div>
                        <p className="font-medium text-gray-900">
                          {utilisateur.prenom} {utilisateur.nom}
                        </p>
                        <p className="text-sm text-gray-600">
                          {utilisateur.email}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {utilisateur.role.replace("_", " ")}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p>Aucun membre dans cette coordination</p>
              </div>
            )}
          </div>
        )}

        {activeTab === "dossiers" && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Dossiers associés
            </h3>
            {coordination.dossiers && coordination.dossiers.length > 0 ? (
              <div className="grid gap-3">
                {coordination.dossiers.map((dossier) => (
                  <div
                    key={dossier.id}
                    className="p-4 border border-gray-200 rounded-xl"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <FileText className="w-4 h-4 text-gray-400" />
                        <span className="font-mono text-sm text-gray-600">
                          {dossier.numero}
                        </span>
                      </div>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          dossier.priorite === "URGENT"
                            ? "bg-red-100 text-red-800"
                            : dossier.priorite === "ELEVEE"
                            ? "bg-orange-100 text-orange-800"
                            : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {dossier.priorite}
                      </span>
                    </div>
                    <p className="font-medium text-gray-900 mb-2">
                      {dossier.objet}
                    </p>
                    <div className="flex items-center justify-between text-sm text-gray-600">
                      <span>
                        Assigné à:{" "}
                        {dossier.assigneA
                          ? `${dossier.assigneA.prenom} ${dossier.assigneA.nom}`
                          : "Non assigné"}
                      </span>
                      <span>
                        {new Date(dossier.dateCreation).toLocaleDateString(
                          "fr-FR"
                        )}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p>Aucun dossier associé à cette coordination</p>
              </div>
            )}
          </div>
        )}

        {activeTab === "delais" && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Configurations des délais
            </h3>
            {coordination.configurationsDelai &&
            coordination.configurationsDelai.length > 0 ? (
              <div className="grid gap-4">
                {coordination.configurationsDelai.map((config) => (
                  <div
                    key={config.id}
                    className={`p-4 border rounded-xl ${
                      config.actif
                        ? "border-green-200 bg-green-50"
                        : "border-gray-200 bg-gray-50"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        <Clock className="w-4 h-4 text-gray-400" />
                        <span className="font-medium text-gray-900">
                          {config.typeDossier || "Tous les dossiers"}
                        </span>
                      </div>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          config.actif
                            ? "bg-green-100 text-green-800"
                            : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {config.actif ? "Actif" : "Inactif"}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <p className="text-gray-600">Attribution max</p>
                        <p className="font-semibold text-gray-900">
                          {config.delaiAttributionMax}h
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-600">Traitement max</p>
                        <p className="font-semibold text-gray-900">
                          {config.delaiTraitementMax}h
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-600">Validation max</p>
                        <p className="font-semibold text-gray-900">
                          {config.delaiValidationMax}h
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Clock className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p>Aucune configuration de délai définie</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
