# LYBR Artist Mobile App

_Documentation refresh: 2026-02-23_

## Recent Pushes (2026-02-23)
- **Color system migration** — replaced all hardcoded hex values across every host and artist screen with centralized theme tokens from `src/theme/colors.ts`. Where screens used raw strings like `'#29235C'` or `'#FB350E'`, they now reference `colors.dark`, `colors.primary`, `colors.surface`, etc. This makes future theme changes a single-file edit and ensures visual consistency across the entire app.
- **Skeleton loading states** — added shimmer placeholder components to the Discover screen, Bookings list, and host My Studios list. Users now see structured loading indicators (rectangles, circles matching the eventual layout) instead of blank screens during data fetches. This significantly improves perceived performance and reduces visual jarring on slow connections.
- **Refund card redesign** — the refund/cancellation info cards on both the artist booking detail (`(tabs)/bookings/[bookingId]`) and host booking detail (`(host)/bookings/[bookingId]`) pages were completely redesigned. The old approach used a simple left-border accent. The new design uses a tinted full-background card (10% opacity of the scenario color), a circular icon container (20% opacity background), the title in the scenario's accent color, and clear descriptive subtitle text. Each cancellation scenario (declined by host, cancelled by host, cancelled by artist) has its own messaging and color.
- **Host booking enhancements** — the host bookings list screen now includes richer inline cards showing payment information and expanded filter options. The host booking detail page gained a full payment breakdown section showing the total amount, the 15% platform commission, and the host's 85% earnings.

## Recent Pushes (2026-02-20)
- **Complete Host view** — new `(host)` Expo Router group with 5-tab `HostTabBar`. Screens: My Studios (list/detail/create), Add Slots (calendar + modal time picker), Bookings (list + approve/decline + detail), Notifications, Profile/Edit.
- **Role-based routing post-login**: `login.tsx` now redirects `host` → `/(host)/my-studios`, `artist` → `/(tabs)/discover`. Cold start handled in `app/index.tsx`.
- **`(host)/_layout.tsx` guard**: redirects non-hosts back to `/(tabs)/discover`, unauthenticated users to login.
- **Modal time picker**: replaced `position: absolute` dropdown in Add Slots with a proper React Native `Modal` bottom sheet (fixes ScrollView clipping).

## Overview

**LYBR** is a React Native mobile application built with Expo that serves both **artists** and **hosts**. Artists discover recording studios, book sessions, manage bookings and payments. Hosts manage their studios, availability slots, and incoming booking requests — all from their phones.

**Target Users**: Artists (musicians, producers, content creators) + Hosts (studio owners)
**Platform**: iOS 13+ & Android 6.0+ (API level 23)
**App Name**: LYBR Artist
**Bundle ID**: `com.lybr.artist` (iOS & Android)

### 🚀 Current Status (February 2026)
**Phase 3 Complete + Host View Shipped**

✅ **Implemented:**
- Full authentication flow (login, register, onboarding carousel, secure token storage)
- Studio discovery with featured carousel, search, and filters (city, equipment)
- Studio detail with image carousel, equipment display, reviews, availability slots
- **Full booking flow with Stripe Checkout integration**
  - Time slot selection (start/end hour pickers)
  - Price calculation with duration display
  - Stripe Checkout via WebBrowser (Expo Go compatible)
  - Success animation and booking confirmation
  - Auto-navigation to bookings list
- **Modern Bookings management**
  - Featured "Prochaine session" card with countdown
  - Compact booking cards with date, time, price, status
  - Time tabs (Toutes, À venir, Passées)
  - Status filter dropdown (Confirmées, Confirmées & notées, Remboursées, Toutes)
- **Booking detail page**
  - Hero image with studio info
  - Session timeline (check-in/out, duration)
  - Host contact info (name, email)
  - Action buttons: Review, Refund, See Location, Add to Calendar
- **Review modal** with 5-star rating, comment, success animation
- **Refund modal** with tiered refund policy (90%/75%/50% based on hours until session)
- **Calendar integration** (expo-calendar) - Add bookings to device calendar
- **Maps integration** - Open location in Apple Maps/Google Maps
- Notifications with proper type handling (booking_request, booking_confirmed, booking_cancelled, review_received, slot_reminder)
- Profile management with stats (sessions, rating, reviews count)
- Change password modal (keyboard-aware)
- Language selection modal (FR/EN ready)
- LYBR LogoMark branding across all tab headers
- Pull-to-refresh, skeleton loading, error states
- **Host view** — complete separate tab navigation for hosts:
  - `My Studios`: list with stats, delete, manage; detail with slots/bookings; 4-step create/edit form (info → address → images via Supabase → equipment by category)
  - `Add Slots`: month calendar, Modal-based 30-min interval time pickers, slot list with delete
  - `Bookings`: filter tabs (all/pending/confirmed/cancelled), approve/decline inline, detail page with payment breakdown
  - `Notifications`: identical pattern to artist, adds `payout_processed` type
  - `Profile`: host stats (studios, earnings, confirmed bookings), same edit flow
