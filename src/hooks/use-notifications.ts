import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { useEffect } from "react";

export function useNotifications(userId?: number) {
  const queryClient = useQueryClient();

  const { data: unreadCount = 0 } = useQuery({
    queryKey: ["notifications", "unread-count", userId],
    queryFn: () => (userId ? api.getUnreadCount(userId) : Promise.resolve(0)),
    enabled: !!userId,
    refetchInterval: 10000, // Poll every 10s
  });

  const { data: notifications = [] } = useQuery({
    queryKey: ["notifications", userId],
    queryFn: () => (userId ? api.getNotifications(userId) : Promise.resolve([])),
    enabled: !!userId,
  });

  const markRead = useMutation({
    mutationFn: (id: number) => api.markNotificationRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const markAllRead = useMutation({
    mutationFn: (uid: number) => api.markAllNotificationsRead(uid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      toast.success("All notifications marked as read");
    },
  });

  return {
    notifications,
    unreadCount,
    markRead,
    markAllRead,
  };
}
