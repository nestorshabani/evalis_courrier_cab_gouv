// src/app/dashboard/directeur-cabinet/courriers/envoi/page.tsx

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { useApi } from "@/hooks/useApi";
import { Plus, Mail, Send, Clock, CheckCircle, FileText } from "lucide-react";
import FiltresCourriers from "../components/filtres-courriers";
import IndicateursCourriers from "../components/indicateurs-courriers";
import TableauCourriers from "../components/tableau-courriers";
import FormulaireEnvoi from "../components/formulaire-envoi";
import {
  CourrierSortant,
  Coordination,
  FiltresCourriersType,
  NouveauCourrierSortant,
} from "../types";
import {
  ApiResponseCourriers,
  ApiResponseCoordinations,
  ApiResponseExport,
} from "@/types/courrier";

// Fonction utilitaire pour convertir en CourrierSortant
const convertirCourrierSortant = (courrier: unknown): CourrierSortant => {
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
    nomDestinataire: c.nomDestinataire
      ? String(c.nomDestinataire)
      : c.nomExpediteur
      ? String(c.nomExpediteur)
      : "Destinataire inconnu",
    contactDestinataire: c.contactDestinataire
      ? String(c.contactDestinataire)
      : undefined,
    adresseExpediteur: c.adresseExpediteur
      ? String(c.adresseExpediteur)
      : undefined,
    statut: c.statut as "EN_ATTENTE" | "ENREGISTRE" | "TRAITE" | "ARCHIVE",
    priorite: c.priorite as "URGENT" | "NORMAL" | "FAIBLE",
    dateCreation:
      c.dateCreation instanceof Date
        ? c.dateCreation.toISOString()
        : String(c.dateCreation),
    dateEnvoi: c.dateEnvoi
      ? c.dateEnvoi instanceof Date
        ? c.dateEnvoi.toISOString()
        : String(c.dateEnvoi)
      : undefined,
    motsCles: Array.isArray(c.motsCles) ? c.motsCles.map(String) : [],
    commentaires: c.commentaires ? String(c.commentaires) : undefined,
    auteur: (c.auteur as { nom: string; prenom: string | null }) ||
      (c.enregistrePar as { nom: string; prenom: string | null }) || {
        nom: "Inconnu",
        prenom: null,
      },
    coordination: c.coordination as Coordination | undefined,
    coordinationId: c.coordinationId ? String(c.coordinationId) : undefined,
    type: "SORTANT" as const,
  };
};

