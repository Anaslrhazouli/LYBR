# LYBR Artist Mobile App

_Documentation refresh: 2026-02-18_

## Recent Pushes (2026-02-18)
- `bb348f8` — Discover/Map UX and navigation behavior updates on mobile.
- `07f17ed` — authentication/user-state hardening.
- This file is legacy/historical; refer to current mobile docs for up-to-date implementation details.

## Overview

**LYBR Artist** is a React Native mobile application built with Expo that enables artists to discover recording studios, book sessions, manage their bookings, and handle payments directly from their phones. It mirrors the artist-facing features of the LYBR web platform.

**Target Users**: Artists (musicians, producers, content creators)  
**Platform**: iOS 13+ & Android 6.0+ (API level 23)  
**App Name**: LYBR Artist  
**Bundle ID**: `com.lybr.artist` (iOS & Android)

### 🚀 Current Status (January 2026)
**Phase 2 Complete, Phase 3 In Progress**

✅ **Implemented:**
- Full authentication flow (login, register, secure token storage)
- Studio discovery with search and filters
- Studio detail with equipment, reviews, availability slots
- **Full booking flow with Stripe payment integration**
  - Time slot selection (start/end hour pickers)
  - Price calculation with duration display
  - Stripe card payment with custom UI
  - Success animation and booking confirmation
  - Auto-navigation to bookings list
- Bookings management with price display
- Notifications with proper type handling (booking_request, booking_confirmed, booking_cancelled, review_received, slot_reminder)
- Profile management with change password (keyboard-aware modal)
- Language selection modal (FR/EN ready)
- LYBR LogoMark branding across all tab headers
- Pull-to-refresh, skeleton loading, error states

📝 **Pending:**
- Push notifications (Expo Push)
- Review creation flow
- Refund flow
- Full i18n implementation
- Offline support with MMKV

---

## Tech Stack

| Category | Technology | Version | Purpose |
|----------|------------|---------|---------|
| **Framework** | Expo (Managed) | SDK 52+ | React Native development platform |
| **Language** | TypeScript | 5.x | Type safety and better DX |
| **Navigation** | Expo Router | 4.x | File-based routing with deep linking |
| **State Management** | TanStack Query | 5.x | Server state, caching, sync |
| **Local State** | Zustand | 4.x | Client-side state (auth, UI) |
| **HTTP Client** | Axios | 1.x | API requests with interceptors |
| **Payments** | Stripe React Native | Latest | Card payments, Apple Pay, Google Pay |
| **Push Notifications** | Expo Notifications | Latest | Booking alerts, reminders |
| **Storage** | Expo SecureStore | Latest | Encrypted token storage |
| **Offline Cache** | MMKV | Latest | Fast key-value storage for offline data |
| **i18n** | i18next + react-i18next | Latest | French/English localization |
| **Date Handling** | date-fns | 3.x | Date formatting and manipulation |
| **Forms** | React Hook Form + Zod | Latest | Form validation |
| **UI Components** | Custom + Expo components | - | Design system implementation |

---

## Project Structure

