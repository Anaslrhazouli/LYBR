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

interface NotificationsResponse {
  notifications: Notification[];
  unreadCount: number;
}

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
        message: `Réservation confirmée pour ${data.studioName ?? 'votre studio'}`,
      };
    case 'booking_cancelled':
      return {
        title: 'Réservation annulée',
        message: `${data.artistName ?? 'Un artiste'} a annulé sa réservation`,
      };
    case 'review_received':
      return {
        title: 'Nouvel avis reçu',
        message: `${data.rating ? `${data.rating}★` : ''} ${data.studioName ? `pour ${data.studioName}` : ''}`,
      };
    case 'payout_processed':
      return {
        title: 'Virement effectué',
        message: `${data.amount ? `€${data.amount}` : ''} ont été virés sur votre compte`,
      };
    default:
      return {
        title: notification.title ?? 'Notification',
        message: notification.message ?? '',
      };
  }
}

function getNotificationIcon(type: string) {
  const normalized = type?.toLowerCase() ?? '';
  const size = 18;
  switch (normalized) {
    case 'booking_request':
      return { icon: <CalendarPlus size={size} color={colors.dark} />, bg: `${colors.accent}26` };
    case 'booking_confirmed':
      return { icon: <CircleCheck size={size} color={colors.success} />, bg: `${colors.success}26` };
    case 'booking_cancelled':
      return { icon: <CircleXmark size={size} color={colors.error} />, bg: `${colors.error}26` };
    case 'review_received':
      return { icon: <Star size={size} color={colors.warning} />, bg: `${colors.warning}26` };
    case 'payout_processed':
      return { icon: <CircleCheck size={size} color={colors.success} />, bg: `${colors.success}26` };
    default:
      return { icon: <Bell size={size} color={colors.muted} />, bg: `${colors.muted}15` };
  }
}

function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (minutes < 1) return 'maintenant';
  if (minutes < 60) return `${minutes}min`;
  if (hours < 24) return `${hours}h`;
  if (days < 7) return `${days}j`;
  return date.toLocaleDateString('fr-FR', { month: 'short', day: 'numeric' });
}

function NotificationItem({ notification, onPress }: { notification: Notification; onPress: () => void }) {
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
          {content.message ? (
            <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 13, color: `${colors.muted}CC`, marginTop: 2 }} numberOfLines={1}>
              {content.message}
            </Text>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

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

export default function HostNotificationsScreen() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['host-notifications'],
    queryFn: async () => {
      const response = await apiClient.get<NotificationsResponse>('/notifications');
      return response.data;
    },
    staleTime: 1000 * 30,
    refetchInterval: 1000 * 60,
  });

  const markAsReadMutation = useMutation({
    mutationFn: async (id: string) => { await apiClient.patch(`/notifications/${id}/read`); },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['host-notifications'] });
      queryClient.invalidateQueries({ queryKey: ['host-notification-unread-count'] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: async () => { await apiClient.patch('/notifications/read-all'); },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['host-notifications'] });
      queryClient.invalidateQueries({ queryKey: ['host-notification-unread-count'] });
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
    const nData = notification.data ?? {};
    const type = notification.type?.toLowerCase() ?? '';
    if (nData.bookingId && (type === 'booking_request' || type === 'booking_confirmed' || type === 'booking_cancelled')) {
      router.push(`/(host)/bookings/${nData.bookingId}`);
    } else if (nData.studioId && type === 'review_received') {
      router.push(`/(host)/my-studios/${nData.studioId}`);
    }
  };

  const notifications = data?.notifications ?? [];
  const unreadCount = data?.unreadCount ?? 0;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF' }} edges={['top']}>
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
              onPress={() => markAllMutation.mutate()}
              disabled={markAllMutation.isPending}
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
              <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 13, color: colors.accent, marginLeft: 6 }}>Tout lire</Text>
            </Pressable>
          )}
        </View>
      </View>

      {isLoading ? (
        <View style={{ paddingTop: 8 }}>
          {[1, 2, 3, 4, 5].map((i) => <NotificationSkeleton key={i} />)}
        </View>
      ) : isError ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 }}>
          <Text style={{ fontSize: 40, marginBottom: 16 }}>😕</Text>
          <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 18, color: colors.dark, textAlign: 'center' }}>Oups, une erreur</Text>
          <Pressable onPress={() => refetch()} style={({ pressed }) => ({ marginTop: 24, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 10, backgroundColor: pressed ? colors.dark : colors.primary })}>
            <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 14, color: '#FFFFFF' }}>Réessayer</Text>
          </Pressable>
        </View>
      ) : notifications.length === 0 ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 }}>
          <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: `${colors.muted}10`, justifyContent: 'center', alignItems: 'center', marginBottom: 20 }}>
            <Bell size={32} color={`${colors.muted}60`} />
          </View>
          <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 18, color: colors.dark, textAlign: 'center' }}>Aucune notification</Text>
          <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 14, color: colors.muted, textAlign: 'center', marginTop: 8, lineHeight: 20 }}>
            Vous serez notifié des nouvelles réservations et avis
          </Text>
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <NotificationItem
              notification={item}
              onPress={() => handleNotificationPress(item)}
            />
          )}
          ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: '#F5F5F5', marginLeft: 72 }} />}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 100 }}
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
