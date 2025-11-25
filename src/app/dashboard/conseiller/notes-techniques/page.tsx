//src/app/dashboard/conseiller/notes-techniques/page.tsx

"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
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
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  Eye,
  Calendar,
  Building,
  Sparkles,
  Lightbulb,
  Target,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/hooks/useApi";

interface NoteTechnique {
  id: string;
  titre: string;
  type:
    | "NOTE_TECHNIQUE"
    | "NOTE_INFORMATION"
    | "PROPOSITION_ARRETE"
    | "RAPPORT_ANALYSE";
  dossier: {
    id: string;
    numero: string;
    objet: string;
    coordination: {
      nom: string;
      couleur?: string;
    };
  };
  dateCreation: string;
  dateMiseAJour: string;
  statut: "BROUILLON" | "SOUMIS" | "VALIDE" | "REJETE";
  auteur: {
    id: string;
    nom: string;
    prenom?: string;
  };
  estValide: boolean;
  validePar?: string;
  dateValidation?: string;
  version: number;
  resume?: string;
  motsCles: string[];
}

interface NotesResponse {
  success: boolean;
  data: {
    notes: NoteTechnique[];
    stats: {
      total: number;
      brouillons: number;
      soumis: number;
      valides: number;
      rejetes: number;
    };
  };
}