```
LYBR-mobile/
├── app/                          # Expo Router screens (file-based routing)
│   ├── _layout.tsx               # Root layout (providers, auth gate)
│   ├── index.tsx                 # Entry redirect
│   ├── (auth)/                   # Auth screens (unauthenticated)
│   │   ├── _layout.tsx
│   │   ├── login.tsx
│   │   ├── register.tsx
│   │   └── forgot-password.tsx
│   ├── (tabs)/                   # Main tab navigation (authenticated)
│   │   ├── _layout.tsx           # Tab bar configuration
│   │   ├── discover/
│   │   │   ├── index.tsx         # Studio list with search/filters
│   │   │   └── [studioId].tsx    # Studio detail + booking
│   │   ├── bookings/
│   │   │   ├── index.tsx         # Bookings list/calendar
│   │   │   └── [bookingId].tsx   # Booking detail
│   │   ├── notifications/
│   │   │   └── index.tsx         # Notifications list
│   │   └── profile/
│   │       ├── index.tsx         # Profile view
│   │       ├── edit.tsx          # Edit profile
│   │       └── settings.tsx      # App settings
│   └── (modals)/                 # Modal screens
│       ├── booking-payment.tsx   # Payment flow modal
│       ├── review.tsx            # Write review modal
│       └── refund.tsx            # Request refund modal
├── src/
│   ├── features/                 # Feature slices (scalable architecture)
│   │   ├── auth/
│   │   │   ├── components/       # Auth-specific components
│   │   │   ├── hooks/            # useLogin, useRegister, etc.
│   │   │   └── api.ts            # Auth API calls
│   │   ├── studios/
│   │   │   ├── components/       # StudioCard, SearchFilters, etc.
│   │   │   ├── hooks/            # useStudios, useStudioDetail
│   │   │   └── api.ts            # Studios API calls
│   │   ├── bookings/
│   │   │   ├── components/       # BookingCard, TimeSlotPicker, etc.
│   │   │   ├── hooks/            # useBookings, useBookingDetail
│   │   │   └── api.ts            # Bookings API calls
│   │   ├── payments/
│   │   │   ├── components/       # PaymentSheet, ApplePayButton
│   │   │   ├── hooks/            # usePayment, useRefund
│   │   │   └── api.ts            # Payments API calls
│   │   ├── notifications/
│   │   │   ├── components/       # NotificationItem, etc.
│   │   │   ├── hooks/            # useNotifications, usePushToken
│   │   │   └── api.ts            # Notifications API calls
│   │   └── profile/
│   │       ├── components/       # ProfileHeader, SettingsMenu
│   │       ├── hooks/            # useProfile, useUpdateProfile
│   │       └── api.ts            # User API calls
│   ├── components/               # Shared/reusable components
│   │   ├── ui/                   # Design system primitives
│   │   │   ├── Button.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Select.tsx
│   │   │   ├── Modal.tsx
│   │   │   ├── Alert.tsx
│   │   │   ├── Badge.tsx
│   │   │   ├── Skeleton.tsx
│   │   │   ├── Avatar.tsx
│   │   │   └── index.ts
│   │   ├── icons/                # Icon components (Font Awesome)
│   │   │   └── index.tsx
│   │   ├── studio/               # Studio-related components
│   │   │   ├── StudioCard.tsx
│   │   │   ├── StudioSlots.tsx
│   │   │   ├── EquipmentDisplay.tsx
│   │   │   └── SearchFilters.tsx
│   │   ├── booking/              # Booking-related components
│   │   │   ├── BookingCard.tsx
│   │   │   ├── BookingCalendar.tsx
│   │   │   ├── TimeSlotPicker.tsx
│   │   │   └── BookingStatusBadge.tsx
│   │   ├── payment/              # Payment components
│   │   │   ├── PaymentSheet.tsx
│   │   │   ├── ApplePayButton.tsx
│   │   │   └── GooglePayButton.tsx
│   │   └── common/               # Shared components
│   │       ├── EmptyState.tsx
│   │       ├── ErrorBoundary.tsx
│   │       ├── LoadingScreen.tsx
│   │       ├── OfflineBanner.tsx
│   │       └── PullToRefresh.tsx
│   ├── hooks/                    # Shared/global hooks
│   │   ├── useOffline.ts         # Network detection
│   │   ├── useDebounce.ts        # Input debouncing
│   │   └── useRefreshOnFocus.ts  # Query refetch on screen focus
│   ├── services/                 # Core services (not feature-specific)
│   │   ├── api/
│   │   │   └── client.ts         # Axios instance with interceptors
│   │   ├── storage.ts            # SecureStore wrapper
│   │   ├── offline.ts            # MMKV offline cache
│   │   ├── push.ts               # Push notification setup
│   │   └── stripe.ts             # Stripe initialization
│   ├── stores/                   # Zustand stores
│   │   ├── authStore.ts          # Auth state
│   │   ├── uiStore.ts            # UI state (modals, toasts)
│   │   └── offlineStore.ts       # Offline queue state
│   ├── types/                    # TypeScript definitions
│   │   ├── api.ts                # API response types
│   │   ├── models.ts             # Domain models
│   │   ├── navigation.ts         # Route params
│   │   └── env.d.ts              # Environment variables
│   ├── utils/                    # Utility functions
│   │   ├── format.ts             # Date/price formatting
│   │   ├── validation.ts         # Zod schemas
│   │   └── constants.ts          # App constants
│   ├── i18n/                     # Internationalization
│   │   ├── index.ts              # i18n configuration
│   │   └── locales/
│   │       ├── fr.json           # French translations
│   │       └── en.json           # English translations
│   └── theme/                    # Design system tokens
│       ├── colors.ts
│       ├── typography.ts
│       ├── spacing.ts
│       └── index.ts
├── assets/                       # Static assets
│   ├── fonts/
│   │   ├── Satoshi-Regular.otf
│   │   ├── Satoshi-Medium.otf
│   │   ├── Satoshi-Bold.otf
│   │   └── KaushanScript-Regular.ttf
│   ├── images/
│   │   ├── logo.png
│   │   ├── splash.png
│   │   └── adaptive-icon.png
│   └── animations/               # Lottie animations (optional)
├── app.json                      # Expo configuration
├── eas.json                      # EAS Build configuration
├── babel.config.js
├── tsconfig.json
├── package.json
└── .env.example
```

---

## Navigation Architecture

### Bottom Tab Navigation

```
┌─────────────────────────────────────────────────────────────┐
│                        LYBR Artist                          │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│                     [Screen Content]                        │
│                                                             │
├─────────────┬─────────────┬─────────────┬─────────────────┤
│  🔍         │  📅         │  🔔         │  👤             │
│  Discover   │  Bookings   │  Notifs     │  Profile        │
└─────────────┴─────────────┴─────────────┴─────────────────┘
```

### Navigation Flow

```
App Launch
    │
    ▼
┌─────────────────┐
│  Splash Screen  │
└────────┬────────┘
         │
         ▼
    ┌────────────┐
    │ Auth Check │
    └─────┬──────┘
          │
    ┌─────┴─────┐
    │           │
    ▼           ▼
┌───────┐  ┌──────────┐
│ Login │  │ Main App │
│  or   │  │  (Tabs)  │
│Register│ └────┬─────┘
└───┬───┘       │
    │           ├──► Discover ──► Studio Detail ──► Booking Modal
    │           │
    │           ├──► Bookings ──► Booking Detail ──► Review/Refund Modal
    │           │
    │           ├──► Notifications (actionable)
    │           │
    └───────────┴──► Profile ──► Edit / Settings
```

### Deep Linking

