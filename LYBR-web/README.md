# LYBR Web

_Documentation refresh: 2026-02-23_

The web frontend for the LYBR studio booking platform. Built with React 19 and Vite, it serves both **artists** (who discover and book studios) and **hosts** (who manage studios, availability, bookings, and payouts). The app is fully bilingual (French/English), uses Stripe for payments, MapTiler for interactive maps, and Supabase for image storage.

## Tech Stack

- **Framework**: React 19.2.0 with Vite 7.2.2
- **Routing**: React Router DOM 7.9.5 (role-based route guards)
- **State**: TanStack Query 5.65.0 (server state + caching) and React Context (auth)
- **Styling**: Tailwind CSS 4.1.17 with custom design tokens
- **i18n**: i18next 25.6.3 + react-i18next (FR/EN, browser detection)
- **HTTP**: Axios with JWT interceptor (15s timeout)
- **Payments**: Stripe Elements (card form) via `@stripe/react-stripe-js`
- **Maps**: MapTiler SDK 3.11.1 (MapLibre-based)
- **Storage**: Supabase JS 2.95.3 (avatar + studio image uploads with compression)
- **Icons**: Font Awesome 7 (60+ icon exports, centralized in `components/icons/`)
- **Dates**: date-fns 4.1.0 with locale-aware formatting
- **Fonts**: Satoshi (body), Kaushan Script (display), Poppins (headings)

## Getting Started

```bash
npm install
cp .env.example .env       # configure API URL, Supabase, Stripe keys
npm run dev                 # http://localhost:5173
```

### Environment Variables

```
VITE_API_URL=http://localhost:3000              # Backend API base URL
VITE_SUPABASE_URL=https://xxx.supabase.co       # Supabase project URL
VITE_SUPABASE_KEY=xxx                            # Supabase anon key
VITE_SUPABASE_AVATARS_BUCKET=Users bucket        # Avatar storage bucket
VITE_SUPABASE_STUDIOS_BUCKET=Studio bucket       # Studio image storage bucket
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_xxx          # Stripe publishable key
```

### Build & Deploy

```bash
npm run build               # Production build to dist/
npm run preview             # Preview production build locally
```

The app is deployed on Railway. The Vite config allows `*.railway.app` hosts.

## Project Structure