- **Role-based routing**: login dispatches `host` → `/(host)/my-studios`, `artist` → `/(tabs)/discover`
- **Unified color system**: all screens use centralized theme tokens from `src/theme/colors.ts` instead of hardcoded hex values
- **Skeleton loading**: shimmer placeholders on Discover, Bookings, and host My Studios screens
- **Redesigned refund cards**: tinted background cards with contextual colors and clear messaging per cancellation scenario
- **Host payment breakdown**: booking detail shows total / commission (15%) / earnings (85%)

📝 **Pending:**
- Push notifications setup (Expo Push token registration)
- Full i18n implementation (translations files)
- Offline support with MMKV caching
- Image picker for avatar upload

---

## Tech Stack

| Category | Technology | Version | Purpose |
|----------|------------|---------|---------|
| **Framework** | Expo (Managed) | SDK 54 | React Native development platform |
| **Language** | TypeScript | 5.9 | Type safety and better DX |
| **Navigation** | Expo Router | 6.x | File-based routing with deep linking |
| **State Management** | TanStack Query | 5.x | Server state, caching, sync |
| **Local State** | Zustand | 5.x | Client-side state (auth, UI) |
| **HTTP Client** | Axios | 1.x | API requests with interceptors |
| **Payments** | Stripe Checkout | via WebBrowser | Card payments (Expo Go compatible) |
| **Calendar** | expo-calendar | 14.x | Add sessions to device calendar |
| **Browser** | expo-web-browser | 15.x | Stripe Checkout redirect flow |
| **Push Notifications** | Expo Notifications | 0.32 | Booking alerts, reminders |
| **Storage** | Expo SecureStore | 15.x | Encrypted token storage |
| **Offline Cache** | react-native-mmkv | 4.x | Fast key-value storage (planned) |
| **i18n** | i18next + react-i18next | Latest | French/English localization (planned) |
| **Date Handling** | date-fns | 4.x | Date formatting and manipulation |
| **Forms** | React Hook Form + Zod | 7.x / 4.x | Form validation |
| **Animations** | react-native-reanimated | 4.x | Smooth UI animations |
| **Icons** | Font Awesome | 7.x | Centralized icon system |
| **Styling** | NativeWind + TailwindCSS | 4.x | Utility-first styling |

---

## Project Structure

```
LYBR-mobile/
├── app/                          # Expo Router screens (file-based routing)
│   ├── _layout.tsx               # Root layout (providers, fonts, auth gate)
│   ├── index.tsx                 # Entry redirect → role-based (host/artist) or onboarding
│   ├── (auth)/                   # Auth screens (unauthenticated)
│   │   ├── _layout.tsx           # Stack navigator
│   │   ├── onboarding.tsx        # 3-page carousel onboarding
│   │   ├── login.tsx             # Login → role-based redirect (host/artist)
│   │   └── register.tsx          # Register form (artist role only)
│   ├── (tabs)/                   # Artist tab navigation
│   │   ├── _layout.tsx           # Tab bar + CustomTabBar
│   │   ├── discover/
│   │   │   ├── _layout.tsx       # Stack for discover flow
│   │   │   ├── index.tsx         # Studio list with carousel + search + filters
│   │   │   └── [studioId].tsx    # Studio detail + BookingModal
│   │   ├── bookings/
│   │   │   ├── _layout.tsx       # Stack for bookings flow
│   │   │   ├── index.tsx         # Bookings list with featured card + filters
│   │   │   └── [bookingId].tsx   # Booking detail + Review/Refund modals
│   │   ├── notifications/
│   │   │   ├── _layout.tsx
│   │   │   └── index.tsx         # Notifications list with mark all read
│   │   └── profile/
│   │       ├── _layout.tsx
│   │       ├── index.tsx         # Profile view with stats + settings menu
│   │       └── edit.tsx          # Edit profile form
│   └── (host)/                   # Host tab navigation (role-guarded)
│       ├── _layout.tsx           # Role guard + HostTabBar (5 tabs)
│       ├── my-studios/
│       │   ├── _layout.tsx       # Stack: index, create, [studioId]
│       │   ├── index.tsx         # Studio list with stats, delete, manage
│       │   ├── create.tsx        # 4-step create/edit form
│       │   └── [studioId].tsx    # Studio detail + inline slot/booking mgmt
│       ├── add-slots/
│       │   ├── _layout.tsx
│       │   └── index.tsx         # Calendar + Modal time pickers + slot list
│       ├── bookings/
│       │   ├── _layout.tsx       # Stack: index, [bookingId]
│       │   ├── index.tsx         # Bookings list with filter tabs + approve/decline
│       │   └── [bookingId].tsx   # Booking detail + payment breakdown + actions
│       ├── notifications/
│       │   ├── _layout.tsx
│       │   └── index.tsx         # Host notifications (incl. payout_processed)
│       └── profile/
│           ├── _layout.tsx
│           ├── index.tsx         # Host profile with studio/earnings stats
│           └── edit.tsx          # Edit profile (name, email, phone, bio, avatar)
├── src/
│   ├── components/               # Shared/reusable components
│   │   ├── ui/                   # Design system primitives
│   │   │   ├── Alert.tsx         # Error/success alerts
│   │   │   ├── Avatar.tsx        # User avatar with fallback initials
│   │   │   ├── Badge.tsx         # Status badges (variant-based)
│   │   │   ├── Button.tsx        # Primary/secondary/accent buttons
│   │   │   ├── Card.tsx          # Container cards with shadows
│   │   │   ├── Input.tsx         # Form inputs
│   │   │   ├── Logo.tsx          # Logo and LogoMark components
│   │   │   ├── Skeleton.tsx      # Loading skeletons
│   │   │   └── index.ts          # Barrel export
│   │   ├── icons/                # Centralized icon system
│   │   │   └── index.tsx         # All Font Awesome icons with flex fix
│   │   ├── BookingModal.tsx      # Full booking + payment flow (3 steps)
│   │   ├── ReviewModal.tsx       # 5-star rating modal with animation
│   │   └── RefundModal.tsx       # Tiered refund policy modal
│   ├── services/                 # Core services
│   │   ├── api/
│   │   │   └── client.ts         # Axios instance with auth interceptors
│   │   └── storage.ts            # SecureStore wrapper (token, user)
│   ├── stores/                   # Zustand stores
│   │   ├── authStore.ts          # Auth state (token, user, status)
│   │   ├── uiStore.ts            # UI state (offline, toast)
│   │   └── index.ts              # Barrel export
│   ├── types/                    # TypeScript definitions
│   │   ├── api.ts                # API response types
│   │   ├── models.ts             # Domain models (User, Studio, Booking, etc.)
│   │   ├── env.d.ts              # Environment variables
│   │   └── index.ts              # Barrel export
│   └── theme/                    # Design system tokens
│       ├── colors.ts             # Color palette
│       ├── typography.ts         # Font families & sizes
│       ├── spacing.ts            # Spacing scale
│       └── index.ts              # Barrel export
├── assets/                       # Static assets
│   ├── fonts/
│   │   ├── Satoshi-Regular.otf
│   │   ├── Satoshi-Medium.otf
│   │   ├── Satoshi-Bold.otf
│   │   └── KaushanScript-Regular.ttf
│   └── Logo.png                  # App icon
├── app.json                      # Expo configuration
├── babel.config.js
├── tailwind.config.js            # NativeWind/Tailwind config
├── tsconfig.json
├── global.css                    # Global styles
└── package.json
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
│  Découvrir  │ Réservations│  Notifs     │  Profil         │
└─────────────┴─────────────┴─────────────┴─────────────────┘
```