| Path | Screen | Example |
|------|--------|---------|
| `/discover` | Discover tab | `lybr://discover` |
| `/discover/:studioId` | Studio detail | `lybr://discover/studio-123` |
| `/bookings` | Bookings tab | `lybr://bookings` |
| `/bookings/:bookingId` | Booking detail | `lybr://bookings/booking-456` |
| `/notifications` | Notifications tab | `lybr://notifications` |
| `/profile` | Profile tab | `lybr://profile` |

---

## Screen Breakdown

### 1. Authentication Screens

#### Login Screen
- Email & password inputs
- "Remember me" toggle
- Login button
- Link to Register
- Link to Forgot Password
- Social login (future: Google, Apple)

#### Register Screen
- Full name input
- Email input
- Password input (with strength indicator)
- Confirm password
- Role: **Artist only** (no host registration on mobile)
- Terms & conditions checkbox
- Register button

### 2. Discover Tab

#### Studio List (`/discover`)
- **Search bar** (sticky header)
- **Filter chips** (City, Price range, Equipment)
- **Pull-to-refresh**
- **Studio cards** (image, name, city, price, rating, available slots badge)
- **Empty state** when no results
- **Skeleton loading** (3-4 placeholder cards)

#### Studio Detail (`/discover/:studioId`)
- **Image carousel** (swipeable, pinch-to-zoom)
- **Studio info** (name, description, address, price/hour)
- **Host info** (avatar, name, member since)
- **Equipment section** (grouped by category)
- **Available slots** (grouped by date, scrollable)
- **Reviews section** (average rating, recent reviews)
- **"Book Now" FAB** → Opens booking modal

### 3. Bookings Tab

#### Bookings List (`/bookings`)
- **View toggle**: List / Calendar
- **Status filter chips** (All, Pending, Confirmed, Cancelled)
- **Booking cards** with:
  - Studio thumbnail
  - Studio name
  - Date & time
  - Status badge
  - Price
  - Action buttons (context-dependent)

#### Booking Detail (`/bookings/:bookingId`)
- Full booking information
- Studio details (mini card)
- Session date/time
- Payment info (amount, status)
- Actions:
  - **Pending**: Wait for confirmation
  - **Confirmed**: Cancel/Refund (if before session), View directions
  - **Completed**: Write review
  - **Cancelled/Refunded**: View history

### 4. Notifications Tab

#### Notifications List (`/notifications`)
- **Mark all as read** button
- **Notification items**:
  - Icon (type-specific)
  - Title & message
  - Time ago
  - Unread indicator (dot)
  - Tap action → Navigate to relevant screen
- **Notification types**:
  - `booking_confirmed` → Go to booking
  - `booking_cancelled` → Go to booking
  - `review_received` → Go to booking
  - `slot_reminder` → Go to booking

### 5. Profile Tab

#### Profile View (`/profile`)
- **Avatar** (with edit overlay)
- **User info** (name, email, role, member since)
- **Stats**: Total bookings, Reviews given
- **Menu items**:
  - Edit Profile
  - Change Password
  - Language (FR/EN toggle)
  - Notification Settings
  - Help & Support
  - Privacy Policy
  - Terms of Service
  - Logout

#### Edit Profile (`/profile/edit`)
- Avatar picker (camera/gallery)
- Name input
- Bio textarea
- Save button

---

## API Endpoints Used

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | Register new artist |
| POST | `/auth/login` | Login |
| GET | `/auth/me` | Get current user |

### Studios
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/studios` | List studios (with filters) |
| GET | `/studios/filters/options` | Get filter options |
| GET | `/studios/:id` | Studio detail with slots, reviews, equipment |

### Bookings
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/bookings` | Create booking (after payment) |
| GET | `/bookings` | List user's bookings (paginated) |
| GET | `/bookings/:id` | Booking detail |
| PATCH | `/bookings/:id/status` | Cancel booking (artist side) |

### Payments
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/payments/create-session` | Create payment intent |
| POST | `/payments/confirm-session` | Confirm payment & create booking |
| POST | `/payments/refund` | Request refund |

### Reviews
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/reviews` | Create review |
| GET | `/reviews/studio/:studioId` | Get studio reviews |
| GET | `/reviews/check/:bookingId` | Check if booking is reviewable |

### Users
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/users/profile` | Get current user profile |
| PATCH | `/users/profile` | Update profile |
| POST | `/users/change-password` | Change password |

### Notifications
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/notifications` | Get notifications (paginated) |
| PATCH | `/notifications/:id/read` | Mark as read |
| PATCH | `/notifications/read-all` | Mark all as read |
| POST | `/notifications/push-token` | Register push token |

---

## State Management

### Server State (TanStack Query)

```typescript
// Query keys structure
const queryKeys = {
  studios: {
    all: ['studios'],
    list: (filters) => ['studios', 'list', filters],
    detail: (id) => ['studios', 'detail', id],
    filters: ['studios', 'filters'],
  },
  bookings: {
    all: ['bookings'],
    list: (filters) => ['bookings', 'list', filters],
    detail: (id) => ['bookings', 'detail', id],
  },
  notifications: {
    all: ['notifications'],
    unreadCount: ['notifications', 'unread-count'],
  },
  user: {
    profile: ['user', 'profile'],
  },
};
```

### Client State (Zustand)

```typescript
// Auth Store
interface AuthState {
  token: string | null;
  user: User | null;
  status: 'idle' | 'loading' | 'authenticated';
  login: (token: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

// UI Store
interface UIState {
  isOffline: boolean;
  setOffline: (offline: boolean) => void;
  toast: ToastMessage | null;
  showToast: (message: ToastMessage) => void;
}
```