export default function CourriersEnvoiDirecteurCabinet() {
  const router = useRouter();
  const { user } = useAuth();
  const { get, post, put } = useApi();

  const [courriers, setCourriers] = useState<CourrierSortant[]>([]);
  const [coordinations, setCoordinations] = useState<Coordination[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFormulaire, setShowFormulaire] = useState(false);
  const [editionCourrier, setEditionCourrier] = useState<
    CourrierSortant | undefined
  >();
  const [filtres, setFiltres] = useState<FiltresCourriersType>({
    statut: "TOUS",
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
          "/api/courriers/envoi"
        )) as ApiResponseCourriers;
        if (courriersResponse.success && courriersResponse.data) {
          const courriersAvecType: CourrierSortant[] = (
            courriersResponse.data.courriers || []
          ).map(convertirCourrierSortant);
          setCourriers(courriersAvecType);
        }

        const coordinationsResponse = (await get(
          "/api/coordinations"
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
      courrier.nomDestinataire
        .toLowerCase()
        .includes(filtres.recherche.toLowerCase());

    const matchesStatut =
      filtres.statut === "TOUS" || courrier.statut === filtres.statut;

    const matchesCoordination =
      filtres.coordination === "TOUTES" ||
      courrier.coordination?.id === filtres.coordination;

    const matchesDate =
      !filtres.dateDebut ||
      !filtres.dateFin ||
      (new Date(courrier.dateCreation) >= new Date(filtres.dateDebut) &&
        new Date(courrier.dateCreation) <= new Date(filtres.dateFin));

    return matchesSearch && matchesStatut && matchesCoordination && matchesDate;
  });

  const indicateurs = [
    {
      label: "Total courriers",
      valeur: courriers.length,
      variation: 0,
      couleur: "bleu" as const,
      icon: Mail,
      description: "Tous les courriers sortants",
    },
    {
      label: "En attente",
      valeur: courriers.filter((c) => c.statut === "EN_ATTENTE").length,
      variation: -1,
      couleur: "orange" as const,
      icon: Clock,
      description: "Prêts à être envoyés",
    },
    {
      label: "Enregistrés",
      valeur: courriers.filter((c) => c.statut === "ENREGISTRE").length,
      variation: 2,
      couleur: "jaune" as const,
      icon: FileText,
      description: "En cours de traitement",
    },
    {
      label: "Traités",
      valeur: courriers.filter((c) => c.statut === "TRAITE").length,
      variation: 8,
      couleur: "vert" as const,
      icon: CheckCircle,
      description: "Courriers expédiés",
    },
  ];

  const handleNouveauCourrier = () => {
    setEditionCourrier(undefined);
    setShowFormulaire(true);
  };

  const handleVoirDetails = (courrierId: string) => {
    router.push(`/dashboard/directeur-cabinet/courriers/${courrierId}`);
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

  const handleSauvegarderCourrier = async (
    courrierData: NouveauCourrierSortant
  ) => {
    try {
      if (editionCourrier) {
        const response = await put(
          `/api/courriers/${editionCourrier.id}`,
          courrierData
        );
        if (response.success) {
          setCourriers(
            (prev) =>
              prev.map((c) =>
                c.id === editionCourrier.id ? { ...c, ...courrierData } : c
              ) as CourrierSortant[]
          );
        }
      } else {
        const response = await post("/api/courriers/envoi", courrierData);
        if (response.success && response.data) {
          const nouveauCourrier: CourrierSortant = convertirCourrierSortant(
            response.data
          );
          setCourriers((prev) => [nouveauCourrier, ...prev]);
        }
      }

      setShowFormulaire(false);
      setEditionCourrier(undefined);
    } catch (error) {
      console.error("Erreur sauvegarde:", error);
    }
  };

  const handleAnnulerFormulaire = () => {
    setShowFormulaire(false);
    setEditionCourrier(undefined);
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
              Courriers Sortants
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
            Courriers Sortants
          </h1>
          <p className="text-gray-600 mt-1">
            Gérez la correspondance officielle du Cabinet
          </p>
        </div>
        <button
          onClick={handleNouveauCourrier}
          className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-xl hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Nouveau Courrier</span>
        </button>
      </div>

      <FiltresCourriers
        onFiltreChange={handleFiltreChange}
        coordinations={coordinations}
        typeFiltres="tous"
        nombreResultats={courriersFiltres.length}
      />

      <IndicateursCourriers indicateurs={indicateurs} />

      <TableauCourriers
        courriers={courriersFiltres}
        onVoirDetails={handleVoirDetails}
        onExporter={handleExporter}
        typeTableau="sortants"
      />

      {courriersFiltres.length === 0 && courriers.length > 0 && (
        <div className="text-center py-12 bg-white rounded-2xl border border-gray-200">
          <Send className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Aucun courrier ne correspond aux filtres
          </h3>
          <p className="text-gray-600">
            Essayez de modifier vos critères de recherche
          </p>
        </div>
      )}

      {courriers.length === 0 && (
        <div className="text-center py-12 bg-white rounded-2xl border border-gray-200">
          <Send className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Aucun courrier sortant
          </h3>
          <p className="text-gray-600">
            Commencez par créer votre premier courrier sortant
          </p>
        </div>
      )}

      {showFormulaire && (
        <FormulaireEnvoi
          courrier={
            editionCourrier
              ? {
                  id: editionCourrier.id,
                  objet: editionCourrier.objet,
                  description: "",
                  typeExpediteur: editionCourrier.typeExpediteur,
                  nomDestinataire: editionCourrier.nomDestinataire,
                  contactDestinataire: editionCourrier.contactDestinataire,
                  adresseDestinataire: "",
                  coordinationId: editionCourrier.coordination?.id,
                  priorite: editionCourrier.priorite,
                }
              : undefined
          }
          onSave={handleSauvegarderCourrier}
          onCancel={handleAnnulerFormulaire}
          mode={editionCourrier ? "edit" : "create"}
          coordinations={coordinations}
        />
      )}
    </div>
  );
}