### Navigation Flow

```
App Launch
    │
    ▼
┌─────────────────┐
│  Splash Screen  │ (Logo + ActivityIndicator)
│  (Dark Purple)  │
└────────┬────────┘
         │
         ▼
    ┌────────────┐
    │ Auth Check │ (SecureStore token validation)
    └─────┬──────┘
          │
    ┌─────┴─────┐
    │           │
    ▼           ▼
┌───────────┐  ┌──────────┐
│ Onboarding│  │ Main App │
│ (3 pages) │  │  (Tabs)  │
└─────┬─────┘  └────┬─────┘
      │             │
      ▼             ├──► Discover ──► Studio Detail ──► BookingModal
┌─────────┐         │
│ Login / │         ├──► Bookings ──► Booking Detail ──► Review/Refund
│ Register│         │
└─────────┘         ├──► Notifications
                    │
                    └──► Profile ──► Edit Profile
```

---

## Screen Breakdown

### 1. Authentication Screens

#### Onboarding Screen (`onboarding.tsx`)
- 3-page carousel with animated transitions
- Full-screen background images
- Gradient overlay for text readability
- Progress dots indicator
- "Continuer" / "Commencer" buttons
- Direct links to Login/Register on final page

#### Login Screen (`login.tsx`)
- Email & password inputs with validation (Zod)
- "Me souvenir" toggle (Remember me)
- Password visibility toggle (eye icon)
- Login button with loading state
- Link to Register
- Link to Forgot Password (placeholder)
- Form validation with error messages

#### Register Screen (`register.tsx`)
- Full name, email, password inputs
- Password visibility toggle
- Role: **Artist only** (hardcoded)
- Zod validation (min 2 chars name, valid email, min 8 chars password)
- Register button with loading state
- Link to Login

### 2. Discover Tab

#### Studio List (`discover/index.tsx`)
- **Header**: LogoMark + "Découvrir" title
- **Search bar** with filter button
- **Featured carousel**: Horizontal scroll of top studios (square cards)
  - Studio image with gradient overlay
  - Available slots badge (green)
  - Rating badge (star + number)
  - Studio name + city
  - Price per hour
- **All studios list**: Vertical scroll
  - Larger cards with full info
  - Equipment preview
  - Pull-to-refresh
  - Skeleton loading
- **Filter modal**: City, equipment category

#### Studio Detail (`discover/[studioId].tsx`)
- **Image carousel** (horizontal paging, dots indicator)
- **Back button** (overlay on image)
- **Studio info card**:
  - Name, description
  - Address with city
  - Price per hour
  - Rating with review count
- **Host info** (avatar, name, "Hôte vérifié")
- **Equipment section** (grouped by category with icons)
- **Available slots section** (grouped by date)
  - Each slot shows time range
  - Tap to open BookingModal