---

## Authentication Flow

```
┌─────────────────────────────────────────────────────────────┐
│                     App Startup                             │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
              ┌─────────────────────────┐
              │  Check SecureStore for  │
              │        token            │
              └───────────┬─────────────┘
                          │
            ┌─────────────┴─────────────┐
            │                           │
            ▼                           ▼
     ┌─────────────┐            ┌─────────────┐
     │  No Token   │            │ Token Found │
     └──────┬──────┘            └──────┬──────┘
            │                          │
            ▼                          ▼
     ┌─────────────┐            ┌─────────────┐
     │ Show Login  │            │ GET /auth/me│
     └─────────────┘            └──────┬──────┘
                                       │
                          ┌────────────┴────────────┐
                          │                         │
                          ▼                         ▼
                   ┌─────────────┐          ┌─────────────┐
                   │   Success   │          │   Failed    │
                   │ (Valid JWT) │          │ (Expired)   │
                   └──────┬──────┘          └──────┬──────┘
                          │                        │
                          ▼                        ▼
                   ┌─────────────┐          ┌─────────────┐
                   │  Main App   │          │ Clear Token │
                   │   (Tabs)    │          │ Show Login  │
                   └─────────────┘          └─────────────┘
```

### Token Storage

```typescript
// src/services/storage.ts
import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'auth_token';
const USER_KEY = 'auth_user';

export const storage = {
  async setToken(token: string) {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  },
  
  async getToken() {
    return SecureStore.getItemAsync(TOKEN_KEY);
  },
  
  async removeToken() {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  },
  
  async setUser(user: User) {
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
  },
  
  async getUser(): Promise<User | null> {
    const data = await SecureStore.getItemAsync(USER_KEY);
    return data ? JSON.parse(data) : null;
  },
};
```

---

## Payment Integration

### Stripe Setup

```typescript
// src/services/api/payments.ts
import { initStripe, useStripe } from '@stripe/stripe-react-native';

// Initialize on app start
export const initializeStripe = async () => {
  await initStripe({
    publishableKey: process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY,
    merchantIdentifier: 'merchant.com.lybr.artist', // For Apple Pay
    urlScheme: 'lybr', // For return URL
  });
};
```

### Payment Flow

```
┌─────────────────────────────────────────────────────────────┐
│              User selects time slot                         │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
              ┌─────────────────────────┐
              │  POST /payments/        │
              │  create-session         │
              │  (slotId, start, end)   │
              └───────────┬─────────────┘
                          │
                          ▼
              ┌─────────────────────────┐
              │  Receive clientSecret   │
              │  & paymentIntentId      │
              └───────────┬─────────────┘
                          │
            ┌─────────────┴─────────────┐
            │                           │
            ▼                           ▼
     ┌─────────────┐            ┌─────────────┐
     │ Apple Pay / │            │ Card Input  │
     │ Google Pay  │            │   Sheet     │
     └──────┬──────┘            └──────┬──────┘
            │                          │
            └────────────┬─────────────┘
                         │
                         ▼
              ┌─────────────────────────┐
              │  Stripe SDK confirms    │
              │  payment                │
              └───────────┬─────────────┘
                          │
                          ▼
              ┌─────────────────────────┐
              │  POST /payments/        │
              │  confirm-session        │
              │  (paymentIntentId)      │
              └───────────┬─────────────┘
                          │
                          ▼
              ┌─────────────────────────┐
              │  Booking Created!       │
              │  Navigate to bookings   │
              └─────────────────────────┘
```

### Apple Pay / Google Pay

```typescript
// src/hooks/usePayment.ts
import { useStripe } from '@stripe/stripe-react-native';

export function usePayment() {
  const { initPaymentSheet, presentPaymentSheet, isApplePaySupported } = useStripe();

  const handlePayment = async (clientSecret: string, amount: number) => {
    // Initialize payment sheet with Apple Pay / Google Pay
    const { error: initError } = await initPaymentSheet({
      paymentIntentClientSecret: clientSecret,
      merchantDisplayName: 'LYBR Artist',
      applePay: {
        merchantCountryCode: 'FR',
      },
      googlePay: {
        merchantCountryCode: 'FR',
        currencyCode: 'EUR',
        testEnv: __DEV__,
      },
      defaultBillingDetails: {
        name: user?.fullName,
        email: user?.email,
      },
    });

    if (initError) throw initError;

    // Present payment sheet (shows Apple Pay, Google Pay, or Card)
    const { error: paymentError } = await presentPaymentSheet();
    
    if (paymentError) throw paymentError;
    
    return { success: true };
  };

  return { handlePayment, isApplePaySupported };
}
```

---

## Push Notifications

### Setup

```typescript
// src/services/notifications.ts
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { apiClient } from './api/client';

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export async function registerForPushNotifications() {
  if (!Device.isDevice) {
    console.log('Push notifications require a physical device');
    return null;
  }

  // Check permissions
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  
  if (finalStatus !== 'granted') {
    return null;
  }

  // Get Expo push token
  const token = await Notifications.getExpoPushTokenAsync({
    projectId: process.env.EXPO_PUBLIC_PROJECT_ID,
  });

  // Register token with backend
  await apiClient.post('/notifications/push-token', {
    token: token.data,
    platform: Platform.OS,
  });

  // Android channel setup
  if (Platform.OS === 'android') {
    Notifications.setNotificationChannelAsync('bookings', {
      name: 'Booking Updates',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
    });
  }

  return token.data;
}
```

