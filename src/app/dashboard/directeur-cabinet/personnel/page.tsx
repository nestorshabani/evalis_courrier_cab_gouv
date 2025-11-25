// src/app/dashboard/directeur-cabinet/personnel/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Download,
  Settings,
  Loader2,
  BarChart3,
  Building,
} from "lucide-react";
import { toast } from "sonner";

import PersonnelTable from "./components/personnel-table";
import PersonnelFilters from "./components/personnel-filters";
import QuickStatsGrid from "./components/quick-stats-grid";
import { RoleUtilisateur } from "@prisma/client";

interface PersonnelUser {
  id: string;
  email: string;
  nom: string;
  prenom: string | null;
  telephone: string | null;
  role: RoleUtilisateur;
  coordination: {
    id: string;
    nom: string;
  } | null;
  estActif: boolean;
  derniereConnexion: string | null;
  dateCreation: string;
}

export default function PersonnelPageDC() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [personnel, setPersonnel] = useState<PersonnelUser[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedFilters, setSelectedFilters] = useState({
    role: "",
    coordination: "",
    statut: "",
  });

  useEffect(() => {
    const chargerPersonnel = async () => {
      try {
        setIsLoading(true);

        const token = localStorage.getItem("auth-token");
        console.log("🔐 Token présent:", !!token);

        const response = await fetch("/api/personnel", {
          headers: {
            Authorization: "Bearer " + token,
          },
        });

        // 🔥 LOGS DE DÉBOGAGE AJOUTÉS ICI
        console.log("🔍 API Response status:", response.status);
        console.log("🔍 API Response ok:", response.ok);
        console.log(
          "🔍 API Response headers:",
          Object.fromEntries(response.headers.entries())
        );

        const result = await response.json();
        console.log("🔍 API Response data:", result);

        if (!response.ok) {
          throw new Error("Erreur lors du chargement du personnel");
        }

        if (result.success) {
          console.log(
            "✅ Données personnel chargées:",
            result.data?.length || 0,
            "utilisateurs"
          );
          setPersonnel(result.data || []);
        } else {
          console.log("❌ Erreur API:", result.error);
          throw new Error(result.error || "Erreur lors du chargement");
        }
      } catch (error) {
        console.error("❌ Erreur chargement personnel:", error);
        toast.error("Erreur lors du chargement du personnel");
        // 🔥 CORRECTION URGENTE : Éviter le crash
        setPersonnel([]);
      } finally {
        setIsLoading(false);
      }
    };

    chargerPersonnel();
  }, []);

  const filteredPersonnel = personnel.filter((user) => {
    const matchesSearch =
      user.nom.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.prenom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.telephone?.includes(searchTerm);

    const matchesFilters =
      (!selectedFilters.role || user.role === selectedFilters.role) &&
      (!selectedFilters.coordination ||
        user.coordination?.nom === selectedFilters.coordination) &&
      (!selectedFilters.statut ||
        (selectedFilters.statut === "actif" && user.estActif) ||
        (selectedFilters.statut === "inactif" && !user.estActif));

    return matchesSearch && matchesFilters;
  });

  const handleExport = async () => {
    try {
      toast.loading("Exportation du personnel en cours...");

      const token = localStorage.getItem("auth-token");
      const response = await fetch("/api/admin/utilisateurs/export", {
        headers: {
          Authorization: "Bearer " + token,
        },
      });

      if (!response.ok) {
        throw new Error("Erreur lors de l'export");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `personnel-cabinet-${
        new Date().toISOString().split("T")[0]
      }.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast.success("Liste du personnel exportée avec succès !");
    } catch (error) {
      console.error("Erreur export:", error);
      toast.error("Erreur lors de l'exportation du personnel");
    }
  };

  const handlePerformanceView = () => {
    router.push("/dashboard/directeur-cabinet/personnel/performance");
  };

  const handleCoordinationView = () => {
    router.push("/dashboard/directeur-cabinet/coordonnations");
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête adapté Directeur de Cabinet */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Supervision du Personnel
          </h1>
          <p className="text-gray-600 mt-1">
            Consulter et superviser les équipes du cabinet
          </p>
        </div>

        <div className="flex items-center space-x-3">
          {/* Actions de supervision plutôt que création */}
          <button
            onClick={handlePerformanceView}
            className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-all duration-200 shadow-sm hover:shadow-md"
          >
            <BarChart3 className="w-4 h-4" />
            <span className="font-medium">Performance Équipes</span>
          </button>

          <button
            onClick={handleCoordinationView}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all duration-200 shadow-sm hover:shadow-md"
          >
            <Building className="w-4 h-4" />
            <span className="font-medium">Coordonnations</span>
          </button>

          <button
            onClick={handleExport}
            className="flex items-center space-x-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all duration-200"
          >
            <Download className="w-4 h-4" />
            <span className="font-medium">Exporter</span>
          </button>
        </div>
      </div>

      {/* Quick Stats adaptées pour la supervision */}
      <QuickStatsGrid />

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="text"
                placeholder="Rechercher un collaborateur par nom, email ou téléphone..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <PersonnelFilters
              filters={selectedFilters}
              onFiltersChange={setSelectedFilters}
            />

            <button className="p-2 text-gray-400 hover:text-gray-600 transition-colors">
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="mt-6">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-gray-600">
              {filteredPersonnel.length} collaborateur(s) trouvé(s)
            </p>
            <div className="flex items-center space-x-2 text-sm text-gray-500">
              <span>Trier par:</span>
              <select className="border-0 bg-transparent focus:outline-none focus:ring-0">
                <option>Nom</option>
                <option>Rôle</option>
                <option>Coordination</option>
                <option>Dernière connexion</option>
              </select>
            </div>
          </div>

          <PersonnelTable personnel={filteredPersonnel} />
        </div>
      </div>
    </div>
  );
}
