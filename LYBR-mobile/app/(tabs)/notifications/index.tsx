import { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../../src/services/api/client';
import { colors } from '../../../src/theme';
import type { Notification } from '../../../src/types';
import { Skeleton } from '../../../src/components/ui/Skeleton';
import { 
  CalendarPlus, 
  CircleCheck, 
  CircleXmark, 
  Star, 
  Bell,
  Clock,
  CheckDouble,
} from '../../../src/components/icons';

// Response type from backend
interface NotificationsResponse {
  notifications: Notification[];
  unreadCount: number;
}

// Generate French notification text
function getNotificationContent(notification: Notification): { title: string; message: string } {
  const data = notification.data ?? {};
  const type = notification.type?.toLowerCase() ?? '';
  
  switch (type) {
    case 'booking_request':
      return {
        title: 'Nouvelle demande',
        message: `${data.artistName ?? 'Un artiste'} veut réserver ${data.studioName ?? 'votre studio'}`,
      };
    case 'booking_confirmed':
      return {
        title: 'Réservation confirmée',
        message: `${data.studioName ?? 'Le studio'} est réservé`,
      };
    case 'booking_cancelled':
      return {
        title: 'Réservation annulée',
        message: `${data.studioName ?? 'Le studio'} a été annulé`,
      };
    case 'review_received':
      return {
        title: 'Nouvel avis',
        message: `${data.rating ? `${data.rating}★` : ''} sur ${data.studioName ?? 'votre studio'}`,
      };
    case 'slot_reminder':
      return {
        title: 'Rappel',
        message: `Session à ${data.studioName ?? 'le studio'} bientôt`,
      };
    default:
      return { 
        title: notification.title ?? 'Notification', 
        message: notification.message ?? '' 
      };
  }
}

// Get icon for notification type (matching web design)
function getNotificationIcon(type: string) {
  const normalizedType = type?.toLowerCase() ?? '';
  const iconSize = 18;

  switch (normalizedType) {
    case 'booking_request':
      return { icon: <CalendarPlus size={iconSize} color={colors.dark} />, bg: `${colors.accent}26` };
    case 'booking_confirmed':
      return { icon: <CircleCheck size={iconSize} color={colors.success} />, bg: `${colors.success}26` };
    case 'booking_cancelled':
      return { icon: <CircleXmark size={iconSize} color={colors.error} />, bg: `${colors.error}26` };
    case 'review_received':
      return { icon: <Star size={iconSize} color={colors.warning} />, bg: `${colors.warning}26` };
    case 'slot_reminder':
      return { icon: <Clock size={iconSize} color={colors.muted} />, bg: `${colors.muted}26` };
    default:
      return { icon: <Bell size={iconSize} color={colors.muted} />, bg: `${colors.muted}15` };
  }
}

function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / (1000 * 60));
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  if (minutes < 1) return 'maintenant';
  if (minutes < 60) return `${minutes}min`;
  if (hours < 24) return `${hours}h`;
  if (days < 7) return `${days}j`;
  return date.toLocaleDateString('fr-FR', { month: 'short', day: 'numeric' });
}

// Minimal Notification Item
function NotificationItem({
  notification,
  onPress,
}: {
  notification: Notification;
  onPress: () => void;
}) {
  const content = getNotificationContent(notification);
  const { icon, bg } = getNotificationIcon(notification.type);
  const isUnread = !notification.read;

  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 20, backgroundColor: isUnread ? `${colors.accent}0D` : 'transparent' }}>
        <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: bg, justifyContent: 'center', alignItems: 'center' }}>
          {icon}
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <Text style={{ fontFamily: isUnread ? 'Satoshi-Bold' : 'Satoshi-Medium', fontSize: 14, color: isUnread ? colors.dark : `${colors.dark}B3`, flex: 1 }} numberOfLines={1}>
                {content.title}
              </Text>
              {isUnread && (
                <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.error, marginLeft: 6 }} />
              )}
            </View>
            <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 11, color: `${colors.muted}99`, marginLeft: 8 }}>
              {formatTimeAgo(new Date(notification.createdAt))}
            </Text>
          </View>
          {content.message && (
            <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 13, color: `${colors.muted}CC`, marginTop: 2 }} numberOfLines={1}>
              {content.message}
            </Text>
          )}
        </View>
      </View>
    </Pressable>
  );
}