### Notification Types & Actions

| Type | Title | Action on Tap |
|------|-------|---------------|
| `booking_confirmed` | Booking Confirmed! | Navigate to booking detail |
| `booking_cancelled` | Booking Cancelled | Navigate to booking detail |
| `review_received` | New Review | Navigate to booking |
| `session_reminder` | Session Tomorrow | Navigate to booking detail |
| `payment_received` | Payment Confirmed | Navigate to booking |

---

## Offline Support

### Caching Strategy

```typescript
// src/services/offline.ts
import { MMKV } from 'react-native-mmkv';

const storage = new MMKV();

const CACHE_KEYS = {
  STUDIOS: 'cache:studios',
  BOOKINGS: 'cache:bookings',
  USER: 'cache:user',
};

const CACHE_TTL = 1000 * 60 * 60; // 1 hour

export const offlineCache = {
  setStudios(studios: Studio[]) {
    storage.set(CACHE_KEYS.STUDIOS, JSON.stringify({
      data: studios,
      timestamp: Date.now(),
    }));
  },

  getStudios(): Studio[] | null {
    const cached = storage.getString(CACHE_KEYS.STUDIOS);
    if (!cached) return null;
    
    const { data, timestamp } = JSON.parse(cached);
    if (Date.now() - timestamp > CACHE_TTL) return null;
    
    return data;
  },

  setBookings(bookings: Booking[]) {
    storage.set(CACHE_KEYS.BOOKINGS, JSON.stringify({
      data: bookings,
      timestamp: Date.now(),
    }));
  },

  getBookings(): Booking[] | null {
    const cached = storage.getString(CACHE_KEYS.BOOKINGS);
    if (!cached) return null;
    
    const { data, timestamp } = JSON.parse(cached);
    if (Date.now() - timestamp > CACHE_TTL) return null;
    
    return data;
  },

  clearAll() {
    Object.values(CACHE_KEYS).forEach(key => storage.delete(key));
  },
};
```

### Network Detection

```typescript
// src/hooks/useOffline.ts
import NetInfo from '@react-native-community/netinfo';
import { useEffect } from 'react';
import { useUIStore } from '../stores/uiStore';

export function useOfflineDetection() {
  const setOffline = useUIStore((s) => s.setOffline);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setOffline(!state.isConnected);
    });

    return unsubscribe;
  }, []);
}
```

### Offline UI Banner

```typescript
// src/components/common/OfflineBanner.tsx
export function OfflineBanner() {
  const isOffline = useUIStore((s) => s.isOffline);

  if (!isOffline) return null;

  return (
    <View className="bg-warning px-4 py-2 flex-row items-center justify-center">
      <WifiOff className="w-4 h-4 text-white mr-2" />
      <Text className="text-white text-sm font-medium">
        You're offline. Showing cached data.
      </Text>
    </View>
  );
}
```

---

## Design System

### Colors

```typescript
// src/theme/colors.ts
export const colors = {
  // Primary palette
  primary: '#FB350E',      // Red accent (CTAs, highlights)
  dark: '#29235C',         // Purple dark (text, headers)
  light: '#F2F4F5',        // Light background
  
  // Semantic colors
  success: '#22C55E',      // Green (confirmed)
  warning: '#F59E0B',      // Amber (pending)
  error: '#EF4444',        // Red (cancelled, errors)
  info: '#3B82F6',         // Blue (info, links)
  
  // Neutrals
  ink: '#29235C',          // Primary text
  muted: '#6B7280',        // Secondary text
  subtle: '#9CA3AF',       // Placeholder, disabled
  border: '#E5E7EB',       // Borders
  surface: '#FFFFFF',      // Card backgrounds
  background: '#F9FAFB',   // Page background
  
  // Transparent variants
  primaryAlpha: {
    10: 'rgba(251, 53, 14, 0.1)',
    20: 'rgba(251, 53, 14, 0.2)',
  },
  darkAlpha: {
    5: 'rgba(41, 35, 92, 0.05)',
    10: 'rgba(41, 35, 92, 0.1)',
  },
};
```

### Typography

```typescript
// src/theme/typography.ts
export const typography = {
  fonts: {
    sans: 'Satoshi',        // Body text
    display: 'KaushanScript', // Display/brand text
  },
  
  sizes: {
    xs: 12,
    sm: 14,
    base: 16,
    lg: 18,
    xl: 20,
    '2xl': 24,
    '3xl': 30,
    '4xl': 36,
  },
  
  weights: {
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },
  
  lineHeights: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.75,
  },
};
```

### Spacing

```typescript
// src/theme/spacing.ts
export const spacing = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
};

export const borderRadius = {
  none: 0,
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  '2xl': 24,
  full: 9999,
};
```

### Component Styling (NativeWind)

```typescript
// tailwind.config.js
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: '#FB350E',
        dark: '#29235C',
        light: '#F2F4F5',
        ink: '#29235C',
        muted: '#6B7280',
        surface: '#FFFFFF',
      },
      fontFamily: {
        sans: ['Satoshi'],
        display: ['KaushanScript'],
      },
    },
  },
};
```

---

## Image Handling

### Mobile-Optimized Sizes

