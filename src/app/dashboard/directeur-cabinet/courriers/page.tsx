// src/app/dashboard/directeur-cabinet/courriers/page.tsx

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { useApi } from "@/hooks/useApi";
import { Mail, Clock, AlertCircle, Users } from "lucide-react";
import FiltresCourriers from "./components/filtres-courriers";
import IndicateursCourriers from "./components/indicateurs-courriers";
import TableauCourriers from "./components/tableau-courriers";
import { CourrierEntrant, Coordination, FiltresCourriersType } from "./types";
import {
  ApiResponseCourriers,
  ApiResponseCoordinations,
  ApiResponseExport,
} from "@/types/courrier";

// Fonction utilitaire pour convertir Date en string
const convertirCourrierEntrant = (courrier: unknown): CourrierEntrant => {
  if (typeof courrier !== "object" || courrier === null) {
    throw new Error("Données de courrier invalides");
  }

  const c = courrier as Record<string, unknown>;

  return {
    id: String(c.id),
    numero: String(c.numero),
    objet: String(c.objet),
    description: c.description ? String(c.description) : undefined,
    typeExpediteur: c.typeExpediteur as
      | "CITOYEN"
      | "ENTREPRISE"
      | "ONG"
      | "COMMERCANT"
      | "AUTRE"
      | "ADMINISTRATION",
    nomExpediteur: String(c.nomExpediteur),
    contactExpediteur: c.contactExpediteur
      ? String(c.contactExpediteur)
      : undefined,
    adresseExpediteur: c.adresseExpediteur
      ? String(c.adresseExpediteur)
      : undefined,
    statut: c.statut as "EN_ATTENTE" | "ENREGISTRE" | "TRAITE" | "ARCHIVE",
    priorite: c.priorite as "URGENT" | "NORMAL" | "FAIBLE",
    dateReception:
      c.dateReception instanceof Date
        ? c.dateReception.toISOString()
        : String(c.dateReception),
    dateCreation:
      c.dateCreation instanceof Date
        ? c.dateCreation.toISOString()
        : String(c.dateCreation),
    motsCles: Array.isArray(c.motsCles) ? c.motsCles.map(String) : [],
    commentaires: c.commentaires ? String(c.commentaires) : undefined,
    coordinationProposee: c.coordinationProposee as Coordination | undefined,
    enregistrePar: c.enregistrePar as { nom: string; prenom: string | null },
    enregistreParId: String(c.enregistreParId),
    coordinationProposeeId: c.coordinationProposeeId
      ? String(c.coordinationProposeeId)
      : undefined,
    type: "ENTRANT" as const,
  };
};

