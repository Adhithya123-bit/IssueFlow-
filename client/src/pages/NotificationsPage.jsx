import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import {
  deleteNotification,
  fetchNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../api/notifications';

const formatTime = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function NotificationsPage() {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState('all'); // all | unread | read
  const [unreadCount, setUnreadCount] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(
    async (targetPage = 1, append = false) => {
      if (append) {
        setIsLoadingMore(true);
      } else {
        setIsLoading(true);
      }
      setError('');

      try {
        const isReadParam =
          filter === 'unread' ? false : filter === 'read' ? true : undefined;
        const data = await fetchNotifications({
          page: targetPage,
          limit: 15,
          isRead: isReadParam,
        });

        setNotifications((prev) =>
          append ? [...prev, ...data.notifications] : data.notifications
        );
        setUnreadCount(data.unreadCount);
        setPage(targetPage);
        setHasMore(Boolean(data.pagination?.hasMore));
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load notifications.');
      } finally {
        setIsLoading(false);
        setIsLoadingMore(false);
      }
    },
    [filter]
  );

  useEffect(() => {
    loadNotifications(1, false);
  }, [loadNotifications]);

  const handleOpenNotification = async (notification) => {
    if (!notification.isRead) {
      try {
        await markNotificationAsRead(notification._id);
        setNotifications((prev) =>
          prev.map((n) => (n._id === notification._id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch {
        // Proceed to issue even if mark read fails
      }
    }

    if (notification.issue?._id) {
      navigate(`/issues/${notification.issue._id}`);
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await markNotificationAsRead(id);
      setNotifications((prev) => {
        const updated = prev.map((n) => (n._id === id ? { ...n, isRead: true } : n));
        return filter === 'unread' ? updated.filter((n) => !n.isRead) : updated;
      });
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to mark notification as read.');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsAsRead();
      setNotifications((prev) =>
        filter === 'unread' ? [] : prev.map((n) => ({ ...n, isRead: true }))
      );
      setUnreadCount(0);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to mark all notifications as read.');
    }
  };

  const handleDelete = async (notification) => {
    try {
      await deleteNotification(notification._id);
      setNotifications((prev) => prev.filter((n) => n._id !== notification._id));
      if (!notification.isRead) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete notification.');
    }
  };

  return (
    <AppLayout>
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Notifications</h1>
            <p className="mt-1 text-sm text-slate-400">
              {unreadCount} unread notification{unreadCount === 1 ? '' : 's'}
            </p>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
            >
              Mark all as read
            </button>
          )}
        </div>

        <div className="mt-6 flex gap-2">
          {['all', 'unread', 'read'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                filter === tab
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
          >
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="mt-6 space-y-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-20 animate-pulse rounded-xl border border-slate-800 bg-slate-900/60"
              />
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center">
            <h2 className="text-base font-semibold text-white">No notifications</h2>
            <p className="mt-1 text-sm text-slate-400">
              {filter === 'unread'
                ? 'You have no unread notifications.'
                : 'Notifications about assignments, comments, and status updates will appear here.'}
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            {notifications.map((n) => (
              <div
                key={n._id}
                className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
                  n.isRead
                    ? 'border-slate-800 bg-slate-900'
                    : 'border-indigo-500/40 bg-indigo-500/10'
                }`}
              >
                <div
                  onClick={() => handleOpenNotification(n)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') handleOpenNotification(n);
                  }}
                  className="cursor-pointer"
                >
                  <p className={`text-sm ${n.isRead ? 'text-slate-300' : 'font-semibold text-white'}`}>
                    {n.message}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-slate-400">
                    {n.project?.name && <span>Project: {n.project.name}</span>}
                    <span>{formatTime(n.createdAt)}</span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3 text-xs">
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(n._id)}
                      className="font-medium text-indigo-400 hover:text-indigo-300"
                    >
                      Mark read
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(n)}
                    className="font-medium text-rose-400 hover:text-rose-300"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {hasMore && (
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={() => loadNotifications(page + 1, true)}
              disabled={isLoadingMore}
              className="btn-secondary"
            >
              {isLoadingMore ? 'Loading...' : 'Load more'}
            </button>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