| Use Case | Size | Format |
|----------|------|--------|
| Thumbnail (list) | 200x150 | WebP |
| Card | 400x300 | WebP |
| Detail carousel | 800x600 | WebP |
| Full screen | 1200x900 | WebP |

### Image Component

```typescript
// src/components/common/OptimizedImage.tsx
import { Image } from 'expo-image';

interface OptimizedImageProps {
  src: string;
  size: 'thumbnail' | 'card' | 'detail' | 'full';
  alt: string;
  style?: any;
}

const SIZE_SUFFIXES = {
  thumbnail: '_thumb',
  card: '_card',
  detail: '_detail',
  full: '',
};

export function OptimizedImage({ src, size, alt, style }: OptimizedImageProps) {
  // Transform MinIO URL to include size suffix
  const optimizedSrc = src.replace(/(\.[^.]+)$/, `${SIZE_SUFFIXES[size]}$1`);

  return (
    <Image
      source={{ uri: optimizedSrc }}
      alt={alt}
      style={style}
      contentFit="cover"
      transition={200}
      placeholder={require('../../assets/images/placeholder.png')}
    />
  );
}
```

---

## Environment Configuration

### Environment Variables

```bash
# .env.example

# API
EXPO_PUBLIC_API_URL=http://localhost:3000

# Stripe
EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_xxx

# Expo
EXPO_PUBLIC_PROJECT_ID=your-expo-project-id

# Environment
EXPO_PUBLIC_ENV=development
```

### App Configuration

```json
// app.json
{
  "expo": {
    "name": "LYBR Artist",
    "slug": "lybr-artist",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/images/icon.png",
    "scheme": "lybr",
    "userInterfaceStyle": "light",
    "splash": {
      "image": "./assets/images/splash.png",
      "resizeMode": "contain",
      "backgroundColor": "#29235C"
    },
    "ios": {
      "supportsTablet": false,
      "bundleIdentifier": "com.lybr.artist",
      "infoPlist": {
        "NSCameraUsageDescription": "LYBR needs camera access to take profile photos",
        "NSPhotoLibraryUsageDescription": "LYBR needs photo library access to select profile photos"
      }
    },
    "android": {
      "adaptiveIcon": {
        "foregroundImage": "./assets/images/adaptive-icon.png",
        "backgroundColor": "#29235C"
      },
      "package": "com.lybr.artist",
      "permissions": [
        "CAMERA",
        "READ_EXTERNAL_STORAGE"
      ]
    },
    "plugins": [
      "expo-router",
      "expo-secure-store",
      [
        "expo-notifications",
        {
          "icon": "./assets/images/notification-icon.png",
          "color": "#FB350E"
        }
      ],
      [
        "@stripe/stripe-react-native",
        {
          "merchantIdentifier": "merchant.com.lybr.artist",
          "enableGooglePay": true
        }
      ]
    ]
  }
}
```

---

## Dependencies

### Core Dependencies

```json
{
  "dependencies": {
    "expo": "~55.0.0",
    "expo-router": "~4.0.0",
    "react": "19.2.0",
    "react-native": "0.83.x",
    
    "expo-secure-store": "~14.0.0",
    "expo-notifications": "~0.29.0",
    "expo-image": "~2.0.0",
    "expo-font": "~13.0.0",
    "expo-status-bar": "~2.0.0",
    
    "@stripe/stripe-react-native": "~0.40.0",
    "@tanstack/react-query": "^5.0.0",
    "axios": "^1.7.0",
    "zustand": "^5.0.0",
    "react-native-mmkv": "^3.0.0",
    "@react-native-community/netinfo": "^11.0.0",
    
    "i18next": "^23.0.0",
    "react-i18next": "^14.0.0",
    "date-fns": "^3.0.0",
    
    "nativewind": "^4.0.0",
    "react-hook-form": "^7.50.0",
    "zod": "^3.22.0",
    "@hookform/resolvers": "^3.3.0",
    
    "@fortawesome/fontawesome-svg-core": "^6.5.0",
    "@fortawesome/free-solid-svg-icons": "^6.5.0",
    "@fortawesome/react-native-fontawesome": "^0.3.0",
    "react-native-svg": "^15.0.0"
  },
  "devDependencies": {
    "@types/react": "~18.3.0",
    "typescript": "^5.3.0",
    "tailwindcss": "^3.4.0",
    "prettier": "^3.2.0"
  }
}
```

---

## Development Workflow

### Initial Setup

```bash
# 1. Create Expo project
npx create-expo-app@latest LYBR-mobile --template tabs

# 2. Navigate to project
cd LYBR-mobile

# 3. Install dependencies
npm install

# 4. Install additional packages
npx expo install expo-secure-store expo-notifications expo-image expo-font
npm install @stripe/stripe-react-native @tanstack/react-query axios zustand
npm install nativewind tailwindcss
npm install i18next react-i18next date-fns
npm install react-hook-form zod @hookform/resolvers
npm install react-native-mmkv @react-native-community/netinfo

# 5. Configure NativeWind
npx tailwindcss init

# 6. Start development
npx expo start
```

### Running the App

```bash
# Development (Expo Go - limited features)
npx expo start

# Development build (full features including Stripe)
npx expo run:ios
npx expo run:android

# Preview build (for testers)
eas build --profile preview --platform all
```

---

## Build & Deployment

### EAS Build Configuration