export default function CourriersDirecteurCabinet() {
  const router = useRouter();
  const { user } = useAuth();
  const { get } = useApi();

  const [courriers, setCourriers] = useState<CourrierEntrant[]>([]);
  const [coordinations, setCoordinations] = useState<Coordination[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtres, setFiltres] = useState<FiltresCourriersType>({
    statut: "EN_ATTENTE",
    typeExpediteur: "TOUS",
    coordination: "TOUTES",
    dateDebut: "",
    dateFin: "",
    recherche: "",
  });

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;

      try {
        setLoading(true);

        const courriersResponse = (await get(
          "/api/courriers/en-attente"
        )) as ApiResponseCourriers;
        if (courriersResponse.success && courriersResponse.data) {
          const courriersAvecType: CourrierEntrant[] = (
            courriersResponse.data.courriers || []
          ).map(convertirCourrierEntrant);
          setCourriers(courriersAvecType);
        }

        const coordinationsResponse = (await get(
          "/api/coordinations/with-users"
        )) as ApiResponseCoordinations;
        if (coordinationsResponse.success && coordinationsResponse.data) {
          setCoordinations(coordinationsResponse.data.coordinations || []);
        }
      } catch (error) {
        console.error("Erreur chargement données:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user, get]);

  const courriersFiltres = courriers.filter((courrier) => {
    const matchesSearch =
      courrier.objet.toLowerCase().includes(filtres.recherche.toLowerCase()) ||
      courrier.numero.toLowerCase().includes(filtres.recherche.toLowerCase()) ||
      courrier.nomExpediteur
        .toLowerCase()
        .includes(filtres.recherche.toLowerCase());

    const matchesStatut =
      filtres.statut === "TOUS" || courrier.statut === filtres.statut;

    const matchesCoordination =
      filtres.coordination === "TOUTES" ||
      (filtres.coordination === "SANS_COORDINATION" &&
        !courrier.coordinationProposee) ||
      courrier.coordinationProposee?.id === filtres.coordination;

    const matchesDate =
      !filtres.dateDebut ||
      !filtres.dateFin ||
      (new Date(courrier.dateReception) >= new Date(filtres.dateDebut) &&
        new Date(courrier.dateReception) <= new Date(filtres.dateFin));

    return matchesSearch && matchesStatut && matchesCoordination && matchesDate;
  });

  const indicateurs = [
    {
      label: "Total en attente",
      valeur: courriers.length,
      variation: 0,
      couleur: "bleu" as const,
      icon: Mail,
      description: "Courriers nécessitant une attribution",
    },
    {
      label: "Avec coordination",
      valeur: courriers.filter((c) => c.coordinationProposee).length,
      variation: 5,
      couleur: "vert" as const,
      icon: Users,
      description: "Coordination déjà proposée",
    },
    {
      label: "Sans coordination",
      valeur: courriers.filter((c) => !c.coordinationProposee).length,
      variation: -2,
      couleur: "orange" as const,
      icon: AlertCircle,
      description: "Nécessite analyse manuelle",
    },
    {
      label: "À attribuer",
      valeur: courriersFiltres.length,
      variation: 0,
      couleur: "rouge" as const,
      icon: Clock,
      description: "Correspond aux filtres actuels",
    },
  ];

  const handleVoirDetails = (courrierId: string) => {
    router.push(`/dashboard/directeur-cabinet/courriers/${courrierId}`);
  };

  const handleAttribuer = (courrierId: string) => {
    router.push(
      `/dashboard/directeur-cabinet/courriers/${courrierId}/attribuer`
    );
  };

  const handleExporter = async (courrierId: string) => {
    try {
      const exportResponse = (await get(
        `/api/courriers/export?courrierId=${courrierId}`
      )) as ApiResponseExport;
      if (exportResponse.success && exportResponse.data?.url) {
        window.open(exportResponse.data.url, "_blank");
      }
    } catch (error) {
      console.error("Erreur export:", error);
    }
  };

  const handleFiltreChange = (nouveauxFiltres: FiltresCourriersType) => {
    setFiltres(nouveauxFiltres);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Courriers en Attente
            </h1>
            <p className="text-gray-600 mt-1">Chargement...</p>
          </div>
        </div>
        <div className="animate-pulse space-y-6">
          <div className="h-32 bg-gray-200 rounded-2xl"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-24 bg-gray-200 rounded-2xl"></div>
            ))}
          </div>
          <div className="h-64 bg-gray-200 rounded-2xl"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Courriers en Attente
          </h1>
          <p className="text-gray-600 mt-1">
            Attribuez les courriers entrants aux coordinations et conseillers
          </p>
        </div>
      </div>

      <FiltresCourriers
        onFiltreChange={handleFiltreChange}
        coordinations={coordinations}
        typeFiltres="attente"
        nombreResultats={courriersFiltres.length}
      />

      <IndicateursCourriers indicateurs={indicateurs} />

      <TableauCourriers
        courriers={courriersFiltres}
        onVoirDetails={handleVoirDetails}
        onAttribuer={handleAttribuer}
        onExporter={handleExporter}
        typeTableau="entrants"
      />

      {courriersFiltres.length === 0 && courriers.length > 0 && (
        <div className="text-center py-12 bg-white rounded-2xl border border-gray-200">
          <Mail className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Aucun courrier ne correspond aux filtres
          </h3>
          <p className="text-gray-600">
            Essayez de modifier vos critères de recherche ou réinitialisez les
            filtres
          </p>
        </div>
      )}

      {courriers.length === 0 && (
        <div className="text-center py-12 bg-white rounded-2xl border border-gray-200">
          <Mail className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Aucun courrier en attente
          </h3>
          <p className="text-gray-600">
            Tous les courriers ont été attribués. Excellent travail !
          </p>
        </div>
      )}
    </div>
  );
}