- **Reviews section**:
  - Average rating stars
  - Recent reviews list (avatar, name, date, rating, comment)
- **"Réserver" FAB** → Opens BookingModal

### 3. Bookings Tab

#### Bookings List (`bookings/index.tsx`)
- **Header**: "Mes Sessions" + upcoming count subtitle
- **Status filter dropdown** (top right):
  - Confirmées (default)
  - Confirmées & notées
  - Remboursées
  - Toutes
- **Time tabs** (pills): Toutes, À venir, Passées
- **Featured card** (only for next confirmed session):
  - Full-width hero image with blue gradient overlay
  - "Prochaine session" badge (rounded border)
  - Status badge + Duration badge
  - Studio name, city
  - Date (weekday, day month)
  - Time range
  - Countdown badge ("Dans Xj Xh")
- **Booking cards** (compact list):
  - Square studio image (90x90)
  - Duration pill on image
  - Studio name + status badge
  - Location
  - Date block (day/month) + time range
  - Price
  - Rating badge (if reviewed)
  - "À noter" badge (if can review)

#### Booking Detail (`bookings/[bookingId].tsx`)
- **Hero image** with gradient + back button
- **Status badge** overlay
- **Session info card**:
  - Studio name (large)
  - Check-in / Check-out times with icons
  - Duration calculation
- **Location section**:
  - Address display
  - "Voir l'itinéraire" button → Opens Maps
- **Details section**:
  - Host name
  - Host email
  - Booking reference (truncated ID)
- **Actions section** (conditional):
  - If session ended + canReview: "Laisser un avis" → ReviewModal
  - If session not started + confirmed: "Demander un remboursement" → RefundModal
  - "Ajouter au calendrier" → expo-calendar
- **Price section**: Total amount

### 4. Notifications Tab

#### Notifications List (`notifications/index.tsx`)
- **Header**: "Notifications" + unread count
- **"Tout marquer lu"** button (if unread exist)
- **Notification items**:
  - Type-specific icon (colored background):
    - `booking_request`: CalendarPlus (red)
    - `booking_confirmed`: CircleCheck (green)
    - `booking_cancelled`: CircleXmark (red)
    - `review_received`: Star (yellow)
    - `slot_reminder`: Clock (blue)
  - Title + message (French localized)
  - Time ago
  - Unread dot indicator
- **Tap action**: Mark as read
- **Pull-to-refresh**
- **Auto-refresh**: Every 60 seconds

### 5. Profile Tab

#### Profile View (`profile/index.tsx`)
- **Header gradient** (dark purple):
  - LogoMark
  - Role badge (Artiste/Host/Admin)
  - Avatar (or initials fallback)
  - Edit button overlay on avatar
  - Name + email
- **Stats cards** (3 columns, overlapping gradient):
  - Sessions count (from bookings)
  - Average rating (from reviews)
  - Reviews count
- **Menu sections**:
  - **Compte**: Modifier le profil, Mot de passe, Langue
  - **Support**: Aide, Confidentialité, Conditions
  - **Déconnexion** (red)
- **Password modal**: Current + New + Confirm with validation
- **Language modal**: FR/EN selection (icons)

#### Edit Profile (`profile/edit.tsx`)
- **Header**: Back button + "Modifier le profil"
- **Avatar section**: Large avatar + camera button (placeholder)
- **Form fields**:
  - Name (required, min 2 chars)
  - Phone (French format validation, optional)
  - Bio (max 500 chars, optional)
- **Save button** with loading state
- **Validation errors** inline

---

## Key Components

### BookingModal (`src/components/BookingModal.tsx`)
**Full booking + payment flow in 3 steps:**

1. **Select time**: 
   - Slot date display
   - Start time dropdown (30-min intervals from slot start)
   - End time dropdown (30-min intervals, minimum 1h after start)
   - Duration badge (calculated)
   - Price calculation (duration × priceHour)
   - "Continuer vers le paiement" button

2. **Payment redirect**:
   - Creates payment session via API
   - Opens Stripe Checkout in WebBrowser
   - Deep link return to app

3. **Success animation**:
   - Animated circle with check icon
   - "Réservation confirmée!" title
   - Studio name, date, time display
   - Email confirmation note
   - Auto-close after 3 seconds
   - Navigate to bookings list

### ReviewModal (`src/components/ReviewModal.tsx`)
- **Star rating picker**: 5 stars, tap to select
- **Rating label**: "Appuyez pour noter" → "Excellent"
- **Comment textarea**: Optional, character counter
- **Submit button**: Validates rating selected
- **Success animation**: Animated check + stars display + "Merci pour votre avis!"
- **Invalidates queries**: bookings, booking detail, studio

### RefundModal (`src/components/RefundModal.tsx`)
- **Tiered refund policy** (for artists):
  - >48h before: 90% refund
  - 24-48h before: 75% refund
  - <24h before: 50% refund
  - Session started: Cannot cancel
- **Host refund**: Always 100% to artist
- **UI elements**:
  - Warning icon
  - Policy explanation
  - Refund amount calculation
  - Confirmation toggle (for artists)
  - Cancel button with loading state
