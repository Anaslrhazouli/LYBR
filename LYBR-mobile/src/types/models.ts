// Domain models matching the backend API

export type UserRole = 'artist' | 'host' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatarUrl?: string;
  phone?: string;
  bio?: string;
  createdAt: string;
  updatedAt?: string;
}

// Address JSON object from backend
export interface StudioAddress {
  street?: string;
  city?: string;
  postalCode?: string;
  country?: string;
}

export interface Studio {
  id: string;
  name: string;
  description?: string;
  address?: StudioAddress;
  location?: { lat: number; lng: number };
  priceHour?: number;
  images?: string[];
  rating?: number;
  hostId: string;
  host?: User;
  slots?: Slot[];
  equipments?: Equipment[];
  reviews?: Review[];
  createdAt: string;
  // Computed fields from list query
  _count?: {
    slots?: number;
    reviews?: number;
  };
}

export interface Equipment {
  id: string;
  name: string;
  category?: string;
  quantity: number;
  studioId?: string;
}

export interface Slot {
  id: string;
  studioId?: string;
  start: string;
  end: string;
  isBooked: boolean;
  createdAt?: string;
}

export type BookingStatus = 'pending' | 'confirmed' | 'cancelled' | 'refunded';

export interface Booking {
  id: string;
  studioId: string;
  studio?: {
    name: string;
    address?: StudioAddress;
    location?: { lat: number; lng: number };
    images?: string[];
  };
  artistId: string;
  artist?: User;
  hostId: string;
  slotStart: string;
  slotEnd: string;
  totalPrice?: number;
  status: BookingStatus;
  paymentIntentId?: string;
  paymentStatus?: string;
  paymentHistory?: {
    events?: Array<{
      type: 'refund' | 'declined';
      cancelledBy?: 'host' | 'artist';
      percentage?: number;
      amount?: number;
      reason?: string;
      timestamp?: string;
    }>;
  };
  canReview?: boolean;
  review?: {
    id: string;
    rating: number;
    comment?: string;
  };
  createdAt: string;
  updatedAt?: string;
}

export interface Review {
  id: string;
  bookingId?: string;
  booking?: Booking;
  studioId: string;
  studio?: Studio;
  reviewerId: string;
  reviewer?: User;
  rating: number;
  comment?: string;
  createdAt: string;
}

export type NotificationType =
  | 'BOOKING_REQUEST'
  | 'BOOKING_CONFIRMED'
  | 'BOOKING_CANCELLED'
  | 'NEW_REVIEW'
  | 'REFUND_PROCESSED'
  | 'SLOT_REMINDER';

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, any>;
  isRead: boolean;
  createdAt: string;
}