// Skeleton loader
function NotificationSkeleton() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 20 }}>
      <Skeleton width={40} height={40} borderRadius={14} />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Skeleton width="60%" height={14} borderRadius={4} />
        <Skeleton width="80%" height={12} borderRadius={4} style={{ marginTop: 6 }} />
      </View>
    </View>
  );
}

export default function NotificationsScreen() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const response = await apiClient.get<NotificationsResponse>('/notifications');
      return response.data;
    },
    staleTime: 1000 * 30,
    refetchInterval: 1000 * 60,
  });

  const markAsReadMutation = useMutation({
    mutationFn: async (notificationId: string) => {
      await apiClient.patch(`/notifications/${notificationId}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notification-unread-count'] });
    },
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      await apiClient.patch('/notifications/read-all');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notification-unread-count'] });
    },
  });

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleNotificationPress = (notification: Notification) => {
    if (!notification.read) {
      markAsReadMutation.mutate(notification.id);
    }
    const data = notification.data ?? {};
    const type = notification.type?.toLowerCase() ?? '';
    if (data.bookingId && (type === 'booking_confirmed' || type === 'booking_cancelled' || type === 'slot_reminder')) {
      router.push(`/(tabs)/bookings/${data.bookingId}`);
    }
  };

  const notifications = data?.notifications ?? [];
  const unreadCount = data?.unreadCount ?? 0;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF' }} edges={['top']}>
      {/* Header */}
      <View style={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ fontFamily: 'Poppins-SemiBold', fontSize: 24, color: colors.dark }}>Notifications</Text>
            {unreadCount > 0 && (
              <View style={{ backgroundColor: colors.accent, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 2, marginLeft: 10 }}>
                <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 11, color: colors.dark }}>{unreadCount}</Text>
              </View>
            )}
          </View>
          
          {unreadCount > 0 && (
            <Pressable 
              onPress={() => markAllAsReadMutation.mutate()} 
              disabled={markAllAsReadMutation.isPending}
              style={({ pressed }) => ({ 
                flexDirection: 'row', 
                alignItems: 'center', 
                paddingHorizontal: 12, 
                paddingVertical: 8, 
                borderRadius: 8,
                backgroundColor: pressed ? '#F5F5F5' : 'transparent',
              })}
            >
              <CheckDouble size={16} color={colors.accent} />
              <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 13, color: colors.accent, marginLeft: 6 }}>
                Tout lire
              </Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Content */}
      {isLoading ? (
        <View style={{ paddingTop: 8 }}>
          <NotificationSkeleton />
          <NotificationSkeleton />
          <NotificationSkeleton />
          <NotificationSkeleton />
          <NotificationSkeleton />
        </View>
      ) : isError ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 }}>
          <Text style={{ fontSize: 40, marginBottom: 16 }}>😕</Text>
          <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 18, color: colors.dark, textAlign: 'center' }}>
            Oups, une erreur
          </Text>
          <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 14, color: colors.muted, textAlign: 'center', marginTop: 8 }}>
            Impossible de charger les notifications
          </Text>
          <Pressable onPress={() => refetch()} style={({ pressed }) => ({ marginTop: 24, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 10, backgroundColor: pressed ? colors.dark : colors.primary })}>
            <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 14, color: '#FFFFFF' }}>Réessayer</Text>
          </Pressable>
        </View>
      ) : notifications.length === 0 ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 }}>
          <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: `${colors.muted}10`, justifyContent: 'center', alignItems: 'center', marginBottom: 20 }}>
            <Bell size={32} color={`${colors.muted}60`} />
          </View>
          <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 18, color: colors.dark, textAlign: 'center' }}>
            Aucune notification
          </Text>
          <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 14, color: colors.muted, textAlign: 'center', marginTop: 8, lineHeight: 20 }}>
            Vous recevrez des notifications pour vos réservations et avis
          </Text>
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <NotificationItem notification={item} onPress={() => handleNotificationPress(item)} />
          )}
          ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: '#F5F5F5', marginLeft: 72 }} />}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 90 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
        />
      )}
    </SafeAreaView>
  );
}