- **Past booking**: Shows "Session déjà commencée" message

### Icon System (`src/components/icons/index.tsx`)
- **Font Awesome integration** via `@fortawesome/react-native-fontawesome`
- **Flex layout fix**: Icons wrapped in View with explicit width/height/flexShrink
- **Categories**:
  - Studio & Music: MusicNote, Microphone, Headphones, Guitar, etc.
  - Amenities: Wifi, Snowflake, Parking, Coffee, etc.
  - UI & Navigation: ArrowLeft, ChevronRight, Search, Filter, etc.
  - Payment: CreditCard, Receipt, Euro, Wallet, etc.
  - Tab Bar: TabDiscover, TabBookings, TabNotifications, TabProfile

---

## API Integration

### Axios Client (`src/services/api/client.ts`)
- **Base URL**: `EXPO_PUBLIC_API_URL` or `http://localhost:3000`
- **Request interceptor**: Adds `Authorization: Bearer <token>` header
- **Response interceptor**: Clears storage on 401 (expired token)
- **Timeout**: 15 seconds

### Endpoints Used

| Method | Endpoint | Screen | Description |
|--------|----------|--------|-------------|
| POST | `/auth/register` | Register | Create artist account |
| POST | `/auth/login` | Login | Authenticate user |
| GET | `/auth/me` | App Launch | Validate token |
| GET | `/studios` | Discover | List studios with filters |
| GET | `/studios/:id` | Studio Detail | Full studio info |
| GET | `/bookings` | Bookings | List user's bookings |
| GET | `/bookings/:id` | Booking Detail | Single booking with host info |
| POST | `/payments/create-session` | BookingModal | Create Stripe session |
| POST | `/payments/confirm-session` | BookingModal | Confirm after payment |
| POST | `/payments/refund` | RefundModal | Request refund |
| POST | `/reviews` | ReviewModal | Submit review |
| GET | `/reviews/my` | Profile | Get user's reviews (for stats) |
| GET | `/notifications` | Notifications | List notifications |
| PATCH | `/notifications/:id/read` | Notifications | Mark as read |
| PATCH | `/notifications/read-all` | Notifications | Mark all as read |
| GET | `/users/profile` | Profile | Get current user |
| PATCH | `/users/profile` | Edit Profile | Update profile |
| POST | `/users/change-password` | Profile | Change password |

---

## State Management

### Auth Store (`src/stores/authStore.ts`)
```typescript
interface AuthState {
  token: string | null;
  user: User | null;
  status: 'idle' | 'loading' | 'authenticated';
  error: string | null;
  
  initialize: () => Promise<void>;  // Check stored token on app launch
  login: (token, user) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}
```

### UI Store (`src/stores/uiStore.ts`)
```typescript
interface UIState {
  isOffline: boolean;
  toast: ToastMessage | null;
  
  setOffline: (offline: boolean) => void;
  showToast: (toast: ToastMessage) => void;
  hideToast: () => void;
}
```

---

## Design System

### Colors (`src/theme/colors.ts`)
```typescript
export const colors = {
  primary: '#FB350E',      // Red accent (CTAs, highlights)
  dark: '#29235C',         // Purple dark (text, headers, gradients)
  light: '#F2F4F5',        // Light background
  
  success: '#22C55E',      // Green (confirmed)
  warning: '#F59E0B',      // Amber (pending, stars)
  error: '#EF4444',        // Red (cancelled, errors)
  info: '#3B82F6',         // Blue (completed, info)
  
  ink: '#29235C',          // Primary text
  muted: '#6B7280',        // Secondary text
  subtle: '#9CA3AF',       // Placeholder
  border: '#E5E7EB',       // Borders
  surface: '#FFFFFF',      // Card backgrounds
  background: '#F9FAFB',   // Page background
};
```

### Typography
- **Body font**: Satoshi (Regular, Medium, Bold)
- **Display font**: Kaushan Script (titles, branding)
- Loaded via `expo-font` in root layout

### UI Components (`src/components/ui/`)
| Component | Props | Usage |
|-----------|-------|-------|
| Button | variant (primary/secondary/accent/danger), size, loading, disabled | CTAs, actions |
| Card | padding, shadow, children | Content containers |
| Input | label, error, placeholder, secureTextEntry | Form inputs |
| Alert | variant (error/success/warning/info), message | Error messages |
| Badge | variant, children | Status indicators |
| Avatar | uri, name, size | User avatars |
| Skeleton | width, height, borderRadius | Loading placeholders |
| Logo/LogoMark | size, color | Branding |

---

## Payment Flow (Stripe Checkout)

Since Expo Go doesn't support native Stripe SDK, we use **Stripe Checkout via WebBrowser**:

```
┌───────────────────┐
│  Select Time Slot │
│  (Start/End)      │
└─────────┬─────────┘
          │
          ▼
┌───────────────────┐
│ POST /payments/   │
│ create-session    │ → Returns { checkoutUrl, sessionId }
└─────────┬─────────┘
          │
          ▼
┌───────────────────┐
│ WebBrowser.open   │
│ (checkoutUrl)     │ → User completes payment on Stripe
└─────────┬─────────┘
          │
          ▼
┌───────────────────┐
│ Return to app via │
│ deep link (lybr://)│
└─────────┬─────────┘
          │
          ▼
┌───────────────────┐
│ POST /payments/   │
│ confirm-session   │ → Creates booking, splits slot
└─────────┬─────────┘
          │
          ▼
┌───────────────────┐
│ Success Animation │
│ → Navigate to     │
│   bookings list   │
└───────────────────┘
```

