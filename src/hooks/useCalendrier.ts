import { useQuery } from "@tanstack/react-query";

interface EcheanceCalendrier {
  id: string;
  titre: string;
  dossier: string;
  date: string;
  type: "ECHEANCE_DOSSIER" | "REUNION" | "RAPPEL" | "ECHEANCE_VALIDATION";
  priorite: "HAUTE" | "MOYENNE" | "BASSE";
  assigneA: string;
  dossierId?: string;
  coordinationId?: string;
}

interface CalendrierResponse {
  success: boolean;
  data: {
    echeances: EcheanceCalendrier[];
    stats: {
      totalMois: number;
      aujourdHui: number;
      enRetard: number;
      cetteSemaine: number;
    };
    mois: number;
    annee: number;
  };
}

export function useCalendrier(mois: number, annee: number) {
  const { data, isLoading, error, refetch } = useQuery<CalendrierResponse>({
    queryKey: ["calendrier", mois, annee],
    queryFn: async () => {
      const response = await fetch(
        `/api/calendrier/echeances?mois=${mois}&annee=${annee}`
      );
      if (!response.ok) {
        throw new Error("Erreur lors du chargement du calendrier");
      }
      return response.json();
    },
    refetchInterval: 60000, 
  });

  return {
    echeances: data?.data?.echeances || [],
    stats: data?.data?.stats || {
      totalMois: 0,
      aujourdHui: 0,
      enRetard: 0,
      cetteSemaine: 0,
    },
    isLoading,
    error,
    refetch,
  };
}