```
LYBR-web/
├── public/                           # Static assets
├── src/
│   ├── assets/                       # Logo variants, favicon, images
│   ├── components/
│   │   ├── icons/index.jsx           # 60+ Font Awesome icon exports
│   │   ├── map/                      # MapContainer, StudioMarker, StudioPopup
│   │   ├── ui/                       # Button, Card, Input, Select, Textarea, Modal, Alert
│   │   ├── Navbar.jsx                # Fixed header with role-based nav links
│   │   ├── Login.jsx                 # Login form with image sidebar
│   │   ├── Register.jsx              # Sign-up with role selection
│   │   ├── StudioCard.jsx            # Studio preview card (image, rating, price)
│   │   ├── StudioForm.jsx            # Create/edit studio form
│   │   ├── StudioGalleryEditor.jsx   # Multi-image upload/reorder
│   │   ├── SearchFilters.jsx         # Search, city, price range, equipment filters
│   │   ├── EquipmentSelector.jsx     # Multi-select equipment picker
│   │   ├── EquipmentDisplay.jsx      # Equipment list with icons
│   │   ├── BookingModal.jsx          # Slot selection modal
│   │   ├── BookingWithPaymentModal.jsx # Multi-step: slot -> payment -> confirm
│   │   ├── PaymentForm.jsx           # Stripe card input
│   │   ├── BookingsCalendar.jsx      # Calendar view with status colors
│   │   ├── ReviewModal.jsx           # Star rating + comment form
│   │   ├── RefundModal.jsx           # Refund request with reason
│   │   ├── NotificationBell.jsx      # Notification dropdown in navbar
│   │   └── LanguageSwitcher.jsx      # FR/EN language toggle
│   ├── context/
│   │   └── AuthContext.jsx           # Auth state (token, user, login/logout)
│   ├── hooks/
│   │   ├── useAvatarUpload.js        # Compress + upload avatar to Supabase
│   │   └── useStudioImageUpload.js   # Compress + upload/delete studio images
│   ├── i18n/
│   │   ├── index.js                  # i18next init (browser detect, FR fallback)
│   │   └── locales/
│   │       ├── en.json               # English translations
│   │       └── fr.json               # French translations
│   ├── lib/
│   │   ├── apiClient.js              # Axios instance with Bearer token injection
│   │   ├── queryClient.js            # TanStack Query client (60s stale time)
│   │   └── supabaseClient.js         # Supabase client for storage
│   ├── pages/
│   │   ├── HomePage.jsx              # Landing page (hero, CTAs, testimonials)
│   │   ├── DiscoverStudios.jsx       # Studio search/filter grid (artist)
│   │   ├── MapPage.jsx               # Interactive studio map (artist)
│   │   ├── StudioDetailPage.jsx      # Full studio info, booking, reviews
│   │   ├── BookingsBoard.jsx         # Bookings list + calendar (host/artist)
│   │   ├── BookingDetailPage.jsx     # Single booking detail with timeline
│   │   ├── MyStudios.jsx             # Host studio dashboard
│   │   ├── CreateStudioPage.jsx      # Create new studio (host)
│   │   ├── EditStudioPage.jsx        # Edit studio (host)
│   │   ├── ProfilePage.jsx           # User profile display
│   │   ├── EditProfilePage.jsx       # Edit profile + avatar upload
│   │   ├── HostPayouts.jsx           # Earnings summary + payout history (host)
│   │   └── PayoutSetup.jsx           # IBAN bank account setup (host)
│   ├── App.jsx                       # Router + route definitions + guards
│   ├── main.jsx                      # Entry point (providers, i18n init)
│   └── index.css                     # Tailwind theme tokens + custom animations
├── index.html                        # HTML entry (font imports)
├── vite.config.js                    # Vite config (port 5173, Railway hosts)
├── tailwind.config.js                # Theme colors, fonts, border radius
└── postcss.config.js                 # Tailwind + autoprefixer
```

## Routing

### Public Routes

| Path | Page | Description |
|------|------|-------------|
| `/` | HomePage | Landing page. Logged-in users redirect to their dashboard |
| `/auth-pages` | Login / Register | Auth forms with view switching |

### Artist Routes

| Path | Page | Description |
|------|------|-------------|
| `/discover` | DiscoverStudios | Search, filter, and browse studios |
| `/map` | MapPage | Interactive map with studio markers |
| `/studios/:studioId` | StudioDetailPage | Studio info, images, slots, reviews, booking |
| `/bookings` | BookingsBoard | List + calendar view of artist bookings |
| `/bookings/:bookingId` | BookingDetailPage | Booking detail with session info, actions |
| `/profile` | ProfilePage | View profile with stats |
| `/profile/edit` | EditProfilePage | Edit name, location, avatar |

### Host Routes

| Path | Page | Description |
|------|------|-------------|
| `/my-studios` | MyStudios | Dashboard with own studios + booking counts |
| `/create-studio` | CreateStudioPage | Multi-step studio creation form |
| `/studios/:studioId/edit` | EditStudioPage | Edit studio details + gallery |
| `/bookings` | BookingsBoard | Incoming bookings with approve/decline |
| `/bookings/:bookingId` | BookingDetailPage | Booking detail with payment breakdown |
| `/host/payouts` | HostPayouts | Earnings summary, transaction history |
| `/host/payouts/setup` | PayoutSetup | IBAN bank account configuration |

Routes are protected by a `RequireRole` guard that checks `user.role` against allowed roles. Unauthorized users are redirected to `/`.

## Features

### Artist Experience

**Studio Discovery** — Artists search studios by name, city, price range, and equipment. The discover page shows a filterable grid of studio cards. An interactive map view (MapTiler) lets artists explore studios geographically with markers and popups.

**Booking Flow** — From a studio detail page, artists select an available time slot and proceed through a multi-step payment modal: slot selection, Stripe card payment, and confirmation. The booking is only created after Stripe confirms the payment, preventing orphan bookings.