---

## Calendar Integration

Using `expo-calendar` to add bookings to device calendar:

```typescript
// Request permissions
const { status } = await Calendar.requestCalendarPermissionsAsync();

// Get default calendar
const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
const defaultCalendar = calendars.find(cal => cal.allowsModifications);

// Create event
await Calendar.createEventAsync(defaultCalendar.id, {
  title: `Session LYBR - ${studioName}`,
  startDate: slotStart,
  endDate: slotEnd,
  location: formatAddress(studio.address),
  notes: `Réservation LYBR\nRéférence: ${bookingId}`,
});
```

---

## Dependencies (package.json)

```json
{
  "dependencies": {
    "expo": "~54.0.32",
    "expo-router": "~6.0.22",
    "react": "19.1.0",
    "react-native": "0.81.5",
    
    "expo-secure-store": "~15.0.8",
    "expo-notifications": "~0.32.16",
    "expo-calendar": "~14.0.6",
    "expo-web-browser": "~15.0.10",
    "expo-font": "~14.0.11",
    "expo-image": "~3.0.11",
    "expo-linear-gradient": "~15.0.8",
    "expo-splash-screen": "~31.0.13",
    
    "@tanstack/react-query": "^5.90.20",
    "axios": "^1.13.3",
    "zustand": "^5.0.10",
    
    "react-hook-form": "^7.71.1",
    "zod": "^4.3.6",
    "@hookform/resolvers": "^5.2.2",
    
    "date-fns": "^4.1.0",
    "nativewind": "^4.2.1",
    "tailwindcss": "^4.1.18",
    
    "react-native-reanimated": "~4.1.1",
    "react-native-gesture-handler": "~2.28.0",
    "react-native-safe-area-context": "~5.6.0",
    "react-native-screens": "~4.16.0",
    "react-native-svg": "^15.12.1",
    "react-native-mmkv": "^4.1.1",
    
    "@fortawesome/fontawesome-svg-core": "^7.1.0",
    "@fortawesome/free-solid-svg-icons": "^7.1.0",
    "@fortawesome/free-regular-svg-icons": "^7.1.0",
    "@fortawesome/react-native-fontawesome": "^0.3.2"
  }
}
```

---

## Environment Configuration

### Environment Variables (`.env`)
```bash
EXPO_PUBLIC_API_URL=http://localhost:3000
```

### App Configuration (`app.json`)
```json
{
  "expo": {
    "name": "LYBR Artist",
    "slug": "lybr-artist",
    "version": "1.0.0",
    "scheme": "lybr",
    "ios": {
      "bundleIdentifier": "com.lybr.artist",
      "supportsTablet": false
    },
    "android": {
      "package": "com.lybr.artist",
      "edgeToEdgeEnabled": true
    },
    "plugins": [
      "expo-router",
      "expo-secure-store",
      "expo-font",
      "expo-notifications",
      "expo-web-browser",
      "expo-calendar"
    ]
  }
}
```

---

## Development Commands

```bash
# Start development server
npm start

# Run on iOS simulator
npm run ios

# Run on Android emulator
npm run android

# Start with cache clear
npx expo start -c
```

---

## Implementation Phases

### Phase 1: Foundation ✅ COMPLETED
- [x] Initialize Expo project with TypeScript
- [x] Set up folder structure
- [x] Configure NativeWind/TailwindCSS
- [x] Implement design system (colors, typography, spacing)
- [x] Create UI components (Button, Card, Input, Alert, Avatar, Badge, Skeleton, Logo)
- [x] Set up navigation (Expo Router tabs)
- [x] Implement auth flow (onboarding, login, register)
- [x] Configure secure storage

### Phase 2: Core Features ✅ COMPLETED
- [x] Discover screen (studio carousel, list, search, filters)
- [x] Studio detail screen (images, equipment, reviews, slots)
- [x] Booking flow (time slot selection)
- [x] Stripe Checkout integration (WebBrowser flow)
- [x] Bookings list screen (featured card, filters)
- [x] Booking detail screen (actions, calendar, maps)

### Phase 3: Polish ✅ COMPLETED
- [x] Notifications screen with proper type handling
- [x] Profile screen with real stats
- [x] Change password modal
- [x] Language selection modal
- [x] Review modal with success animation
- [x] Refund modal with tiered policy
- [x] Calendar integration (expo-calendar)
- [x] Maps integration (Linking to Apple/Google Maps)
- [x] Modern bookings UI (featured card, status filters)

### Phase 3.5: Polish & Consistency ✅ COMPLETED
- [x] Color system migration (all screens use centralized theme tokens)
- [x] Skeleton loading states on Discover, Bookings, and host studio screens
- [x] Refund card redesign with tinted backgrounds and contextual messaging
- [x] Host booking detail payment breakdown (total / commission / earnings)
- [x] Host bookings list enhancements (richer cards, expanded filters)

