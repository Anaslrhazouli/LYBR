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

const notificationIcons = {
  booking_request: <CalendarPlus className="w-5 h-5" />,
  booking_confirmed: <CheckCircle className="w-5 h-5" />,
  booking_cancelled: <CircleXmark className="w-5 h-5" />,
  review_received: <Star className="w-5 h-5" />,
  slot_reminder: <Clock className="w-5 h-5" />,
};

const notificationColors = {
  booking_request: 'bg-blue-100 text-blue-600',
  booking_confirmed: 'bg-green-100 text-green-600',
  booking_cancelled: 'bg-red-100 text-red-600',
  review_received: 'bg-yellow-100 text-yellow-600',
  slot_reminder: 'bg-purple-100 text-purple-600',
};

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
    } catch (e) {
      console.warn('Failed to parse notification data:', data);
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
   * - review_received: Go to studio page
   * - booking_confirmed: Go to bookings calendar with date
   * - booking_request: Go to bookings page (host)
   * - booking_cancelled: Go to bookings page
   */
  const handleNotificationClick = (notification) => {
    if (!notification.read) {
      markAsReadMutation.mutate(notification.id);
    }
    setIsOpen(false);

    // Parse notification data
    const notifData = notification.data || {};
    
    switch (notification.type) {
      case 'review_received':
        // Navigate to studio page
        if (notifData.studioId) {
          navigate(`/studios/${notifData.studioId}`);
        }
        break;
        
      case 'booking_confirmed':
        // Navigate to bookings calendar with the booking date
        if (notifData.bookingDate) {
          navigate(`/bookings?view=calendar&date=${notifData.bookingDate}`);
        } else {
          navigate('/bookings?view=calendar');
        }
        break;
        
      case 'booking_request':
        // Host: Go to bookings page to manage
        navigate('/bookings');
        break;
        
      case 'booking_cancelled':
        // Go to bookings page
        navigate('/bookings');
        break;
        
      default:
        // Default: go to bookings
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
        
        {/* Badge */}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-bold text-white bg-primary rounded-full">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-dark/10 overflow-hidden z-50"
          style={{ animation: 'fadeIn 150ms ease-out' }}
        >
          {/* Header */}
          <div className="px-4 py-3 bg-dark/5 border-b border-dark/10 flex items-center justify-between">
            <h3 className="font-semibold text-dark">{t('notifications.title')}</h3>
            {unreadCount > 0 && (
              <button
                onClick={() => markAllAsReadMutation.mutate()}
                className="text-xs text-primary hover:underline"
              >
                {t('notifications.markAllRead')}
              </button>
            )}
          </div>

          {/* Notifications List */}
          <div className="max-h-96 overflow-y-auto">
            {isLoading ? (
              <div className="p-8 text-center text-dark/50">
                <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-8 text-center text-dark/50">
                <Bell className="w-12 h-12 mx-auto mb-3 text-dark/20" />
                <p>{t('notifications.empty')}</p>
              </div>
            ) : (
              notifications.map((notification) => {
                const { title, message } = getTranslatedNotification(notification, t);
                return (
                  <div
                    key={notification.id}
                    onClick={() => handleNotificationClick(notification)}
                    className={`px-4 py-3 border-b border-dark/5 cursor-pointer transition-colors hover:bg-dark/5 ${
                      !notification.read ? 'bg-primary/5' : ''
                    }`}
                  >
                    <div className="flex gap-3">
                      {/* Icon */}
                      <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${notificationColors[notification.type] || 'bg-dark/10 text-dark'}`}>
                        {notificationIcons[notification.type] || notificationIcons.booking_request}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className={`text-sm ${!notification.read ? 'font-semibold text-dark' : 'text-dark/80'}`}>
                            {title}
                          </p>
                          {!notification.read && (
                            <span className="flex-shrink-0 w-2 h-2 mt-1.5 bg-primary rounded-full" />
                          )}
                        </div>
                        <p className="text-sm text-dark/60 truncate">{message}</p>
                        <p className="text-xs text-dark/40 mt-1">
                          {formatDistanceToNow(new Date(notification.createdAt), { 
                            addSuffix: true, 
                            locale: getDateLocale() 
                          })}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}

export default NotificationBell;
