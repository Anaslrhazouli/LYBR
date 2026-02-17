import { useState, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  Pressable,
  Dimensions,
  ActivityIndicator,
  FlatList,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { apiClient } from '../../../src/services/api/client';
import { colors } from '../../../src/theme';
import type { Studio, Slot, Review, Equipment } from '../../../src/types';
import { Button } from '../../../src/components/ui/Button';
import { Card } from '../../../src/components/ui/Card';
import { Badge } from '../../../src/components/ui/Badge';
import { Avatar } from '../../../src/components/ui/Avatar';
import { Skeleton } from '../../../src/components/ui/Skeleton';
import { ArrowLeft, Star, LocationDot, Clock, Check } from '../../../src/components/icons';
import { BookingModal } from '../../../src/components/BookingModal';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface StudioDetail extends Omit<Studio, 'host'> {
  host?: {
    id: string;
    name: string;
    avatarUrl?: string;
  };
  slots: Slot[];
  reviews: Review[];
  equipments: Equipment[];
  averageRating?: number;
  _count?: {
    reviews: number;
    slots: number;
  };
}

// Equipment categories for display
const EQUIPMENT_CATEGORIES: Record<string, string> = {
  microphone: 'Microphones',
  headphones: 'Casques',
  speakers: 'Moniteurs & Enceintes',
  mixer: 'Équipement de mixage',
  computer: 'Ordinateurs',
  software: 'Logiciels',
  instruments: 'Instruments',
  other: 'Autres équipements',
};

// Image Carousel Component
function ImageCarousel({ images }: { images: string[] }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  if (!images || images.length === 0) {
    return (
      <View style={{ height: 300, backgroundColor: colors.light, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ fontSize: 64 }}>🎵</Text>
      </View>
    );
  }

  const handleScroll = (event: any) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    setCurrentIndex(index);
  };

  return (
    <View style={{ height: 300 }}>
      <FlatList
        ref={flatListRef}
        data={images}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScroll}
        keyExtractor={(_, index) => index.toString()}
        renderItem={({ item }) => (
          <Image
            source={{ uri: item }}
            style={{ width: SCREEN_WIDTH, height: 300 }}
            resizeMode="cover"
          />
        )}
      />
      
      {/* Pagination Dots */}
      {images.length > 1 && (
        <View
          style={{
            position: 'absolute',
            bottom: 16,
            left: 0,
            right: 0,
            flexDirection: 'row',
            justifyContent: 'center',
            gap: 6,
          }}
        >
          {images.map((_, index) => (
            <View
              key={index}
              style={{
                width: currentIndex === index ? 20 : 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: currentIndex === index ? colors.primary : 'rgba(255,255,255,0.7)',
              }}
            />
          ))}
        </View>
      )}
    </View>
  );
}

// Section Header Component
function SectionHeader({ title }: { title: string }) {
  return (
    <Text
      style={{
        fontFamily: 'Satoshi-Bold',
        fontSize: 18,
        color: colors.dark,
        marginBottom: 12,
      }}
    >
      {title}
    </Text>
  );
}

// Star Rating Component
function StarRating({ rating, size = 16 }: { rating: number; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star key={star} size={size} color={star <= Math.round(rating) ? colors.warning : colors.muted} />
      ))}
    </View>
  );
}

// Review Card Component - Fixed to use reviewer field
function ReviewCard({ review }: { review: Review }) {
  const formattedDate = new Date(review.createdAt).toLocaleDateString('fr-FR', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  // Use reviewer field (from backend) instead of user
  const reviewerName = review.reviewer?.name ?? 'Artiste anonyme';
  const reviewerAvatar = review.reviewer?.avatarUrl;

  return (
    <Card padding="md" shadow style={{ marginBottom: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
        {reviewerAvatar ? (
          <Image
            source={{ uri: reviewerAvatar }}
            style={{ width: 40, height: 40, borderRadius: 20 }}
          />
        ) : (
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: `${colors.primary}15`,
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 16, color: colors.primary }}>
              {reviewerName.charAt(0).toUpperCase()}
            </Text>
          </View>
        )}
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 14, color: colors.dark }}>
            {reviewerName}
          </Text>
          <Text style={{ fontFamily: 'Satoshi-Regular', fontSize: 12, color: colors.muted }}>
            {formattedDate}
          </Text>
        </View>
        <StarRating rating={review.rating} size={14} />
      </View>
      {review.comment && (
        <Text style={{ fontFamily: 'Satoshi-Regular', fontSize: 14, color: colors.dark, lineHeight: 20 }}>
          {review.comment}
        </Text>
      )}
    </Card>
  );
}