```json
// eas.json
{
  "cli": {
    "version": ">= 7.0.0"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": {
      "distribution": "internal",
      "ios": {
        "simulator": false
      }
    },
    "production": {
      "autoIncrement": true
    }
  },
  "submit": {
    "production": {
      "ios": {
        "appleId": "your@email.com",
        "ascAppId": "1234567890"
      },
      "android": {
        "serviceAccountKeyPath": "./google-service-account.json"
      }
    }
  }
}
```

### Build Commands

```bash
# Development build (with dev client)
eas build --profile development --platform all

# Preview build (internal testing)
eas build --profile preview --platform all

# Production build
eas build --profile production --platform all

# Submit to stores
eas submit --platform ios
eas submit --platform android
```

---

## Backend Requirements

### New/Modified Endpoints Needed

| Endpoint | Status | Description |
|----------|--------|-------------|
| `POST /notifications/push-token` | **NEW** | Register device push token |
| `GET /studios` | Existing | Add `?size=thumbnail` param for mobile |
| `GET /bookings/:id` | Existing | Works as-is |

### Push Token Model (Prisma)

```prisma
model PushToken {
  id        String   @id @default(cuid())
  userId    String
  token     String   @unique
  platform  String   // 'ios' | 'android'
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
}
```

---

## Performance Checklist

### Core Optimizations
- [x] **FlatList** for studio/booking lists
- [ ] **Image caching** with `expo-image` (blurhash placeholders, memory/disk cache)
- [ ] **Hermes engine** enabled in `app.json` (faster JS execution, smaller bundle)
- [ ] **Bundle analyzer** in CI pipeline (detect bloated dependencies)
- [x] **React Query** stale-while-revalidate for perceived performance
- [x] **Skeleton screens** instead of spinners for loading states

### Memory Management
- [ ] Unmount heavy components when navigating away
- [x] Use `useCallback`/`useMemo` for expensive computations (hooks order fixed)
- [ ] Limit image resolution based on device screen
- [ ] Clear offline cache on logout

### Network Optimization
- [x] Debounce search inputs
- [x] Paginate studio lists
- [ ] Compress images before upload (profile photos)
- [ ] Retry failed requests with exponential backoff

---

## Testing Strategy

### Unit Tests
- Component rendering tests
- Hook logic tests
- Utility function tests

### Integration Tests
- API service tests (mocked)
- Navigation flow tests
- Form submission tests

### E2E Tests (Detox)
- Full booking flow
- Payment flow (test mode)
- Authentication flow

---

## Future Enhancements (Phase 2+)

### QR Code System
- Generate QR code for confirmed bookings
- Host scans QR on arrival to check-in
- Track session start/end times

### Additional Features
- In-app chat with hosts
- Favorite studios
- Booking history export
- Calendar integration (Google/Apple Calendar)
- Studio recommendations based on history
- Social sharing (share studios)
- Biometric authentication (Face ID / Touch ID)

---

## Implementation Phases

### Phase 1: Foundation (Week 1-2) ✅ COMPLETED
- [x] Initialize Expo project
- [x] Set up folder structure
- [x] Configure TypeScript, NativeWind
- [x] Implement design system (colors, typography, spacing)
- [x] Create UI components (Button, Card, Input, Alert, Avatar, Badge, Skeleton, Logo)
- [x] Set up navigation (Expo Router tabs)
- [x] Implement auth flow (login/register screens)
- [x] Configure secure storage

### Phase 2: Core Features (Week 3-4) ✅ COMPLETED
- [x] Discover screen (studio list, search, filters)
- [x] Studio detail screen (equipment, reviews, slots)
- [x] Booking flow (time slot selection modal)
- [ ] Stripe payment integration (mobile) - Backend ready, mobile pending
- [x] Bookings list screen (with price display from `amount` field)
- [x] Booking detail screen

### Phase 3: Polish (Week 5-6) 🔄 IN PROGRESS
- [ ] Push notifications setup (Expo Push)
- [x] Notifications screen (with proper type handling: booking_request, booking_confirmed, etc.)
- [x] Profile screens (view, edit)
- [x] Change password modal (with KeyboardAvoidingView for better UX)
- [x] Language selection modal (French/English ready)
- [ ] Review modal
- [ ] Refund modal
- [ ] i18n full implementation
- [ ] Offline support with MMKV

### Phase 4: Testing & Launch (Week 7-8)
- [ ] Unit tests
- [ ] Integration tests
- [ ] E2E tests (Detox)
- [ ] Performance optimization
- [ ] App store assets (screenshots, descriptions)
- [ ] Beta testing (TestFlight / Internal track)
- [ ] Production release

---

## 🚀 Complete Roadmap: From First Line to App Store

This section provides a step-by-step guide covering the entire journey from project initialization to shipping the app on both stores.

### Step 1: Project Initialization
```bash
# Create the Expo project with TypeScript template
npx create-expo-app@latest LYBR-mobile --template tabs

# Navigate to project
cd LYBR-mobile

# Install core dependencies
npx expo install expo-secure-store expo-notifications expo-image expo-font expo-status-bar
npm install @stripe/stripe-react-native @tanstack/react-query axios zustand
npm install nativewind tailwindcss react-native-mmkv @react-native-community/netinfo
npm install i18next react-i18next date-fns
npm install react-hook-form zod @hookform/resolvers
npm install react-native-svg @fortawesome/react-native-fontawesome

# Initialize Tailwind for NativeWind
npx tailwindcss init
```

