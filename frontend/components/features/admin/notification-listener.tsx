"use client";

import { useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { notificationsApi } from '@/services/notifications.api';
import { toast } from 'sonner';
import { UserPlus, Bell } from 'lucide-react';

export default function NotificationListener() {
  const queryClient = useQueryClient();
  const lastNotificationId = useRef<string | null>(null);

  const { data: notifications } = useQuery({
    queryKey: ['admin-notifications'],
    queryFn: notificationsApi.getAdminNotifications,
    refetchInterval: 10000, // Check every 10 seconds
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => notificationsApi.markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
    },
  });

  useEffect(() => {
    if (notifications && notifications.length > 0) {
      const latest = notifications[0];
      
      // If there's a new unread notification that we haven't shown yet
      if (!latest.isRead && latest.id !== lastNotificationId.current) {
        lastNotificationId.current = latest.id;
        
        const isBooking = latest.type === 'NEW_BOOKING';
        
        toast(latest.title, {
          description: latest.message,
          icon: isBooking 
            ? <Bell className="h-4 w-4 text-blue-600" />
            : <UserPlus className="h-4 w-4 text-orange-600" />,
          action: {
            label: "Đánh dấu đã đọc",
            onClick: () => markReadMutation.mutate(latest.id),
          },
          duration: 10000,
        });

        // Invalidate unread count
        queryClient.invalidateQueries({ queryKey: ['admin-notifications-count'] });
      }
    }
  }, [notifications, markReadMutation, queryClient]);

  return null; // This component doesn't render anything visible
}
