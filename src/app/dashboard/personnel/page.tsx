// src/app/dashboard/personnel/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Filter,
  Search,
  Download,
  Settings,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

import PersonnelTable from "./components/personnel-table";
import PersonnelFilters from "./components/personnel-filters";
import QuickStatsGrid from "../components/quick-stats-grid";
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

export default function PersonnelPage() {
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

        const response = await fetch("/api/admin/utilisateurs", {
          headers: {
            Authorization: "Bearer " + token,
          },
        });

        if (!response.ok) {
          throw new Error("Erreur lors du chargement du personnel");
        }

        const result = await response.json();

        if (result.success) {
          setPersonnel(result.data || []);
        } else {
          throw new Error(result.error || "Erreur lors du chargement");
        }
      } catch (error) {
        console.error("Erreur chargement personnel:", error);
        toast.error("Erreur lors du chargement du personnel");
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

  const handleNewUser = () => {
    router.push("/dashboard/personnel/nouveau");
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Gestion du Personnel
          </h1>
          <p className="text-gray-600 mt-1">
            Consulter et gérer l'ensemble des membres du cabinet
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleNewUser}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all duration-200 shadow-sm hover:shadow-md"
          >
            <Plus className="w-4 h-4" />
            <span className="font-medium">Nouvel Utilisateur</span>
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

      <QuickStatsGrid />

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="text"
                placeholder="Rechercher par nom, email ou téléphone..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <button className="flex items-center space-x-2 px-3 py-2 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-colors">
              <Filter className="w-4 h-4" />
              <span className="text-sm font-medium">Filtres</span>
            </button>

            <button className="p-2 text-gray-400 hover:text-gray-600 transition-colors">
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        <PersonnelFilters
          filters={selectedFilters}
          onFiltersChange={setSelectedFilters}
        />

        <div className="mt-6">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-gray-600">
              {filteredPersonnel.length} membre(s) du personnel trouvé(s)
            </p>
            <div className="flex items-center space-x-2 text-sm text-gray-500">
              <span>Trier par:</span>
              <select className="border-0 bg-transparent focus:outline-none focus:ring-0">
                <option>Nom</option>
                <option>Rôle</option>
                <option>Dernière connexion</option>
                <option>Date de création</option>
              </select>
            </div>
          </div>

          <PersonnelTable personnel={filteredPersonnel} />
        </div>
      </div>
    </div>
  );
}
