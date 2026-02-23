# LYBR Mobile App

_Documentation refresh: 2026-02-23_

A React Native mobile application built with Expo that serves both **artists** and **hosts**. Artists discover recording studios, book sessions, and manage their bookings. Hosts manage their studios, availability slots, and incoming booking requests. For the comprehensive mobile documentation, see [MOBILE_APP.md](../MOBILE_APP.md) in the root directory.

## Recent Changes (2026-02-23)
- **Color system migration** — all screens now use centralized theme tokens from `src/theme/colors.ts` instead of hardcoded hex values. This affects every host and artist screen and ensures a consistent look that can be updated from a single file.
- **Skeleton loading states** — shimmer placeholder components added to Discover, Bookings, and host My Studios screens for better perceived performance during data fetches.
- **Refund card redesign** — refund/cancellation info cards on both artist and host booking detail pages now use tinted backgrounds with contextual colors and clear messaging about who cancelled, the refund percentage, and the amount.
- **Host booking enhancements** — richer inline cards on the host bookings list with payment info. The host booking detail page now shows a full payment breakdown (total / 15% commission / 85% earnings).

## Tech Stack

- **Framework**: Expo SDK 54 (managed workflow)
- **Navigation**: Expo Router v6 (file-based routing)
- **State Management**: TanStack Query v5 (server) + Zustand v5 (client)
- **Styling**: NativeWind v4 + Tailwind CSS v4
- **Forms**: React Hook Form + Zod
- **HTTP**: Axios with auth interceptor
- **Storage**: Expo SecureStore (tokens), Supabase (images)
- **Payments**: Stripe Checkout via WebBrowser (Expo Go compatible)
- **Icons**: Font Awesome (centralized in `src/components/icons/index.tsx`)

## Project Structure

```
LYBR-mobile/
├── app/                          # Expo Router screens (file-based routing)
│   ├── _layout.tsx               # Root layout (providers, fonts, auth gate)
│   ├── index.tsx                 # Entry redirect (role-based)
│   ├── (auth)/                   # Auth screens (unauthenticated)
│   │   ├── login.tsx             # Login with role-based redirect
│   │   └── register.tsx          # Register (artist role)
│   ├── (tabs)/                   # Artist tab navigation
│   │   ├── discover/             # Studio discovery + detail
│   │   ├── bookings/             # Bookings list + detail + review/refund
│   │   ├── notifications/        # Notifications list
│   │   └── profile/              # Profile view + edit
│   └── (host)/                   # Host tab navigation (role-guarded)
│       ├── my-studios/           # Studio list + detail + create (4-step form)
│       ├── add-slots/            # Calendar + time pickers
│       ├── bookings/             # Bookings list + approve/decline + detail
│       ├── notifications/        # Host notifications
│       └── profile/              # Host profile + edit
├── src/
│   ├── components/               # Shared components
│   │   ├── ui/                   # Design system (Button, Card, Input, Avatar, Badge, Skeleton)
│   │   ├── icons/                # Centralized Font Awesome icons
│   │   ├── BookingModal.tsx      # Full booking + payment flow
│   │   ├── ReviewModal.tsx       # Star rating modal
│   │   └── RefundModal.tsx       # Tiered refund policy modal
│   ├── services/api/client.ts    # Axios instance with auth interceptors
│   ├── stores/                   # Zustand stores (auth, UI)
│   ├── theme/                    # Design tokens (colors, typography, spacing)
│   └── types/                    # TypeScript definitions
├── assets/fonts/                 # Satoshi, Kaushan Script
└── global.css                    # Tailwind directives
```

## Getting Started

```bash
npm install
cp .env.example .env
npm start                        # or: npx expo start
```

### Environment Variables
```
EXPO_PUBLIC_API_URL=http://localhost:3000
EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_xxx
EXPO_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=xxx
```

## Features

### Artist Experience
- Full authentication flow (login, register, onboarding carousel)
- Studio discovery with featured carousel, search, and filters
- Studio detail with image carousel, equipment, reviews, availability
- Booking flow with Stripe Checkout (WebBrowser integration)
- Bookings management with "Prochaine session" featured card, time/status filters
- Booking detail with session info, host contact, review/refund/calendar actions
- Review modal with 5-star rating and success animation
- Refund modal with tiered policy display (90%/75%/50%)
- Notifications with type-specific handling and mark-all-read
- Profile with stats, edit form, password change, language selection

### Host Experience
- My Studios list with stats, delete, manage
- Studio detail with inline slot and booking management
- 4-step create/edit form (info, address, images via Supabase, equipment)
- Add Slots with calendar and modal-based time pickers
- Bookings list with filter tabs and inline approve/decline
- Booking detail with payment breakdown (total / commission / earnings)
- Notifications including payout_processed type
- Profile with host-specific stats (studios, earnings, confirmed bookings)

### UI/UX
- Unified color system via centralized theme tokens
- Skeleton loading placeholders on key screens
- Redesigned refund cards with tinted backgrounds and contextual messaging
- Role-based routing (host -> My Studios, artist -> Discover)
- Pull-to-refresh on all list screens
- LYBR LogoMark branding across tab headers

### Pending
- [ ] Push notifications (Expo Push token registration)
- [ ] Full i18n implementation (translation files)
- [ ] Offline support with MMKV caching
- [ ] Image picker for avatar upload
- [ ] Native Stripe SDK (requires EAS builds)

## Design System

All colors are defined in `src/theme/colors.ts` and referenced throughout the app via theme tokens:
- **Primary**: `#FB350E` (red — CTAs, accents)
- **Dark**: `#29235C` (purple — text, headers, gradients)
- **Light**: `#F2F4F5` (backgrounds)
- **Success/Warning/Error/Info**: semantic status colors
- **Ink/Muted/Subtle/Border/Surface**: UI-layer tokens

Fonts: Satoshi (body), Kaushan Script (display titles)

## API Endpoints Used

| Method | Endpoint | Screen |
|--------|----------|--------|
| POST | `/auth/login` | Login |
| POST | `/auth/register` | Register |
| GET | `/auth/me` | App launch |
| GET | `/studios` | Discover / My Studios |
| GET | `/studios/:id` | Studio detail |
| GET | `/bookings` | Bookings list |
| GET | `/bookings/:id` | Booking detail |
| PATCH | `/bookings/:id/status` | Approve/decline |
| POST | `/payments/create-session` | Booking modal |
| POST | `/payments/confirm-session` | Booking modal |
| POST | `/payments/refund` | Refund modal |
| POST | `/reviews` | Review modal |
| GET | `/notifications` | Notifications |
| PATCH | `/notifications/:id/read` | Mark read |
| PATCH | `/notifications/read-all` | Mark all read |
| PATCH | `/users/profile` | Edit profile |
| POST | `/users/change-password` | Change password |