### Step 2: Configure Development Environment
1. **Set up environment variables** - Create `.env` with API URL, Stripe keys
2. **Configure `app.json`** - Bundle ID, splash screen, icons, permissions
3. **Set up `tsconfig.json`** - Path aliases (`@/` for `src/`)
4. **Configure NativeWind** - `tailwind.config.js` + `babel.config.js`
5. **Add custom fonts** - Satoshi + Kaushan Script in `assets/fonts/`

### Step 3: Create EAS Account & Project
```bash
# Install EAS CLI globally
npm install -g eas-cli

# Login to Expo account
eas login

# Initialize EAS for this project
eas init

# Configure build profiles
eas build:configure
```

### Step 4: Development Build (Required for Stripe)
```bash
# Create development build for iOS simulator
eas build --profile development --platform ios

# Create development build for Android emulator
eas build --profile development --platform android

# Install on device/simulator and start dev server
npx expo start --dev-client
```

### Step 5: Iterative Feature Development
1. **Build foundation** → Theme, UI components, navigation
2. **Implement auth** → Login, register, secure token storage
3. **Build Discover** → Studio list, filters, detail screen
4. **Add Payments** → Stripe integration, Apple Pay, Google Pay
5. **Build Bookings** → List, detail, calendar view
6. **Add Notifications** → Push setup, notification screen
7. **Build Profile** → View, edit, settings
8. **Add i18n** → French/English translations
9. **Add offline** → MMKV caching, network detection

### Step 6: Internal Testing (Alpha)
```bash
# Create preview build for internal testers
eas build --profile preview --platform all

# Share via QR code or direct link
# iOS: Install via Expo Go or TestFlight (internal)
# Android: Install APK directly or via Internal Testing track
```

### Step 7: App Store Preparation

#### iOS (App Store Connect)
1. **Create App ID** in Apple Developer Portal
2. **Configure capabilities**: Push Notifications, Apple Pay
3. **Create App Store Connect listing**:
   - App name: "LYBR Artist"
   - Subtitle: "Book Recording Studios"
   - Category: Music / Lifestyle
   - Screenshots (6.7", 6.5", 5.5" iPhone)
   - App preview video (optional)
   - Description, keywords, support URL
4. **Set up TestFlight** for beta testing

#### Android (Google Play Console)
1. **Create app** in Google Play Console
2. **Complete store listing**:
   - Title, short/full description
   - Screenshots, feature graphic
   - Category: Music & Audio
3. **Set up Internal Testing track**
4. **Create service account** for EAS Submit

### Step 8: Beta Testing (TestFlight + Internal Track)
```bash
# Build production version
eas build --profile production --platform all

# Submit to TestFlight (iOS)
eas submit --platform ios

# Submit to Internal Testing (Android)
eas submit --platform android
```

**Beta checklist:**
- [ ] Invite 10-20 beta testers (artists)
- [ ] Test full booking + payment flow
- [ ] Test push notifications
- [ ] Test offline mode
- [ ] Collect feedback via form
- [ ] Fix critical bugs
- [ ] Iterate 2-3 beta versions

### Step 9: Pre-Launch Checklist

#### Technical
- [ ] All critical bugs fixed
- [ ] Performance optimized (< 3s cold start)
- [ ] Crash-free rate > 99%
- [ ] Analytics/crash reporting enabled (Sentry/Crashlytics)
- [ ] API rate limiting handled gracefully
- [ ] Deep links tested

#### Legal & Compliance
- [ ] Privacy Policy URL live
- [ ] Terms of Service URL live
- [ ] GDPR compliance (data export, deletion)
- [ ] App Store age rating completed
- [ ] In-app payment disclosure (Stripe)

#### Marketing Assets
- [ ] App icon (1024x1024)
- [ ] Screenshots (all required sizes)
- [ ] Feature graphic (Android)
- [ ] App preview video (optional)
- [ ] Press kit ready

### Step 10: Production Release
```bash
# Final production build
eas build --profile production --platform all

# Submit to App Store Review
eas submit --platform ios --auto-submit

# Submit to Google Play Production
eas submit --platform android
```

**Post-submission:**
- **iOS**: Review takes 24-48 hours (first submission may take longer)
- **Android**: Review takes 1-7 days (varies)

### Step 11: Post-Launch Monitoring
1. **Monitor crash reports** (Sentry, Firebase Crashlytics)
2. **Track analytics** (Mixpanel, Amplitude, or Expo Analytics)
3. **Respond to reviews** within 24 hours
4. **Monitor API health** (error rates, latency)
5. **Prepare hotfix process** for critical bugs

### Step 12: Ongoing Maintenance
```bash
# Regular dependency updates
npx expo install --check

# Keep Expo SDK up to date
npx expo install expo@latest

# Regular builds for new OS versions
eas build --profile production --platform all
```

**Release cadence:**
- **Hotfixes**: Same day for critical bugs
- **Minor updates**: Every 2 weeks
- **Major features**: Monthly

---

## Quick Reference

### Start Development
```bash
cd LYBR-mobile
npm start
```

### API Base URL
- Development: `http://localhost:3000`
- Production: `https://api.lybr.fr`

### Key Files
- Navigation: `app/_layout.tsx`
- Auth: `src/stores/authStore.ts`
- API Client: `src/services/api/client.ts`
- Theme: `src/theme/index.ts`

### Design Tokens
- Primary: `#FB350E`
- Dark: `#29235C`
- Body Font: Satoshi
- Display Font: Kaushan Script