// Slot Card Component - Entire card is clickable
function SlotCard({ slot, priceHour, onBook }: { slot: Slot; priceHour: number; onBook: () => void }) {
  const startDate = new Date(slot.start);
  const endDate = new Date(slot.end);
  const isBooked = slot.isBooked;

  const formattedDate = startDate.toLocaleDateString('fr-FR', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const formattedTimeStart = startDate.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const formattedTimeEnd = endDate.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const durationHours = Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60));
  const estimatedPrice = durationHours * priceHour;

  return (
    <Pressable
      onPress={onBook}
      disabled={isBooked}
    >
      {({ pressed }) => (
        <View
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 16,
            padding: 16,
            marginRight: 16,
            width: 180,
            borderWidth: 1.5,
            borderColor: pressed ? colors.primary : '#E8E8E8',
            opacity: isBooked ? 0.5 : 1,
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.08,
            shadowRadius: 8,
            elevation: 3,
          }}
        >
          {/* Date */}
          <Text style={{ 
            fontFamily: 'Satoshi-Bold', 
            fontSize: 14, 
            color: colors.dark,
            marginBottom: 12,
            textTransform: 'capitalize',
          }}>
            {formattedDate}
          </Text>
          
          {/* Time */}
          <View style={{ 
            flexDirection: 'row', 
            alignItems: 'center', 
            marginBottom: 14,
            gap: 6,
          }}>
            <Clock size={14} color={colors.primary} />
            <Text style={{ 
              fontFamily: 'Satoshi-Medium', 
              fontSize: 14, 
              color: colors.dark,
            }}>
              {formattedTimeStart} → {formattedTimeEnd}
            </Text>
          </View>
          
          {/* Duration and Price */}
          <View style={{ 
            flexDirection: 'row', 
            alignItems: 'center', 
            justifyContent: 'space-between',
          }}>
            <View style={{ 
              backgroundColor: `${colors.info}15`, 
              paddingHorizontal: 10, 
              paddingVertical: 5, 
              borderRadius: 8,
            }}>
              <Text style={{ 
                fontFamily: 'Satoshi-Bold', 
                fontSize: 12, 
                color: colors.info,
              }}>
                {durationHours}h
              </Text>
            </View>
            <Text style={{ 
              fontFamily: 'Satoshi-Bold', 
              fontSize: 16, 
              color: colors.primary,
            }}>
              ~€{estimatedPrice}
            </Text>
          </View>
          
          {/* Booked indicator */}
          {isBooked && (
            <View style={{ 
              position: 'absolute', 
              top: 8, 
              right: 8, 
              backgroundColor: `${colors.muted}20`, 
              paddingHorizontal: 8, 
              paddingVertical: 4, 
              borderRadius: 6,
            }}>
              <Text style={{ 
                fontFamily: 'Satoshi-Medium', 
                fontSize: 10, 
                color: colors.muted,
              }}>
                Réservé
              </Text>
            </View>
          )}
        </View>
      )}
    </Pressable>
  );
}

