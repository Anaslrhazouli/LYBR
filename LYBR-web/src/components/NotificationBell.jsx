import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { formatDistanceToNow } from 'date-fns';
import { getDateLocale } from '../i18n';
import { apiClient } from '../lib/apiClient';
import {
  Bell,
  CalendarPlus,
  CheckCircle,
  CircleXmark,
  Star,
  Clock
} from './icons';

const notificationConfig = {
  booking_request: {
    icon: <CalendarPlus className="w-4.5 h-4.5" />,
    bg: 'bg-accent/15',
    text: 'text-charcoal',
  },
  booking_confirmed: {
    icon: <CheckCircle className="w-4.5 h-4.5" />,
    bg: 'bg-success/15',
    text: 'text-success',
  },
  booking_cancelled: {
    icon: <CircleXmark className="w-4.5 h-4.5" />,
    bg: 'bg-coral/15',
    text: 'text-coral',
  },
  review_received: {
    icon: <Star className="w-4.5 h-4.5" />,
    bg: 'bg-warning/15',
    text: 'text-warning',
  },
  slot_reminder: {
    icon: <Clock className="w-4.5 h-4.5" />,
    bg: 'bg-muted/15',
    text: 'text-muted',
  },
};

const defaultConfig = { icon: <Bell className="w-4.5 h-4.5" />, bg: 'bg-muted/10', text: 'text-muted' };

/**
 * Translate notification title and message using i18n
 * Backend stores translation keys, frontend translates them with data
 */
const getTranslatedNotification = (notification, t) => {
  const { type, title: rawTitle, message: rawMessage, data } = notification;

  // Parse data - handle string, object, or null
  let notifData = {};
  if (data) {
    try {
      notifData = typeof data === 'string' ? JSON.parse(data) : data;
    } catch {
      // Malformed notification data — use empty object
    }
  }

  // Check if this is a new notification with translation keys
  const isTranslationKey = rawTitle?.startsWith('notifications.');

  if (!isTranslationKey) {
    // Old notification with hardcoded text - return as-is
    return { title: rawTitle, message: rawMessage };
  }

  // Get translated title
  const title = t(`notifications.types.${type}.title`);

  // Get translated message (handle cancelled special case)
  let message;
  if (type === 'booking_cancelled' && notifData.cancelledBy) {
    message = t(`notifications.types.${type}.message_${notifData.cancelledBy}`, notifData);
  } else {
    message = t(`notifications.types.${type}.message`, notifData);
  }

  return { title, message };
};

export function NotificationBell() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const queryClient = useQueryClient();

  // Fetch notifications
  const { data, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const res = await apiClient.get('/notifications');
      return res.data;
    },
    refetchInterval: 30000, // Poll every 30 seconds
  });

  const notifications = data?.notifications || [];
  const unreadCount = data?.unreadCount || 0;

  // Mark as read mutation
  const markAsReadMutation = useMutation({
    mutationFn: (id) => apiClient.patch(`/notifications/${id}/read`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  // Mark all as read mutation
  const markAllAsReadMutation = useMutation({
    mutationFn: () => apiClient.patch('/notifications/read-all'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  /**
   * Handle notification click - navigate to relevant page
   */
  const handleNotificationClick = (notification) => {
    if (!notification.read) {
      markAsReadMutation.mutate(notification.id);
    }
    setIsOpen(false);

    const notifData = notification.data || {};

    switch (notification.type) {
      case 'review_received':
        if (notifData.studioId) {
          navigate(`/studios/${notifData.studioId}`);
        }
        break;
      case 'booking_confirmed':
        if (notifData.bookingDate) {
          navigate(`/bookings?view=calendar&date=${notifData.bookingDate}`);
        } else {
          navigate('/bookings?view=calendar');
        }
        break;
      case 'booking_request':
      case 'booking_cancelled':
      default:
        navigate('/bookings');
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-full hover:bg-dark/10 transition-colors"
        aria-label={t('notifications.title')}
      >
        <Bell className="w-6 h-6 text-dark" />

        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold text-charcoal bg-accent rounded-full ring-2 ring-surface">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div
          className="absolute right-0 mt-3 w-[22rem] bg-surface-raised rounded-2xl shadow-xl shadow-charcoal/10 border border-charcoal/8 overflow-hidden z-50 animate-fade-up"
        >
          {/* Header */}
          <div className="px-5 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <h3 className="font-semibold text-ink text-[15px]">{t('notifications.title')}</h3>
              {unreadCount > 0 && (
                <span className="text-[11px] font-bold text-charcoal bg-accent px-2 py-0.5 rounded-full">
                  {unreadCount}
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={() => markAllAsReadMutation.mutate()}
                className="text-xs font-medium text-muted hover:text-coral transition-colors"
              >
                {t('notifications.markAllRead')}
              </button>
            )}
          </div>

          {/* Divider */}
          <div className="h-px bg-charcoal/6 mx-5" />

          {/* Notifications List */}
          <div className="max-h-[26rem] overflow-y-auto py-2">
            {isLoading ? (
              <div className="p-10 flex flex-col items-center gap-3">
                <div className="w-5 h-5 border-2 border-coral border-t-transparent rounded-full animate-spin" />
              </div>
            ) : notifications.length === 0 ? (
              <div className="px-5 py-12 flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-charcoal/5 flex items-center justify-center">
                  <Bell className="w-6 h-6 text-muted/50" />
                </div>
                <p className="text-sm text-muted">{t('notifications.empty')}</p>
              </div>
            ) : (
              notifications.map((notification) => {
                const { title, message } = getTranslatedNotification(notification, t);
                const config = notificationConfig[notification.type] || defaultConfig;
                const isUnread = !notification.read;

                return (
                  <button
                    key={notification.id}
                    onClick={() => handleNotificationClick(notification)}
                    className={`w-full text-left px-5 py-3 transition-colors hover:bg-charcoal/4 group ${
                      isUnread ? 'bg-accent/5' : ''
                    }`}
                  >
                    <div className="flex gap-3.5">
                      {/* Icon */}
                      <div className={`flex-shrink-0 w-9 h-9 rounded-xl flex items-center justify-center ${config.bg} ${config.text}`}>
                        {config.icon}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className={`text-[13px] leading-snug ${isUnread ? 'font-semibold text-ink' : 'font-medium text-ink/70'}`}>
                            {title}
                          </p>
                          {isUnread && (
                            <span className="flex-shrink-0 w-1.5 h-1.5 bg-coral rounded-full" />
                          )}
                        </div>
                        <p className="text-xs text-muted truncate mt-0.5 leading-relaxed">{message}</p>
                        <p className="text-[11px] text-muted/60 mt-1">
                          {formatDistanceToNow(new Date(notification.createdAt), {
                            addSuffix: true,
                            locale: getDateLocale()
                          })}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