**Booking Management** — The bookings board shows all bookings in a list or calendar view, filterable by status (pending, confirmed, cancelled, refunded). Each booking card is clickable, leading to a detail page with session info, studio details, host contact information, and actions (review, cancel/refund).

**Reviews & Refunds** — After a completed session, artists can leave a star rating and comment. For cancellations, a tiered refund policy applies: 90% if more than 48h before the session, 75% if 24-48h, and 50% if less than 24h.

### Host Experience

**Studio Management** — Hosts manage their studios from a dedicated dashboard. They can create new studios (with address, pricing, images via Supabase upload, and equipment selection), edit existing ones, and delete studios they no longer operate.

**Booking Oversight** — Hosts see incoming booking requests and can approve or decline them directly from the bookings board. The booking detail page shows a full payment breakdown: total amount paid by the artist, the 15% platform commission, and the host's 85% earnings.

**Payouts** — The payouts page shows an earnings summary (total earned, pending balance, paid out). Hosts set up their IBAN for SEPA bank transfers and can request payouts once they reach the 50-euro minimum.

### Shared

**Authentication** — JWT-based auth with role selection (artist/host) at registration. Login stores the token in localStorage and injects it into all API requests via an Axios interceptor. The auth context provides `login`, `logout`, and `refreshUser` methods across the app.

**Notifications** — A bell icon in the navbar shows unread count. The dropdown lists notifications with type-specific styling. Notifications can be marked as read individually or all at once.

**Internationalization** — All user-facing text goes through i18next. The app detects the browser language and falls back to French. A language switcher in the navbar toggles between FR and EN. Translation keys are organized by feature: `auth`, `nav`, `discover`, `studio`, `bookings`, `profile`, `myStudios`, `map`, `payouts`, `common`.

**Profile** — Users view and edit their profile (name, email, location, phone). Avatar upload compresses the image client-side before uploading to Supabase storage.

## UI Component Library

All UI components live in `src/components/ui/` and use Tailwind classes. No external UI library is used.

| Component | Props | Notes |
|-----------|-------|-------|
| **Button** | `variant` (primary, secondary, accent, danger, ghost), `size` (sm, md, lg) | Rounded-full with hover/focus states |
| **Card** | Compound: `Card`, `Card.Header`, `Card.Body`, `Card.Footer` | `rounded-3xl`, shadow, `bg-surface-raised` |
| **Input** | `label`, `error` | With label, focus ring, error message |
| **Textarea** | `label`, `error` | Multi-line with same styling as Input |
| **Select** | `label`, `options`, `error` | Dropdown with option list |
| **Modal** | `isOpen`, `onClose` | Escape key close, overlay click, scroll lock |
| **Alert** | `variant` (error, success, warning, info) | Status-colored feedback boxes |

## Icon System

All icons are centralized in `src/components/icons/index.jsx` — **never use inline Font Awesome imports elsewhere**. The file exports 60+ named icon components wrapping `@fortawesome/react-fontawesome`:

- **Music**: MusicNote, Microphone, Headphones, Guitar, Drum, Keyboard, RecordVinyl, CompactDisc
- **Navigation**: ChevronLeft/Right/Up/Down, ArrowLeft/Right, Menu (Bars), Close (Xmark)
- **Actions**: Search, Filter, Plus, Minus, Edit (Pen), Trash, Share, Heart, Star
- **Status**: Check, CheckDouble, Clock, Calendar, Bell, AlertTriangle, CircleXmark, CheckCircle
- **Payment**: CreditCard, MoneyCheckDollar, Receipt, EuroSign, BuildingColumns, Wallet
- **User**: User, Lock, Envelope, Phone, LocationDot, MapLocation

## Design System

### Colors

```
Primary (dark blue):  #29235C    — headers, text, gradients
Accent (coral red):   #FB350E    — CTAs, highlights, active states
Surface (light):      #F2F4F5    — page backgrounds
Surface Raised:       #FFFFFF    — cards, modals
Ink:                  #000000    — body text
Muted:                #29235C99  — secondary text

Success:    #22c55e / #84cc16
Warning:    #facc15 / #f59e0b
Error:      #FB350E / #ef4444
```

### Typography

- **Display**: Kaushan Script (cursive) — brand titles, hero text
- **Body**: Satoshi (sans-serif) — all body text, labels, buttons
- **Headings**: Poppins (sans-serif) — section headings

