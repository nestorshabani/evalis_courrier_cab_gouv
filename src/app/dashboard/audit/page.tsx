// src/app/dashboard/audit/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Shield,
  Search,
  Download,
  Calendar,
  User,
  FileText,
  AlertTriangle,
  CheckCircle,
  Clock,
  Eye,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

interface JournalAudit {
  id: string;
  dateCreation: string;
  utilisateur: {
    nom: string;
    prenom?: string;
  };
  action: string;
  entite: string;
  entiteId?: string;
  adresseIP?: string;
  agentUtilisateur?: string;
  messageErreur?: string;
  reussi: boolean;
}

interface AuditStats {
  total: number;
  succes: number;
  echecs: number;
  alertes: number;
}

interface AlerteSecurite {
  id: string;
  type: string;
  titre: string;
  description: string;
  date: string;
  utilisateur: string;
  entite: string;
}

export default function AuditPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filtres, setFiltres] = useState({
    statut: "",
    entite: "",
    dateDebut: "",
    dateFin: "",
  });
  const [journauxAudit, setJournauxAudit] = useState<JournalAudit[]>([]);
  const [alertesSecurite, setAlertesSecurite] = useState<AlerteSecurite[]>([]);
  const [statsAudit, setStatsAudit] = useState<AuditStats>({
    total: 0,
    succes: 0,
    echecs: 0,
    alertes: 0,
  });
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 50,
    total: 0,
    pages: 1,
  });

  const chargerDonneesAudit = useCallback(async () => {
    try {
      setLoading(true);

      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
        ...(searchTerm && { search: searchTerm }),
        ...(filtres.statut && { statut: filtres.statut }),
        ...(filtres.entite && { entite: filtres.entite }),
        ...(filtres.dateDebut && { dateDebut: filtres.dateDebut }),
        ...(filtres.dateFin && { dateFin: filtres.dateFin }),
      });

      const response = await fetch(`/api/audit?${params}`);
      const result = await response.json();

      if (result.success) {
        setJournauxAudit(result.data.journaux);
        setStatsAudit(result.data.stats);
        setPagination((prev) => ({
          ...prev,
          total: result.data.pagination.total,
          pages: result.data.pagination.pages,
        }));
      } else {
        toast.error("Erreur lors du chargement des journaux d'audit");
      }
    } catch (error) {
      console.error("Erreur chargement audit:", error);
      toast.error("Erreur de connexion au serveur");
    } finally {
      setLoading(false);
    }
  }, [filtres, pagination.page, pagination.limit, searchTerm]);

  // Chargement des données
  useEffect(() => {
    chargerDonneesAudit();
    chargerAlertesSecurite();
  }, [chargerDonneesAudit]);

  const chargerAlertesSecurite = async () => {
    try {
      const response = await fetch("/api/audit/alertes");
      const result = await response.json();

      if (result.success) {
        setAlertesSecurite(result.data.alertes);
      }
    } catch (error) {
      console.error("Erreur chargement alertes:", error);
    }
  };

  const handleExportAudit = async () => {
    try {
      setExporting(true);

      const response = await fetch("/api/audit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          dateDebut: filtres.dateDebut || undefined,
          dateFin: filtres.dateFin || undefined,
          format: "csv",
        }),
      });

      const result = await response.json();

      if (result.success) {
        toast.success("Journal d'audit exporté avec succès");
      } else {
        toast.error("Erreur lors de l'export");
      }
    } catch (error) {
      console.error("Erreur export:", error);
      toast.error("Erreur lors de l'export");
    } finally {
      setExporting(false);
    }
  };

  const getStatutColor = (reussi: boolean) => {
    return reussi ? "text-green-600 bg-green-50" : "text-red-600 bg-red-50";
  };

  const getStatutIcon = (reussi: boolean) => {
    return reussi ? (
      <CheckCircle className="w-4 h-4" />
    ) : (
      <AlertTriangle className="w-4 h-4" />
    );
  };

  const getActionColor = (action: string) => {
    if (action.includes("CONNEXION")) return "text-blue-600 bg-blue-50";
    if (action.includes("SUPPRESSION")) return "text-red-600 bg-red-50";
    if (action.includes("MODIFICATION")) return "text-yellow-600 bg-yellow-50";
    if (action.includes("CREATION")) return "text-green-600 bg-green-50";
    return "text-gray-600 bg-gray-50";
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getNomUtilisateur = (utilisateur: { nom: string; prenom?: string }) => {
    return (
      `${utilisateur.prenom || ""} ${utilisateur.nom}`.trim() ||
      "Utilisateur inconnu"
    );
  };

  const getDetailsAudit = (journal: JournalAudit): string => {
    if (journal.messageErreur) {
      return journal.messageErreur;
    }

    const baseDetails = `${journal.action} sur ${journal.entite}`;
    return journal.entiteId
      ? `${baseDetails} (ID: ${journal.entiteId})`
      : baseDetails;
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= pagination.pages) {
      setPagination((prev) => ({ ...prev, page: newPage }));
    }
  };

  const entites = [...new Set(journauxAudit.map((j) => j.entite))];

  return (
    <div className="space-y-6">
      {/* En-tête de page */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Audit & Sécurité</h1>
          <p className="text-gray-600 mt-1">
            Journal des activités et monitoring de la sécurité du système
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleExportAudit}
            disabled={exporting}
            className="flex items-center space-x-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all duration-200 disabled:opacity-50"
          >
            {exporting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span className="font-medium">
              {exporting ? "Export..." : "Exporter"}
            </span>
          </button>
        </div>
      </div>

      {/* Statistiques de sécurité */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Actions</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {statsAudit.total}
              </p>
            </div>
            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
              <Shield className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Succès</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {statsAudit.succes}
              </p>
            </div>
            <div className="p-3 bg-green-50 text-green-600 rounded-xl">
              <CheckCircle className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Échecs</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {statsAudit.echecs}
              </p>
            </div>
            <div className="p-3 bg-red-50 text-red-600 rounded-xl">
              <AlertTriangle className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Alertes</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {statsAudit.alertes}
              </p>
            </div>
            <div className="p-3 bg-yellow-50 text-yellow-600 rounded-xl">
              <Clock className="w-6 h-6" />
            </div>
          </div>
        </div>
      </div>

      {/* Barre de contrôle */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          {/* Recherche */}
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="text"
                placeholder="Rechercher dans les journaux d'audit..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="flex items-center space-x-2 text-sm text-gray-500">
            <Calendar className="w-4 h-4" />
            <span>
              Dernière mise à jour: {new Date().toLocaleTimeString("fr-FR")}
            </span>
          </div>
        </div>

        {/* Filtres avancés */}
        <div className="flex items-center space-x-4 p-4 bg-gray-50 rounded-xl mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Statut
            </label>
            <select
              value={filtres.statut}
              onChange={(e) =>
                setFiltres({ ...filtres, statut: e.target.value })
              }
              className="w-32 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Tous</option>
              <option value="SUCCES">Succès</option>
              <option value="ECHEC">Échec</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Entité
            </label>
            <select
              value={filtres.entite}
              onChange={(e) =>
                setFiltres({ ...filtres, entite: e.target.value })
              }
              className="w-40 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Toutes</option>
              {entites.map((entite) => (
                <option key={entite} value={entite}>
                  {entite}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Date début
            </label>
            <input
              type="date"
              value={filtres.dateDebut}
              onChange={(e) =>
                setFiltres({ ...filtres, dateDebut: e.target.value })
              }
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Date fin
            </label>
            <input
              type="date"
              value={filtres.dateFin}
              onChange={(e) =>
                setFiltres({ ...filtres, dateFin: e.target.value })
              }
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={() =>
                setFiltres({
                  statut: "",
                  entite: "",
                  dateDebut: "",
                  dateFin: "",
                })
              }
              className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 transition-colors"
            >
              Réinitialiser
            </button>
          </div>
        </div>

        {/* Tableau des journaux d'audit */}
        <div className="overflow-hidden rounded-xl border border-gray-200">
          {loading ? (
            <div className="text-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">
                Chargement des journaux d'audit...
              </p>
            </div>
          ) : (
            <>
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Date & Heure
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Utilisateur
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Action
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Entité
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Adresse IP
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Détails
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
                  {journauxAudit.map((journal) => (
                    <tr
                      key={journal.id}
                      className="hover:bg-gray-50 transition-colors duration-150"
                    >
                      {/* Date & Heure */}
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">
                          {formatDate(journal.dateCreation)}
                        </div>
                      </td>

                      {/* Utilisateur */}
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-2">
                          <User className="w-4 h-4 text-gray-400" />
                          <span className="text-sm font-medium text-gray-900">
                            {getNomUtilisateur(journal.utilisateur)}
                          </span>
                        </div>
                      </td>

                      {/* Action */}
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getActionColor(
                            journal.action
                          )}`}
                        >
                          {journal.action.replace(/_/g, " ")}
                        </span>
                      </td>

                      {/* Entité */}
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-2">
                          <FileText className="w-4 h-4 text-gray-400" />
                          <div>
                            <span className="text-sm text-gray-900">
                              {journal.entite}
                            </span>
                            {journal.entiteId && (
                              <div className="text-xs text-gray-500">
                                ID: {journal.entiteId}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Adresse IP */}
                      <td className="px-6 py-4 text-sm text-gray-600 font-mono">
                        {journal.adresseIP || "N/A"}
                      </td>

                      {/* Détails */}
                      <td className="px-6 py-4">
                        <div className="max-w-xs">
                          <p
                            className="text-sm text-gray-900 truncate"
                            title={getDetailsAudit(journal)}
                          >
                            {getDetailsAudit(journal)}
                          </p>
                        </div>
                      </td>

                      {/* Statut */}
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getStatutColor(
                            journal.reussi
                          )}`}
                        >
                          {getStatutIcon(journal.reussi)}
                          <span className="ml-1">
                            {journal.reussi ? "Succès" : "Échec"}
                          </span>
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4">
                        <button className="flex items-center space-x-2 px-3 py-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                          <Eye className="w-4 h-4" />
                          <span className="text-sm font-medium">Détails</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* État vide */}
              {journauxAudit.length === 0 && (
                <div className="text-center py-12">
                  <Shield className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500 text-lg">
                    Aucun journal d'audit trouvé
                  </p>
                  <p className="text-gray-400 text-sm mt-1">
                    Aucun résultat ne correspond à vos critères de recherche
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between mt-6">
          <p className="text-sm text-gray-600">
            {pagination.total} journal(s) d'audit trouvé(s)
          </p>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => handlePageChange(pagination.page - 1)}
              disabled={pagination.page <= 1}
              className="px-3 py-2 text-sm text-gray-600 hover:text-gray-900 disabled:opacity-50"
            >
              Précédent
            </button>
            <span className="px-3 py-2 text-sm text-gray-600">
              Page {pagination.page} sur {pagination.pages}
            </span>
            <button
              onClick={() => handlePageChange(pagination.page + 1)}
              disabled={pagination.page >= pagination.pages}
              className="px-3 py-2 text-sm text-gray-600 hover:text-gray-900 disabled:opacity-50"
            >
              Suivant
            </button>
          </div>
        </div>
      </div>

      {/* Alertes de sécurité */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Alertes de Sécurité Récentes
        </h2>
        <div className="space-y-3">
          {alertesSecurite.length === 0 ? (
            <div className="text-center py-4">
              <p className="text-gray-500">Aucune alerte de sécurité récente</p>
            </div>
          ) : (
            alertesSecurite.map((alerte) => (
              <div
                key={alerte.id}
                className={`flex items-start space-x-3 p-4 rounded-xl border ${
                  alerte.type === "CRITIQUE"
                    ? "bg-red-50 border-red-200"
                    : "bg-yellow-50 border-yellow-200"
                }`}
              >
                {alerte.type === "CRITIQUE" ? (
                  <AlertTriangle className="w-5 h-5 text-red-600 mt-0.5" />
                ) : (
                  <Clock className="w-5 h-5 text-yellow-600 mt-0.5" />
                )}
                <div>
                  <p
                    className={`text-sm font-medium ${
                      alerte.type === "CRITIQUE"
                        ? "text-red-900"
                        : "text-yellow-900"
                    }`}
                  >
                    {alerte.titre}
                  </p>
                  <p
                    className={`text-sm ${
                      alerte.type === "CRITIQUE"
                        ? "text-red-700"
                        : "text-yellow-700"
                    }`}
                  >
                    {alerte.description}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {formatDate(alerte.date)} • {alerte.utilisateur}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