export default function NotesTechniquesPage() {
  const router = useRouter();
  const { apiCall } = useApi();

  const [notes, setNotes] = useState<NoteTechnique[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    brouillons: 0,
    soumis: 0,
    valides: 0,
    rejetes: 0,
  });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filtreStatut, setFiltreStatut] = useState<string>("TOUS");
  const [filtreType, setFiltreType] = useState<string>("TOUS");
  const [vue, setVue] = useState<"GRID" | "LISTE">("GRID");

  const chargerNotes = useCallback(async () => {
    try {
      setLoading(true);

      const params = new URLSearchParams();
      if (searchTerm) params.append("search", searchTerm);
      if (filtreStatut !== "TOUS") params.append("statut", filtreStatut);
      if (filtreType !== "TOUS") params.append("type", filtreType);

      const response = (await apiCall(
        `/api/notes-techniques?${params}`
      )) as NotesResponse;

      if (response.success) {
        setNotes(response.data.notes);
        setStats(response.data.stats);
      } else {
        toast.error("Erreur lors du chargement des notes techniques");
      }
    } catch (error) {
      console.error("Erreur chargement notes:", error);
      toast.error("Erreur de connexion au serveur");
    } finally {
      setLoading(false);
    }
  }, [searchTerm, filtreStatut, filtreType, apiCall]);

  useEffect(() => {
    chargerNotes();
  }, [chargerNotes]);

  // Filtrage côté client pour une meilleure réactivité
  const notesFiltrees = useMemo(() => {
    return notes.filter((note) => {
      const matchesSearch =
        searchTerm === "" ||
        note.titre.toLowerCase().includes(searchTerm.toLowerCase()) ||
        note.dossier.objet.toLowerCase().includes(searchTerm.toLowerCase()) ||
        note.motsCles.some((mot) =>
          mot.toLowerCase().includes(searchTerm.toLowerCase())
        );

      const matchesStatut =
        filtreStatut === "TOUS" || note.statut === filtreStatut;
      const matchesType = filtreType === "TOUS" || note.type === filtreType;

      return matchesSearch && matchesStatut && matchesType;
    });
  }, [notes, searchTerm, filtreStatut, filtreType]);

  const getStatutConfig = (statut: string) => {
    switch (statut) {
      case "BROUILLON":
        return {
          color: "text-yellow-700 bg-yellow-50 border-yellow-200",
          icon: Clock,
          label: "Brouillon",
          badgeColor: "bg-yellow-500",
        };
      case "SOUMIS":
        return {
          color: "text-blue-700 bg-blue-50 border-blue-200",
          icon: FileText,
          label: "En validation",
          badgeColor: "bg-blue-500",
        };
      case "VALIDE":
        return {
          color: "text-green-700 bg-green-50 border-green-200",
          icon: CheckCircle2,
          label: "Validée",
          badgeColor: "bg-green-500",
        };
      case "REJETE":
        return {
          color: "text-red-700 bg-red-50 border-red-200",
          icon: XCircle,
          label: "Rejetée",
          badgeColor: "bg-red-500",
        };
      default:
        return {
          color: "text-gray-700 bg-gray-50 border-gray-200",
          icon: FileText,
          label: "Inconnu",
          badgeColor: "bg-gray-500",
        };
    }
  };

  const getTypeConfig = (type: string) => {
    switch (type) {
      case "NOTE_TECHNIQUE":
        return {
          color: "text-purple-600 bg-purple-50",
          icon: Brain,
          label: "Note Technique",
          gradient: "from-purple-500 to-purple-600",
        };
      case "NOTE_INFORMATION":
        return {
          color: "text-blue-600 bg-blue-50",
          icon: Lightbulb,
          label: "Note d'Information",
          gradient: "from-blue-500 to-blue-600",
        };
      case "PROPOSITION_ARRETE":
        return {
          color: "text-orange-600 bg-orange-50",
          icon: Target,
          label: "Proposition d'Arrêté",
          gradient: "from-orange-500 to-orange-600",
        };
      case "RAPPORT_ANALYSE":
        return {
          color: "text-green-600 bg-green-50",
          icon: TrendingUp,
          label: "Rapport d'Analyse",
          gradient: "from-green-500 to-green-600",
        };
      default:
        return {
          color: "text-gray-600 bg-gray-50",
          icon: FileText,
          label: "Document",
          gradient: "from-gray-500 to-gray-600",
        };
    }
  };

  const handleNouvelleNote = () => {
    router.push("/dashboard/conseiller/notes-techniques/nouvelle");
  };

  const handleVoirNote = (noteId: string) => {
    router.push(`/dashboard/conseiller/notes-techniques/${noteId}`);
  };

  const handleEditNote = (noteId: string) => {
    router.push(`/dashboard/conseiller/notes-techniques/${noteId}/editer`);
  };

  const handleDownloadNote = async (noteId: string) => {
    try {
      const response = await apiCall(`/api/notes-techniques/${noteId}/export`, {
        method: "GET",
      });

      if (response.success) {
        // Simuler le téléchargement
        toast.success("Note technique téléchargée");
      } else {
        toast.error("Erreur lors du téléchargement");
      }
    } catch (error) {
      console.error("Erreur téléchargement:", error);
      toast.error("Erreur lors du téléchargement");
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const getDureeCreation = (dateString: string) => {
    const now = new Date();
    const dateCreation = new Date(dateString);
    const diffTime = Math.abs(now.getTime() - dateCreation.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) return "Aujourd'hui";
    if (diffDays === 2) return "Hier";
    if (diffDays <= 7) return `Il y a ${diffDays} jours`;
    if (diffDays <= 30) return `Il y a ${Math.ceil(diffDays / 7)} semaines`;
    return `Il y a ${Math.ceil(diffDays / 30)} mois`;
  };

  return (
    <div className="min-h-screen bg-gray-50/50">
      <div className="space-y-6">
        {/* En-tête avec stats */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="flex items-center space-x-3 mb-2">
                <div className="p-2 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-lg">
                  <Brain className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">
                    Notes Techniques
                  </h1>
                  <p className="text-gray-600 mt-1">
                    Centre d'expertise et d'analyse stratégique
                  </p>
                </div>
              </div>
            </div>

            <button
              onClick={handleNouvelleNote}
              className="flex items-center space-x-3 px-6 py-3 bg-gradient-to-br from-purple-600 to-purple-700 text-white rounded-xl hover:from-purple-700 hover:to-purple-800 transition-all duration-200 shadow-lg hover:shadow-xl group"
            >
              <Plus className="w-5 h-5 group-hover:scale-110 transition-transform" />
              <span className="font-semibold">Nouvelle Note</span>
            </button>
          </div>

          {/* Statistiques en temps réel */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-900">Total</p>
                  <p className="text-2xl font-bold text-blue-600 mt-1">
                    {stats.total}
                  </p>
                </div>
                <FileText className="w-8 h-8 text-blue-400" />
              </div>
            </div>

            <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 border border-yellow-200 rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-yellow-900">
                    Brouillons
                  </p>
                  <p className="text-2xl font-bold text-yellow-600 mt-1">
                    {stats.brouillons}
                  </p>
                </div>
                <Clock className="w-8 h-8 text-yellow-400" />
              </div>
            </div>

            <div className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-900">
                    En validation
                  </p>
                  <p className="text-2xl font-bold text-blue-600 mt-1">
                    {stats.soumis}
                  </p>
                </div>
                <FileText className="w-8 h-8 text-blue-400" />
              </div>
            </div>

            <div className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-900">Validées</p>
                  <p className="text-2xl font-bold text-green-600 mt-1">
                    {stats.valides}
                  </p>
                </div>
                <CheckCircle2 className="w-8 h-8 text-green-400" />
              </div>
            </div>

            <div className="bg-gradient-to-br from-red-50 to-red-100 border border-red-200 rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-red-900">Rejetées</p>
                  <p className="text-2xl font-bold text-red-600 mt-1">
                    {stats.rejetes}
                  </p>
                </div>
                <XCircle className="w-8 h-8 text-red-400" />
              </div>
            </div>
          </div>
        </div>

        {/* Barre de contrôle avancée */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
            {/* Recherche avancée */}
            <div className="flex-1 max-w-lg">
              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Rechercher par titre, dossier, mots-clés..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
                />
              </div>
            </div>

            {/* Filtres avancés */}
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Filter className="w-4 h-4 text-gray-400" />
                <select
                  value={filtreStatut}
                  onChange={(e) => setFiltreStatut(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                >
                  <option value="TOUS">Tous les statuts</option>
                  <option value="BROUILLON">Brouillons</option>
                  <option value="SOUMIS">En validation</option>
                  <option value="VALIDE">Validées</option>
                  <option value="REJETE">Rejetées</option>
                </select>
              </div>

              <select
                value={filtreType}
                onChange={(e) => setFiltreType(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              >
                <option value="TOUS">Tous les types</option>
                <option value="NOTE_TECHNIQUE">Notes Techniques</option>
                <option value="NOTE_INFORMATION">Notes d'Information</option>
                <option value="PROPOSITION_ARRETE">Propositions</option>
                <option value="RAPPORT_ANALYSE">Rapports d'Analyse</option>
              </select>

              {/* Toggle vue */}
              <div className="flex items-center space-x-1 bg-gray-100 rounded-lg p-1">
                <button
                  onClick={() => setVue("GRID")}
                  className={`p-2 rounded-md transition-all duration-200 ${
                    vue === "GRID"
                      ? "bg-white text-purple-600 shadow-sm"
                      : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  <div className="w-4 h-4 grid grid-cols-2 gap-0.5">
                    <div className="bg-current rounded-sm"></div>
                    <div className="bg-current rounded-sm"></div>
                    <div className="bg-current rounded-sm"></div>
                    <div className="bg-current rounded-sm"></div>
                  </div>
                </button>
                <button
                  onClick={() => setVue("LISTE")}
                  className={`p-2 rounded-md transition-all duration-200 ${
                    vue === "LISTE"
                      ? "bg-white text-purple-600 shadow-sm"
                      : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  <div className="w-4 h-4 flex flex-col space-y-0.5">
                    <div className="bg-current h-1 rounded"></div>
                    <div className="bg-current h-1 rounded"></div>
                    <div className="bg-current h-1 rounded"></div>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Contenu principal */}
        {loading ? (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-12">
            <div className="text-center">
              <Loader2 className="w-12 h-12 animate-spin text-purple-600 mx-auto mb-4" />
              <p className="text-gray-600 text-lg font-medium">
                Chargement de votre expertise...
              </p>
              <p className="text-gray-400 text-sm mt-1">
                Préparation des analyses techniques
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* En-tête résultats */}
            <div className="flex items-center justify-between">
              <p className="text-gray-600">
                {notesFiltrees.length} note(s) technique(s) trouvée(s)
                {(searchTerm ||
                  filtreStatut !== "TOUS" ||
                  filtreType !== "TOUS") &&
                  ` sur ${notes.length} au total`}
              </p>

              {notesFiltrees.length > 0 && (
                <div className="flex items-center space-x-2 text-sm text-gray-500">
                  <Sparkles className="w-4 h-4" />
                  <span>Triez par pertinence</span>
                </div>
              )}
            </div>

            {/* Grille/Liste des notes */}
            {notesFiltrees.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-12 text-center">
                <Brain className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {searchTerm ||
                  filtreStatut !== "TOUS" ||
                  filtreType !== "TOUS"
                    ? "Aucune note ne correspond à vos critères"
                    : "Aucune note technique"}
                </h3>
                <p className="text-gray-600 mb-6">
                  {searchTerm ||
                  filtreStatut !== "TOUS" ||
                  filtreType !== "TOUS"
                    ? "Essayez de modifier vos filtres ou termes de recherche"
                    : "Commencez par rédiger votre première analyse stratégique"}
                </p>
                <button
                  onClick={handleNouvelleNote}
                  className="inline-flex items-center space-x-2 px-6 py-3 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-all duration-200"
                >
                  <Plus className="w-4 h-4" />
                  <span className="font-medium">Créer une note technique</span>
                </button>
              </div>
            ) : vue === "GRID" ? (
              // VUE GRID - Moderne et visuelle
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {notesFiltrees.map((note) => {
                  const statutConfig = getStatutConfig(note.statut);
                  const typeConfig = getTypeConfig(note.type);
                  const StatutIcon = statutConfig.icon;
                  const TypeIcon = typeConfig.icon;

                  return (
                    <div
                      key={note.id}
                      className="bg-white rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-all duration-300 group cursor-pointer overflow-hidden"
                      onClick={() => handleVoirNote(note.id)}
                    >
                      {/* En-tête avec badge de type */}
                      <div
                        className={`bg-gradient-to-r ${typeConfig.gradient} p-4 relative`}
                      >
                        <div className="flex items-center justify-between">
                          <TypeIcon className="w-6 h-6 text-white" />
                          <div
                            className={`px-2 py-1 rounded-full text-xs font-semibold text-white bg-black/20`}
                          >
                            v{note.version}
                          </div>
                        </div>

                        {/* Points décoratifs */}
                        <div className="absolute top-2 right-2 flex space-x-1">
                          <div className="w-2 h-2 bg-white/30 rounded-full"></div>
                          <div className="w-2 h-2 bg-white/30 rounded-full"></div>
                          <div className="w-2 h-2 bg-white/30 rounded-full"></div>
                        </div>
                      </div>

                      {/* Contenu */}
                      <div className="p-6">
                        {/* Titre et statut */}
                        <div className="flex items-start justify-between mb-3">
                          <h3 className="font-semibold text-gray-900 line-clamp-2 group-hover:text-purple-600 transition-colors">
                            {note.titre}
                          </h3>
                        </div>

                        {/* Dossier et coordination */}
                        <div className="space-y-2 mb-4">
                          <div className="flex items-center space-x-2 text-sm text-gray-600">
                            <FileText className="w-4 h-4" />
                            <span className="font-medium">
                              {note.dossier.numero}
                            </span>
                          </div>
                          <div className="flex items-center space-x-2 text-sm text-gray-600">
                            <Building className="w-4 h-4" />
                            <span>{note.dossier.coordination.nom}</span>
                          </div>
                          <p className="text-sm text-gray-500 line-clamp-2">
                            {note.dossier.objet}
                          </p>
                        </div>

                        {/* Métadonnées */}
                        <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                          <div className="flex items-center space-x-1">
                            <Calendar className="w-4 h-4" />
                            <span>{getDureeCreation(note.dateCreation)}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <User className="w-4 h-4" />
                            <span>Vous</span>
                          </div>
                        </div>

                        {/* Mots-clés */}
                        {note.motsCles.length > 0 && (
                          <div className="flex flex-wrap gap-1 mb-4">
                            {note.motsCles.slice(0, 3).map((mot, index) => (
                              <span
                                key={index}
                                className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full"
                              >
                                {mot}
                              </span>
                            ))}
                            {note.motsCles.length > 3 && (
                              <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                                +{note.motsCles.length - 3}
                              </span>
                            )}
                          </div>
                        )}

                        {/* Barre d'actions et statut */}
                        <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                          <div
                            className={`flex items-center space-x-2 px-3 py-1 rounded-full border ${statutConfig.color}`}
                          >
                            <StatutIcon className="w-3 h-3" />
                            <span className="text-xs font-medium">
                              {statutConfig.label}
                            </span>
                          </div>

                          <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleVoirNote(note.id);
                              }}
                              className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                              title="Voir la note"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            {note.statut === "BROUILLON" && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleEditNote(note.id);
                                }}
                                className="p-2 text-gray-400 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-all"
                                title="Modifier"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDownloadNote(note.id);
                              }}
                              className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all"
                              title="Télécharger"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              // VUE LISTE - Dense et informative
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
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
                          Type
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
                      {notesFiltrees.map((note) => {
                        const statutConfig = getStatutConfig(note.statut);
                        const typeConfig = getTypeConfig(note.type);
                        const StatutIcon = statutConfig.icon;
                        const TypeIcon = typeConfig.icon;

                        return (
                          <tr
                            key={note.id}
                            className="hover:bg-gray-50 transition-colors duration-150 group cursor-pointer"
                            onClick={() => handleVoirNote(note.id)}
                          >
                            <td className="px-6 py-4">
                              <div className="flex items-center space-x-3">
                                <div
                                  className={`p-2 rounded-lg ${typeConfig.color}`}
                                >
                                  <TypeIcon className="w-4 h-4" />
                                </div>
                                <div>
                                  <p className="font-medium text-gray-900 group-hover:text-purple-600 transition-colors">
                                    {note.titre}
                                  </p>
                                  <p className="text-sm text-gray-500 mt-1">
                                    v{note.version} •{" "}
                                    {getDureeCreation(note.dateCreation)}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div>
                                <p className="text-sm font-medium text-gray-900">
                                  {note.dossier.numero}
                                </p>
                                <p className="text-sm text-gray-500">
                                  {note.dossier.coordination.nom}
                                </p>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <span
                                className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${typeConfig.color}`}
                              >
                                {typeConfig.label}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-600">
                              {formatDate(note.dateCreation)}
                            </td>
                            <td className="px-6 py-4">
                              <div
                                className={`flex items-center space-x-2 px-3 py-1 rounded-full border ${statutConfig.color}`}
                              >
                                <StatutIcon className="w-3 h-3" />
                                <span className="text-xs font-medium">
                                  {statutConfig.label}
                                </span>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleVoirNote(note.id);
                                  }}
                                  className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                                {note.statut === "BROUILLON" && (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleEditNote(note.id);
                                    }}
                                    className="p-2 text-gray-400 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-all"
                                  >
                                    <Edit className="w-4 h-4" />
                                  </button>
                                )}
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDownloadNote(note.id);
                                  }}
                                  className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all"
                                >
                                  <Download className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