### Phase 4: Testing & Launch 🔄 IN PROGRESS
- [ ] Push notifications setup (token registration)
- [ ] Full i18n implementation
- [ ] Offline support with MMKV
- [ ] Image picker for avatar
- [ ] E2E testing
- [ ] Performance optimization
- [ ] App store assets
- [ ] Beta testing (TestFlight / Internal track)
- [ ] Production release

---

## Sprint 4: Authentication & Payments Enhancement 🚀

### Priority 1: Critical Fixes (Week 1)

#### 1.1 Email Edit in Profile ❌ NOT WORKING
**Problem**: Backend supports email update via `PATCH /users/profile` but mobile form doesn't include email field.

**Fix Steps**:
1. Add email field to `profile/edit.tsx` form schema
2. Add email Input component with validation
3. Note: Email change should probably require re-verification (future)

```typescript
// Add to profileSchema in edit.tsx
email: z.string().email('Email invalide').optional(),
```

#### 1.2 Forgot Password ❌ NOT IMPLEMENTED
**Backend Required**:
```typescript
// POST /auth/forgot-password
// - Accepts email
// - Generates reset token (6-digit code or UUID)
// - Sends email with reset link/code
// - Token expires in 1 hour

// POST /auth/reset-password  
// - Accepts token + newPassword
// - Validates token not expired
// - Updates password hash
```

**Mobile Screens**:
1. `app/(auth)/forgot-password.tsx` - Email input form
2. `app/(auth)/reset-password.tsx` - Code input + new password form

**Implementation**:
- Use Resend/SendGrid for transactional emails
- Consider magic link vs 6-digit code approach
- Add rate limiting (max 3 requests per email per hour)

---

### Priority 2: OAuth Integration (Week 2)

#### 2.1 Google Sign-In
**Backend**:
```typescript
// POST /auth/google
// - Accepts { idToken: string }
// - Verifies token with Google
// - Creates/links user account
// - Returns JWT + user

// Dependencies: google-auth-library
```

**Mobile**:
```typescript
// Dependencies: expo-auth-session, expo-web-browser
import * as Google from 'expo-auth-session/providers/google';

const [request, response, promptAsync] = Google.useAuthRequest({
  clientId: 'YOUR_GOOGLE_CLIENT_ID',
  iosClientId: 'YOUR_IOS_CLIENT_ID',
  androidClientId: 'YOUR_ANDROID_CLIENT_ID',
});
```

**Setup Required**:
1. Create Google Cloud Project
2. Enable Google Sign-In API
3. Configure OAuth consent screen
4. Create OAuth 2.0 credentials (Web, iOS, Android)
5. Add redirect URIs

#### 2.2 Apple Sign-In (iOS Required for App Store)
**Backend**:
```typescript
// POST /auth/apple
// - Accepts { identityToken, authorizationCode, user? }
// - Verifies with Apple's public keys
// - Creates/links user (Apple only sends email on first sign-in!)
// - Returns JWT + user

// Dependencies: apple-signin-auth
```

**Mobile**:
```typescript
// Dependencies: expo-apple-authentication
import * as AppleAuthentication from 'expo-apple-authentication';

const credential = await AppleAuthentication.signInAsync({
  requestedScopes: [
    AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
    AppleAuthentication.AppleAuthenticationScope.EMAIL,
  ],
});
```

**Important**: Apple only provides email/name on FIRST sign-in. Must store immediately!

#### 2.3 Facebook Sign-In (Optional)
**Backend**:
```typescript
// POST /auth/facebook
// - Accepts { accessToken: string }
// - Calls Facebook Graph API to verify & get user info
// - Creates/links user account
// - Returns JWT + user
```

**Mobile**:
```typescript
// Dependencies: expo-auth-session
import * as Facebook from 'expo-auth-session/providers/facebook';

const [request, response, promptAsync] = Facebook.useAuthRequest({
  clientId: 'YOUR_FACEBOOK_APP_ID',
});
```

**Setup Required**:
1. Create Facebook App
2. Enable Facebook Login product
3. Configure OAuth settings
4. Add app bundle IDs

---

### Priority 3: Native Stripe Payment (Week 3)

#### Current State: WebBrowser Checkout ✅
Works but user leaves app. Good for MVP.

#### Upgrade Path: Native Stripe SDK

**Why Upgrade**:
- In-app payment sheet (better UX)
- Apple Pay / Google Pay support
- 3D Secure handled natively
- Save cards for future payments

**Requirements**:
- ❌ NOT compatible with Expo Go
- Requires EAS Build (dev client)

**Backend Changes**:
```typescript
// POST /payments/create-payment-intent (new)
// - Creates PaymentIntent instead of Checkout Session
// - Returns { clientSecret, paymentIntentId }

// POST /payments/confirm-payment (updated)
// - Confirms PaymentIntent completed
// - Creates booking
```

**Mobile Setup**:
```bash
# Install
npx expo install @stripe/stripe-react-native

# app.json plugins
["@stripe/stripe-react-native", {
  "merchantIdentifier": "merchant.com.lybr.artist",
  "enableGooglePay": true
}]

# Build with EAS
eas build --profile development --platform ios
```

