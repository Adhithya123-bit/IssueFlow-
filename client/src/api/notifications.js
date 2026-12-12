import apiClient from './client';

export const fetchNotifications = async ({ page = 1, limit = 15, isRead } = {}) => {
  const params = { page, limit };
  if (isRead === true || isRead === false) {
    params.isRead = String(isRead);
  }
  const { data } = await apiClient.get('/notifications', { params });
  return data;
};

export const fetchUnreadCount = async () => {
  const { data } = await apiClient.get('/notifications/unread-count');
  return data.unreadCount;
};

export const markNotificationAsRead = async (notificationId) => {
  const { data } = await apiClient.patch(`/notifications/${notificationId}/read`);
  return data.notification;
};

export const markAllNotificationsAsRead = async () => {
  const { data } = await apiClient.patch('/notifications/read-all');
  return data;
};

export const deleteNotification = async (notificationId) => {
  const { data } = await apiClient.delete(`/notifications/${notificationId}`);
  return data;
};
