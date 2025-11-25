// src/app/dashboard/audit/[id]/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  User,
  Calendar,
  Shield,
  FileText,
  Network,
  Monitor,
  CheckCircle,
  XCircle,
  Building,
  Mail,
} from "lucide-react";
import { toast } from "sonner";

interface JournalAuditDetail {
  id: string;
  dateCreation: string;
  action: string;
  entite: string;
  entiteId?: string;
  adresseIP?: string;
  agentUtilisateur?: string;
  messageErreur?: string;
  reussi: boolean;
  utilisateur: {
    id: string;
    nom: string;
    prenom?: string;
    email: string;
    role: string;
    coordination?: {
      id: string;
      nom: string;
    };
  };
}

export default function AuditDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [journal, setJournal] = useState<JournalAuditDetail | null>(null);
  const [loading, setLoading] = useState(true);

  const chargerDetailAudit = useCallback(
    async (id: string) => {
      try {
        setLoading(true);
        const response = await fetch(`/api/audit/${id}`);
        const result = await response.json();

        if (result.success) {
          setJournal(result.data.journal);
        } else {
          toast.error("Erreur lors du chargement du détail d'audit");
          router.push("/dashboard/audit");
        }
      } catch (error) {
        console.error("Erreur chargement détail:", error);
        toast.error("Erreur de connexion au serveur");
        router.push("/dashboard/audit");
      } finally {
        setLoading(false);
      }
    },
    [router]
  );

  useEffect(() => {
    if (params.id) {
      chargerDetailAudit(params.id as string);
    }
  }, [params.id, chargerDetailAudit]);

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  const getActionColor = (action: string) => {
    if (action.includes("CONNEXION")) return "text-blue-600 bg-blue-50";
    if (action.includes("SUPPRESSION")) return "text-red-600 bg-red-50";
    if (action.includes("MODIFICATION")) return "text-yellow-600 bg-yellow-50";
    if (action.includes("CREATION")) return "text-green-600 bg-green-50";
    return "text-gray-600 bg-gray-50";
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">
            Chargement des détails d'audit...
          </p>
        </div>
      </div>
    );
  }

  if (!journal) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Shield className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900">
            Journal non trouvé
          </h2>
          <p className="text-gray-600 mt-2">
            Le journal d'audit demandé n'existe pas.
          </p>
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
            onClick={() => router.push("/dashboard/audit")}
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Retour à l'audit</span>
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Détail d'Audit</h1>
            <p className="text-gray-600 mt-1">
              Informations détaillées sur l'action d'audit
            </p>
          </div>
        </div>

        <div
          className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-medium ${
            journal.reussi
              ? "text-green-600 bg-green-50"
              : "text-red-600 bg-red-50"
          }`}
        >
          {journal.reussi ? (
            <CheckCircle className="w-4 h-4 mr-2" />
          ) : (
            <XCircle className="w-4 h-4 mr-2" />
          )}
          {journal.reussi ? "Succès" : "Échec"}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Colonne principale */}
        <div className="lg:col-span-2 space-y-6">
          {/* Carte Action */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <FileText className="w-5 h-5 text-gray-400 mr-2" />
              Informations de l'Action
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Action
                </label>
                <span
                  className={`inline-flex px-3 py-1 rounded-full text-sm font-medium ${getActionColor(
                    journal.action
                  )}`}
                >
                  {journal.action.replace(/_/g, " ")}
                </span>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Entité
                </label>
                <p className="text-sm text-gray-900">{journal.entite}</p>
              </div>

              {journal.entiteId && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    ID de l'Entité
                  </label>
                  <p className="text-sm text-gray-900 font-mono">
                    {journal.entiteId}
                  </p>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Date & Heure
                </label>
                <div className="flex items-center space-x-2 text-sm text-gray-900">
                  <Calendar className="w-4 h-4 text-gray-400" />
                  <span>{formatDate(journal.dateCreation)}</span>
                </div>
              </div>
            </div>

            {journal.messageErreur && (
              <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                <label className="block text-sm font-medium text-red-700 mb-1">
                  Message d'Erreur
                </label>
                <p className="text-sm text-red-600">{journal.messageErreur}</p>
              </div>
            )}
          </div>
        </div>

        {/* Colonne latérale */}
        <div className="space-y-6">
          {/* Carte Utilisateur */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <User className="w-5 h-5 text-gray-400 mr-2" />
              Utilisateur
            </h2>
            <div className="space-y-3">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                  <User className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">
                    {journal.utilisateur.prenom
                      ? `${journal.utilisateur.prenom} ${journal.utilisateur.nom}`
                      : journal.utilisateur.nom}
                  </p>
                  <p className="text-sm text-gray-500">
                    {journal.utilisateur.role}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center space-x-2 text-sm">
                  <Mail className="w-4 h-4 text-gray-400" />
                  <span className="text-gray-600">
                    {journal.utilisateur.email}
                  </span>
                </div>

                {journal.utilisateur.coordination && (
                  <div className="flex items-center space-x-2 text-sm">
                    <Building className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-600">
                      {journal.utilisateur.coordination.nom}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Carte Contexte Technique */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <Monitor className="w-5 h-5 text-gray-400 mr-2" />
              Contexte Technique
            </h2>
            <div className="space-y-3">
              {journal.adresseIP && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Adresse IP
                  </label>
                  <div className="flex items-center space-x-2 text-sm">
                    <Network className="w-4 h-4 text-gray-400" />
                    <span className="font-mono text-gray-600">
                      {journal.adresseIP}
                    </span>
                  </div>
                </div>
              )}

              {journal.agentUtilisateur && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Agent Utilisateur
                  </label>
                  <p
                    className="text-sm text-gray-600 truncate"
                    title={journal.agentUtilisateur}
                  >
                    {journal.agentUtilisateur}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Carte Sécurité */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <Shield className="w-5 h-5 text-gray-400 mr-2" />
              Sécurité
            </h2>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Statut</span>
                <span
                  className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                    journal.reussi
                      ? "text-green-600 bg-green-50"
                      : "text-red-600 bg-red-50"
                  }`}
                >
                  {journal.reussi ? "Sécurisé" : "Risque détecté"}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Niveau de Risque</span>
                <span
                  className={`text-xs font-medium ${
                    journal.reussi ? "text-green-600" : "text-red-600"
                  }`}
                >
                  {journal.reussi ? "Faible" : "Élevé"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