### Animations

Custom CSS animations defined in `index.css`:
- `fade-up` — entry animation for cards and sections
- `fade-in` — opacity transition
- `scale-in` — zoom entry for modals
- Stagger delays (`delay-1` through `delay-5`) for list item sequences

## Custom Hooks

### `useAvatarUpload`
Compresses an image to 1200px max width (82% quality) and uploads it to the Supabase `avatars` bucket at `public/{userId}/avatar-{timestamp}.jpg`. Then updates the user's avatar URL via `PUT /users/{userId}/avatar`.

### `useStudioImageUpload` / `useStudioImageDelete`
- **Upload**: Compresses to 1600px max width (84% quality), uploads to the `studios` bucket at `public/{studioId}/img-{timestamp}.jpg`, returns the public URL.
- **Delete**: Parses the object path from the Supabase public URL and removes the file from storage.

## API Endpoints Used

| Method | Endpoint | Page / Component |
|--------|----------|-----------------|
| POST | `/auth/login` | Login |
| POST | `/auth/register` | Register |
| GET | `/auth/me` | AuthContext (app launch) |
| GET | `/studios` | DiscoverStudios, MyStudios, MapPage |
| GET | `/studios/filters/options` | SearchFilters |
| GET | `/studios/landing/top-rated` | HomePage |
| GET | `/studios/landing/recently-booked` | HomePage |
| GET | `/studios/:id` | StudioDetailPage |
| POST | `/studios` | CreateStudioPage |
| PUT | `/studios/:id` | EditStudioPage |
| PATCH | `/studios/:id/images` | StudioGalleryEditor |
| DELETE | `/studios/:id` | MyStudios |
| GET | `/studios/:id/slots` | StudioDetailPage, BookingModal |
| GET | `/bookings` | BookingsBoard |
| GET | `/bookings/:id` | BookingDetailPage |
| PATCH | `/bookings/:id/status` | BookingsBoard, BookingDetailPage |
| POST | `/payments/create-session` | BookingWithPaymentModal |
| POST | `/payments/confirm-session` | BookingWithPaymentModal |
| POST | `/payments/refund` | RefundModal |
| POST | `/reviews` | ReviewModal |
| GET | `/reviews/studio/:studioId` | StudioDetailPage |
| GET | `/reviews/check/:bookingId` | BookingDetailPage |
| GET | `/notifications` | NotificationBell |
| GET | `/notifications/unread-count` | NotificationBell |
| PATCH | `/notifications/:id/read` | NotificationBell |
| PATCH | `/notifications/read-all` | NotificationBell |
| GET | `/users/profile` | ProfilePage |
| PATCH | `/users/profile` | EditProfilePage |
| POST | `/users/change-password` | EditProfilePage |
| PUT | `/users/:id/avatar` | useAvatarUpload |
| POST | `/payouts/iban` | PayoutSetup |
| GET | `/payouts/earnings` | HostPayouts |
| POST | `/payouts/request` | HostPayouts |

## Key Patterns

- **TanStack Query** for all data fetching — `useQuery` with stable query keys, `useMutation` with cache invalidation on success.
- **Auth via Context** — `AuthProvider` wraps the app, `useAuth()` hook provides `token`, `user`, `login()`, `logout()`, `refreshUser()`. React Query cache is cleared on auth state changes.
- **API client** — Single Axios instance (`apiClient`) with Bearer token injection and 401 auto-logout. Base URL from `VITE_API_URL`.
- **Image compression** — Canvas-based compression before Supabase upload (avatars 1200px, studios 1600px).
- **Responsive** — Tailwind breakpoints: single column on mobile, two-column layouts on `md`+.
- **Loading states** — Kaushan Script "LYBR" logo with pulse animation during data fetches.
- **All text via i18n** — `useTranslation()` hook with `t()` calls everywhere. No hardcoded French strings.

## Pending

- [ ] Push notifications (service worker)
- [ ] Full offline support
- [ ] End-to-end tests (Playwright or Cypress)
- [ ] Stripe webhook signature verification testing
- [ ] SSR or pre-rendering for SEO (landing page)