**Mobile Implementation**:
```typescript
import { StripeProvider, useStripe } from '@stripe/stripe-react-native';

// In root layout
<StripeProvider publishableKey={STRIPE_PK}>
  <App />
</StripeProvider>

// In BookingModal
const { initPaymentSheet, presentPaymentSheet } = useStripe();

// 1. Create PaymentIntent on backend
const { clientSecret } = await api.post('/payments/create-payment-intent', {...});

// 2. Initialize payment sheet
await initPaymentSheet({
  paymentIntentClientSecret: clientSecret,
  merchantDisplayName: 'LYBR',
  applePay: { merchantCountryCode: 'FR' },
  googlePay: { merchantCountryCode: 'FR', testEnv: true },
});

// 3. Present payment sheet
const { error } = await presentPaymentSheet();
if (!error) {
  // Payment successful, confirm on backend
}
```

**Decision**: Keep WebBrowser for now. Switch to native when moving to EAS builds for production.

---

### Priority 4: Additional Auth Features (Week 4)

#### 4.1 Email Verification
- Send verification email on registration
- Add `emailVerified` field to User model
- Restrict certain actions until verified

#### 4.2 Account Linking
- Allow users to link multiple OAuth providers
- Handle account merge scenarios

#### 4.3 Session Management
- Show active sessions
- Allow logout from all devices
- Token refresh flow

---

## Database Schema Updates Required

```prisma
// Add to User model in schema.prisma

model User {
  // ... existing fields ...
  
  // OAuth fields
  googleId        String?   @unique
  appleId         String?   @unique
  facebookId      String?   @unique
  
  // Email verification
  emailVerified   Boolean   @default(false)
  emailVerifyToken String?
  emailVerifyExpires DateTime?
  
  // Password reset
  passwordResetToken String?
  passwordResetExpires DateTime?
  
  // Account status
  lastLoginAt     DateTime?
  loginCount      Int       @default(0)
}
```

---

## Environment Variables Required

```bash
# .env (Backend)

# Email (Resend or SendGrid)
RESEND_API_KEY=re_xxxxxxxxxx
EMAIL_FROM=noreply@lybr.fr

# Google OAuth
GOOGLE_CLIENT_ID=xxxxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-xxxxx

# Apple OAuth  
APPLE_CLIENT_ID=com.lybr.artist
APPLE_TEAM_ID=XXXXXXXXXX
APPLE_KEY_ID=XXXXXXXXXX
APPLE_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----...

# Facebook OAuth
FACEBOOK_APP_ID=123456789
FACEBOOK_APP_SECRET=xxxxx
```

```bash
# .env (Mobile)

EXPO_PUBLIC_GOOGLE_CLIENT_ID=xxxxx.apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=xxxxx.apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=xxxxx.apps.googleusercontent.com
EXPO_PUBLIC_FACEBOOK_APP_ID=123456789
```

---

## Sprint 4 Timeline

| Week | Focus | Deliverables |
|------|-------|--------------|
| **Week 1** | Critical Fixes | ✅ Password change (FIXED), Email edit, Forgot password flow |
| **Week 2** | OAuth | Google Sign-In, Apple Sign-In (iOS required), Facebook (optional) |
| **Week 3** | Payments | Evaluate native Stripe vs keep WebBrowser, implement if going native |
| **Week 4** | Polish | Email verification, session management, testing |

---

## Files to Create/Modify

### New Files
```
app/(auth)/forgot-password.tsx     # Forgot password email input
app/(auth)/reset-password.tsx      # Reset password with code
src/services/oauth.ts              # OAuth helper functions
```

### Backend New Files
```
src/auth/dto/forgot-password.dto.ts
src/auth/dto/reset-password.dto.ts
src/auth/dto/oauth-google.dto.ts
src/auth/dto/oauth-apple.dto.ts
src/auth/strategies/google.strategy.ts
src/auth/strategies/apple.strategy.ts
src/mail/mail.service.ts
src/mail/mail.module.ts
```

### Modified Files
```
app/(auth)/login.tsx               # Add OAuth buttons, forgot password link
app/(auth)/register.tsx            # Add OAuth buttons
app/(tabs)/profile/edit.tsx        # Add email field
prisma/schema.prisma               # Add OAuth & reset fields
src/auth/auth.controller.ts        # Add OAuth & reset endpoints
src/auth/auth.service.ts           # Add OAuth & reset logic
```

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
- Root Layout: `app/_layout.tsx`
- Tab Layout: `app/(tabs)/_layout.tsx`
- Auth Store: `src/stores/authStore.ts`
- API Client: `src/services/api/client.ts`
- Theme: `src/theme/index.ts`
- Icons: `src/components/icons/index.tsx`

### Design Tokens
- Primary: `#FB350E`
- Dark: `#29235C`
- Body Font: Satoshi
- Display Font: Kaushan Script

### Deep Links
- App scheme: `lybr://`
- Discover: `lybr://discover`
- Studio: `lybr://discover/:studioId`
- Bookings: `lybr://bookings`
- Booking: `lybr://bookings/:bookingId`
