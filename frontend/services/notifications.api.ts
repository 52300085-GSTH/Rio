import api from './api';

export const notificationsApi = {
  getAdminNotifications: async () => {
    const response = await api.get('/notifications/admin');
    return response.data;
  },

  getUnreadCount: async () => {
    const response = await api.get('/notifications/admin/unread-count');
    return response.data;
  },

  markAsRead: async (id: string) => {
    const response = await api.patch(`/notifications/${id}/read`);
    return response.data;
  },
};
