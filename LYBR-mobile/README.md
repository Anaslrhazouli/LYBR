# LYBR Artist Mobile App

_Documentation refresh: 2026-02-18_

## Recent Pushes (2026-02-18)
- `bb348f8` — Discover/Map UX polish, tab bar visibility behavior, and detail → map preselection.
- `07f17ed` — auth error handling and user-state reliability improvements.
- Bootstrap auth now preserves session during temporary offline/network failures and clears only on `401/403`.
- Diagnostics on key touched mobile files are currently clean.

A React Native mobile app for artists to discover and book recording studio sessions.

## Tech Stack

- **Framework**: Expo SDK 54 (managed workflow)
- **Navigation**: Expo Router v6 (file-based routing)
- **State Management**: TanStack Query v5 (server) + Zustand v5 (client)
- **Styling**: NativeWind v4 + Tailwind CSS
- **Forms**: React Hook Form + Zod
- **HTTP**: Axios with auth interceptor
- **Storage**: Expo SecureStore

## Project Structure

```
LYBR-mobile/
├── app/                      # Expo Router screens
│   ├── _layout.tsx           # Root layout with providers
│   ├── index.tsx             # Entry redirect
│   ├── (auth)/               # Auth screens (login, register)
│   │   ├── _layout.tsx
│   │   ├── login.tsx
│   │   └── register.tsx
│   └── (tabs)/               # Main app tabs
│       ├── _layout.tsx       # Tab bar configuration
│       ├── discover/         # Studio discovery
│       │   ├── index.tsx     # Studio list
│       │   └── [studioId].tsx # Studio detail
│       ├── bookings/         # User bookings
│       ├── notifications/    # Push notifications
│       └── profile/          # User profile
│           ├── index.tsx
│           └── edit.tsx
├── src/
│   ├── components/ui/        # Reusable UI components
│   │   ├── Alert.tsx
│   │   ├── Avatar.tsx
│   │   ├── Badge.tsx
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── Input.tsx
│   │   └── Skeleton.tsx
│   ├── services/             # API and storage services
│   │   ├── api/client.ts     # Axios instance
│   │   └── storage.ts        # SecureStore wrapper
│   ├── stores/               # Zustand stores
│   │   ├── authStore.ts      # Auth state
│   │   └── uiStore.ts        # UI state (toasts, offline)
│   ├── theme/                # Design tokens
│   │   ├── colors.ts
│   │   ├── typography.ts
│   │   └── spacing.ts
│   └── types/                # TypeScript definitions
│       ├── models.ts
│       ├── api.ts
│       └── env.d.ts
├── assets/fonts/             # Custom fonts (Satoshi, Kaushan Script)
└── global.css                # Tailwind directives
```

## Getting Started

### Prerequisites

- Node.js 18+
- Expo CLI (`npm install -g expo-cli`)
- Expo Go app on your phone

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm start
# or
npx expo start
```

### Environment Setup

Copy `.env.example` to `.env` and configure:

```env
EXPO_PUBLIC_API_URL=http://localhost:3000
EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_xxx
EXPO_PUBLIC_PROJECT_ID=your-expo-project-id
```

## Features

### Implemented ✅

- **Authentication**: Login/Register with JWT tokens, secure token storage
- **Studio Discovery**: Browse studios with search and filters
- **Studio Details**: View studio info, equipment, reviews, availability slots
- **Booking Flow**: Full booking with time slot selection modal
- **Bookings Management**: View and filter bookings (All/Upcoming/Past) with price display
- **Notifications**: Real-time notifications with proper type handling (booking_request, booking_confirmed, booking_cancelled, review_received, slot_reminder)
- **Profile Management**: 
  - View and edit profile with avatar
  - Change password with keyboard-aware modal
  - Language selection (French/English ready)
  - Account statistics display
- **UI/UX Polish**:
  - LYBR LogoMark branding across all tab headers
  - Consistent design system with custom colors and fonts
  - Pull-to-refresh on all list screens
  - Loading skeletons and error states
  - Toast notifications for user feedback

### Pending 📝

- [ ] Stripe payment integration (mobile)
- [ ] Push notifications (Expo Push)
- [ ] Offline support with MMKV
- [ ] Reviews creation flow
- [ ] Advanced studio filters (equipment, price range)
- [ ] Chat system between artists and hosts

## Design System

Colors match the web app:
- **Primary**: `#FB350E` (red)
- **Dark**: `#29235C` (purple)
- **Light**: `#F2F4F5`

Fonts:
- **Body**: Satoshi (Regular, Medium, Bold)
- **Display**: Kaushan Script

## Development

```bash
# Start with cache cleared
npx expo start --clear

# Run on iOS simulator
npx expo run:ios

# Run on Android emulator
npx expo run:android
```

## API Integration

The app connects to the LYBR API backend. Ensure the API is running at the URL specified in your `.env` file.

Key endpoints used:
- `POST /auth/login` - Login
- `POST /auth/register` - Register  
- `GET /auth/me` - Get current user
- `GET /studios` - List studios
- `GET /studios/:id` - Studio detail
- `GET /bookings` - User bookings
- `GET /notifications` - User notifications
- `PATCH /users/profile` - Update profile
