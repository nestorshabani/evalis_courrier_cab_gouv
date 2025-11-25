//src/hooks/useParametres.ts

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

interface ParametresSysteme {
  delaisParDefaut:
    | { attribution: number; traitement: number; validation: number }
    | undefined;
  id: string;
  nomCabinet: string;
  langue: string;
  fuseauHoraire: string;
  complexiteMdp: boolean;
  expirationMdp: number;
  verifDeuxFacteurs: boolean;
  tentativesMaxConnexion: number;
  dureeVerrouillageCompte: number;
  notifNouveauxDossiers: boolean;
  notifRetards: boolean;
  notifRapports: boolean;
  notifValidations: boolean;
  tailleMaxFichier: number;
  autoSauvegarde: boolean;
  frequenceSauvegarde: number;
  retentionLogs: number;
  delaiAttributionDefaut: number;
  delaiTraitementDefaut: number;
  delaiValidationDefaut: number;
  creationAutoDossiers: boolean;
  notificationsEmail: boolean;
  relancesAutomatiques: boolean;
  dateCreation: string;
  dateMiseAJour: string;
}

interface StatistiquesSysteme {
  budgetTotal: number;
  totalUtilisateurs: number;
  totalDossiers: number;
  dossiersActifs: number;
  totalCourriers: number;
  journalEntriesMois: number;
  dossiersEnRetard: number;
  courriersAujourdhui: number;
  courriersCeMois: number;
  dossiersCrees: number;
  dossiersEnValidation: number;
  dossiersValidesMois: number;
  tauxValidation: number;
  delaiMoyenValidation: number;
  depensesMois: number;
  dossiersRejetesMois: number;
}

interface ParametresResponse {
  success: boolean;
  data: {
    parametres: ParametresSysteme;
    stats: StatistiquesSysteme;
    configurationsDelai: Array<{
      id: string;
      coordinationId: string;
      typeDossier: string | null;
      delaiAttributionMax: number;
      delaiTraitementMax: number;
      delaiValidationMax: number;
      actif: boolean;
      coordination: {
        id: string;
        nom: string;
      };
    }>;
  };
}

export function useParametres() {
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery<ParametresResponse>({
    queryKey: ["parametres"],
    queryFn: async () => {
      const response = await fetch("/api/parametres");
      if (!response.ok) {
        throw new Error("Erreur lors du chargement des paramètres");
      }
      return response.json();
    },
  });

  const mutation = useMutation({
    mutationFn: async (nouveauxParametres: Partial<ParametresSysteme>) => {
      const response = await fetch("/api/parametres", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ parametres: nouveauxParametres }),
      });

      if (!response.ok) {
        throw new Error("Erreur lors de la sauvegarde");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["parametres"] });
    },
  });

  return {
    parametres: data?.data?.parametres,
    stats: data?.data?.stats,
    configurationsDelai: data?.data?.configurationsDelai,
    isLoading,
    error,
    sauvegarderParametres: mutation.mutate,
    isSaving: mutation.isPending,
  };
}