export default function StudioDetailScreen() {
  const { studioId } = useLocalSearchParams<{ studioId: string }>();
  const router = useRouter();
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [isBookingModalVisible, setIsBookingModalVisible] = useState(false);
  const [showAllReviews, setShowAllReviews] = useState(false);

  // Fetch studio details
  const { data: studio, isLoading, isError, refetch } = useQuery({
    queryKey: ['studio', studioId],
    queryFn: async () => {
      const response = await apiClient.get<StudioDetail>(`/studios/${studioId}`);
      return response.data;
    },
    enabled: !!studioId,
  });

  // Group equipment by category - MUST be before conditional returns
  const groupedEquipment = useMemo(() => {
    if (!studio?.equipments) return {};
    return studio.equipments.reduce((acc, eq) => {
      const category = eq.category || 'other';
      if (!acc[category]) acc[category] = [];
      acc[category].push(eq);
      return acc;
    }, {} as Record<string, Equipment[]>);
  }, [studio?.equipments]);

  // Calculate available slots - MUST be before conditional returns
  const availableSlots = useMemo(() => {
    return (studio?.slots ?? []).filter(s => !s.isBooked);
  }, [studio?.slots]);

  // Calculate review stats - MUST be before conditional returns
  const reviewCount = studio?._count?.reviews ?? studio?.reviews?.length ?? 0;
  const avgRating = useMemo(() => {
    if (!studio?.reviews || studio.reviews.length === 0) return 0;
    return studio.reviews.reduce((sum, r) => sum + r.rating, 0) / studio.reviews.length;
  }, [studio?.reviews]);

  const handleBookSlot = (slot: Slot) => {
    setSelectedSlot(slot);
    setIsBookingModalVisible(true);
  };

  const handleBookingSuccess = (bookingId: string) => {
    // Refetch studio data to update slot availability
    refetch();
  };

  if (isLoading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <Skeleton width="100%" height={300} borderRadius={0} />
        <View style={{ padding: 20 }}>
          <Skeleton width="70%" height={28} borderRadius={4} />
          <Skeleton width="40%" height={20} borderRadius={4} style={{ marginTop: 8 }} />
          <Skeleton width="100%" height={80} borderRadius={8} style={{ marginTop: 24 }} />
          <Skeleton width="100%" height={120} borderRadius={8} style={{ marginTop: 16 }} />
        </View>
      </SafeAreaView>
    );
  }

  if (isError || !studio) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <View style={{ padding: 20 }}>
          <Pressable onPress={() => router.back()} style={{ padding: 8, marginLeft: -8 }}>
            <ArrowLeft size={24} color={colors.dark} />
          </Pressable>
        </View>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 }}>
          <Text style={{ fontSize: 48, marginBottom: 16 }}>😕</Text>
          <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 18, color: colors.dark, textAlign: 'center' }}>
            Studio introuvable
          </Text>
          <Button variant="primary" onPress={() => router.back()} style={{ marginTop: 24 }}>
            Retour
          </Button>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['bottom']}>
      <StatusBar barStyle="light-content" />
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Image Carousel */}
        <View>
          <ImageCarousel images={studio.images ?? []} />

          {/* Back Button Overlay */}
          <Pressable
            onPress={() => router.back()}
            style={{
              position: 'absolute',
              top: 50,
              left: 20,
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: 'rgba(255,255,255,0.9)',
              justifyContent: 'center',
              alignItems: 'center',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.15,
              shadowRadius: 4,
              elevation: 3,
            }}
          >
            <ArrowLeft size={20} color={colors.dark} />
          </Pressable>
        </View>

        {/* Content */}
        <View style={{ padding: 20 }}>
          {/* Title & Price */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1, marginRight: 16 }}>
              <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 24, color: colors.dark }}>
                {studio.name}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
                <LocationDot size={16} color={colors.muted} />
                <Text style={{ fontFamily: 'Satoshi-Regular', fontSize: 14, color: colors.muted, marginLeft: 6 }}>
                  {studio.address?.city ?? 'Lieu non défini'}
                </Text>
              </View>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 28, color: colors.primary }}>
                €{studio.priceHour ?? 0}
              </Text>
              <Text style={{ fontFamily: 'Satoshi-Regular', fontSize: 14, color: colors.muted }}>
                par heure
              </Text>
            </View>
          </View>

          {/* Rating */}
          {reviewCount > 0 && (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16 }}>
              <StarRating rating={avgRating} />
              <Text style={{ fontFamily: 'Satoshi-Medium', fontSize: 14, color: colors.dark, marginLeft: 8 }}>
                {avgRating.toFixed(1)}
              </Text>
              <Text style={{ fontFamily: 'Satoshi-Regular', fontSize: 14, color: colors.muted, marginLeft: 4 }}>
                ({reviewCount} {reviewCount === 1 ? 'avis' : 'avis'})
              </Text>
            </View>
          )}

          {/* Host Info */}
          {studio.host && (
            <Card padding="md" shadow style={{ marginTop: 24 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                {studio.host.avatarUrl ? (
                  <Image
                    source={{ uri: studio.host.avatarUrl }}
                    style={{ width: 48, height: 48, borderRadius: 24 }}
                  />
                ) : (
                  <View
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 24,
                      backgroundColor: `${colors.primary}15`,
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 20, color: colors.primary }}>
                      {studio.host.name?.charAt(0)?.toUpperCase() ?? 'H'}
                    </Text>
                  </View>
                )}
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={{ fontFamily: 'Satoshi-Regular', fontSize: 12, color: colors.muted }}>
                    Hébergé par
                  </Text>
                  <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 16, color: colors.dark }}>
                    {studio.host.name}
                  </Text>
                </View>
              </View>
            </Card>
          )}

          {/* Description */}
          {studio.description && (
            <View style={{ marginTop: 24 }}>
              <SectionHeader title="À propos de ce studio" />
              <Text style={{ fontFamily: 'Satoshi-Regular', fontSize: 14, color: colors.dark, lineHeight: 22 }}>
                {studio.description}
              </Text>
            </View>
          )}

          {/* Equipment */}
          {Object.keys(groupedEquipment).length > 0 && (
            <View style={{ marginTop: 24 }}>
              <SectionHeader title="Équipements" />
              {Object.entries(groupedEquipment).map(([category, items]) => (
                <View key={category} style={{ marginBottom: 16 }}>
                  <Text
                    style={{
                      fontFamily: 'Satoshi-Medium',
                      fontSize: 14,
                      color: colors.muted,
                      marginBottom: 8,
                    }}
                  >
                    {EQUIPMENT_CATEGORIES[category] ?? category}
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {items.map((eq) => (
                      <View
                        key={eq.id}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          backgroundColor: colors.light,
                          paddingHorizontal: 12,
                          paddingVertical: 8,
                          borderRadius: 8,
                        }}
                      >
                        <Check size={14} color={colors.success} />
                        <Text
                          style={{
                            fontFamily: 'Satoshi-Regular',
                            fontSize: 13,
                            color: colors.dark,
                            marginLeft: 6,
                          }}
                        >
                          {eq.name}
                          {eq.quantity > 1 && ` (${eq.quantity})`}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Available Slots */}
          {studio.slots && studio.slots.length > 0 && (
            <View style={{ marginTop: 32 }}>
              <SectionHeader title="Créneaux disponibles" />
              <Text style={{ fontFamily: 'Satoshi-Regular', fontSize: 13, color: colors.muted, marginBottom: 16 }}>
                Sélectionnez un créneau pour réserver
              </Text>
              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false} 
                style={{ marginHorizontal: -20, paddingVertical: 4 }}
                contentContainerStyle={{ paddingHorizontal: 20, paddingRight: 40 }}
              >
                {studio.slots.filter(s => !s.isBooked).map((slot) => (
                  <SlotCard key={slot.id} slot={slot} priceHour={studio.priceHour ?? 0} onBook={() => handleBookSlot(slot)} />
                ))}
              </ScrollView>
            </View>
          )}

          {/* Reviews */}
          {studio.reviews && studio.reviews.length > 0 && (
            <View style={{ marginTop: 24, marginBottom: 140 }}>
              <SectionHeader title={`Avis (${reviewCount})`} />
              {(showAllReviews ? studio.reviews : studio.reviews.slice(0, 4)).map((review) => (
                <ReviewCard key={review.id} review={review} />
              ))}
              {reviewCount > 4 && !showAllReviews && (
                <Pressable
                  onPress={() => setShowAllReviews(true)}
                  style={{
                    marginTop: 8,
                    paddingVertical: 12,
                    alignItems: 'center',
                    backgroundColor: `${colors.dark}08`,
                    borderRadius: 12,
                  }}
                >
                  <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 14, color: colors.dark }}>
                    Voir les {reviewCount - 4} autres avis
                  </Text>
                </Pressable>
              )}
              {showAllReviews && reviewCount > 4 && (
                <Pressable
                  onPress={() => setShowAllReviews(false)}
                  style={{
                    marginTop: 8,
                    paddingVertical: 12,
                    alignItems: 'center',
                    backgroundColor: `${colors.dark}08`,
                    borderRadius: 12,
                  }}
                >
                  <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 14, color: colors.dark }}>
                    Voir moins
                  </Text>
                </Pressable>
              )}
            </View>
          )}

          {/* Extra bottom padding for fixed CTA */}
          {(!studio.reviews || studio.reviews.length === 0) && (
            <View style={{ height: 140 }} />
          )}
        </View>
      </ScrollView>

      {/* Fixed Bottom CTA */}
      <View
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          backgroundColor: colors.surface,
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: 34,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <View>
          <Text style={{ fontFamily: 'Satoshi-Bold', fontSize: 20, color: colors.dark }}>
            €{studio.priceHour ?? 0}
            <Text style={{ fontFamily: 'Satoshi-Regular', fontSize: 14, color: colors.muted }}> /heure</Text>
          </Text>
          {availableSlots.length > 0 && (
            <Text style={{ fontFamily: 'Satoshi-Regular', fontSize: 12, color: colors.success }}>
              {availableSlots.length} {availableSlots.length === 1 ? 'créneau disponible' : 'créneaux disponibles'}
            </Text>
          )}
        </View>
        <Button
          variant="accent"
          size="lg"
          disabled={availableSlots.length === 0}
          onPress={() => setIsBookingModalVisible(true)}
        >
          Réserver
        </Button>
      </View>

      {/* Booking Modal */}
      <BookingModal
        visible={isBookingModalVisible}
        slot={selectedSlot}
        studio={studio as Studio}
        availableSlots={availableSlots}
        onClose={() => {
          setIsBookingModalVisible(false);
          setSelectedSlot(null);
        }}
        onSlotChange={(slot) => setSelectedSlot(slot)}
        onSuccess={handleBookingSuccess}
      />
    </SafeAreaView>
  );
}
