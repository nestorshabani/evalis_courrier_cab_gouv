import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  NotificationsService,
  NotificationClient,
} from "@/lib/notifications-service";
import { useAuth } from "@/hooks/useAuth";

export function useNotifications(utilisateurId?: string) {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  // Utiliser l'ID passé en paramètre ou celui de l'utilisateur connecté
  const effectiveUserId = utilisateurId || user?.id;

  const {
    data: notifications,
    isLoading,
    error,
    refetch,
  } = useQuery<NotificationClient[]>({
    queryKey: ["notifications", effectiveUserId],
    queryFn: () =>
      effectiveUserId
        ? NotificationsService.getNotificationsUtilisateur(effectiveUserId)
        : Promise.resolve([]),
    refetchInterval: 30000, // Rafraîchissement toutes les 30 secondes
    enabled: !!effectiveUserId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  const { data: unreadCount, isLoading: countLoading } = useQuery({
    queryKey: ["notifications-count", effectiveUserId],
    queryFn: () =>
      effectiveUserId
        ? NotificationsService.getNombreNonLues(effectiveUserId)
        : Promise.resolve(0),
    refetchInterval: 30000,
    enabled: !!effectiveUserId,
  });

  const marquerCommeLueMutation = useMutation({
    mutationFn: (notificationId: string) =>
      NotificationsService.marquerCommeLue(notificationId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["notifications", effectiveUserId],
      });
      queryClient.invalidateQueries({
        queryKey: ["notifications-count", effectiveUserId],
      });
    },
    onError: (error) => {
      console.error("Erreur lors du marquage de notification:", error);
    },
  });

  const marquerToutesLuesMutation = useMutation({
    mutationFn: () =>
      effectiveUserId
        ? NotificationsService.marquerToutesCommeLues(effectiveUserId)
        : Promise.resolve(),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["notifications", effectiveUserId],
      });
      queryClient.invalidateQueries({
        queryKey: ["notifications-count", effectiveUserId],
      });
    },
    onError: (error) => {
      console.error(
        "Erreur lors du marquage de toutes les notifications:",
        error
      );
    },
  });

  return {
    notifications: notifications || [],
    unreadCount: unreadCount || 0,
    isLoading: isLoading || countLoading,
    error,
    refetch,
    marquerCommeLue: marquerCommeLueMutation.mutate,
    marquerToutesLues: marquerToutesLuesMutation.mutate,
    isMarkingAll: marquerToutesLuesMutation.isPending,
    isMarkingSingle: marquerCommeLueMutation.isPending,
  };
}
