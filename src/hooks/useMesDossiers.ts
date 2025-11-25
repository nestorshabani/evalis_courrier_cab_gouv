import { useQuery } from "@tanstack/react-query";

export function useMesDossiers(filtreStatut: string = "tous") {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["mes-dossiers", filtreStatut],
    queryFn: async () => {
      const response = await fetch(
        `/api/dossiers/mes-dossiers?statut=${filtreStatut}`
      );
      if (!response.ok) {
        throw new Error("Erreur lors du chargement des dossiers");
      }
      return response.json();
    },
    refetchInterval: 30000, // Rafraîchissement automatique toutes les 30 secondes
  });

  return {
    dossiers: data?.data?.dossiers || [],
    stats: data?.data?.stats || {},
    isLoading,
    error,
    refetch,
  };
}
