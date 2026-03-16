# LYBR Project Reference

_Documentation refresh: 2026-03-16_

## Recent Functional Changes (Mar 13 → Mar 16, 2026)

### Backend (LYBR-api)
- **Favorites & Studio Lists module** — new `ListsModule` with `StudioList` and `StudioListItem` Prisma models. Users can create custom lists with names and icons, toggle studios in/out of a default "Favoris" list, and organize studios across multiple lists. Two controllers: `ListsController` for list CRUD (`GET/POST/PATCH/DELETE /lists`, `GET /lists/:id/studios`) and `StudiosListsController` for studio-scoped actions (`POST /studios/:id/favorite`, `POST /studios/:id/lists`, `DELETE /studios/:id/lists/:listId`, `GET /studios/:id/list-status`, `POST /studios/favorites/check`). Batch check endpoint returns per-studio data including `inFavorites`, custom list info, and full `lists[]` array. Delete protection: cannot delete a list that still contains studios.

### Web (LYBR-web)
- **Favorites & Lists UI** — `FavoriteButton` component (filled heart when favorited, outline when not, custom list icon when in a non-default list). `SaveToListModal` with checkboxes per list, inline list creation (name + icon picker), and diff-based toast messages ("Ajoute a [list]" / "Retire de [list]"). `useFavorites` hook with batch check, optimistic updates, and real-time cache invalidation across all related queries.
- **My Lists page** (`/lists`) — grid of list cards with icon, name, studio count, and preview thumbnails. Default "Favoris" list uses filled heart icon. Delete protection with toast error if list has studios.
- **List Detail page** (`/lists/:listId`) — studio grid with favorite buttons, inline list edit (name + icon), delete with confirmation dialog. Back navigation to My Lists.
- **StudioCard integration** — heart button appears on hover, always visible when favorited/in-list. `+` button opens save-to-list modal. List icon click removes studio from that list.
- **StudioDetailPage integration** — heart button + inline list icons in top-left overlay. List icons are clickable to remove from that list with toast notification.
- **DiscoverStudios integration** — all studio cards show favorite state via batch check.
- **ProfilePage integration** — "Mes listes" menu item for artists navigating to `/lists`.
- **Navbar** — "Mes listes" link added for artist role.
- **Toast colors** — updated to use app palette (`bg-dark` for success, `bg-primary` for error).
- **i18n** — added `lists.*` translation keys in both FR and EN.

### Mobile (LYBR-mobile)
- **Favorites & Lists** — `FavoriteButton` component with animated scale bounce, `SaveToListBottomSheet` with list checkboxes and inline creation, `useFavorites` hook. Integrated on Discover screen and studio detail page. My Lists and List Detail screens accessible from profile.

## Recent Functional Changes (Feb 23 → Mar 13, 2026)

### Web (LYBR-web)
- **Guest browsing mode** — unauthenticated users can now browse the Discover page and studio detail pages without logging in. A `GuestShell` layout wraps public routes with a simplified navbar showing a login button. Studio detail pages display a CTA card prompting login before booking. Logout now redirects to `/discover` instead of leaving the user on a stale authenticated page.
- **24-hour time format** — all booking-related components (BookingModal, BookingWithPaymentModal, BookingsCalendar, SlotManager, BookingsBoard, MyStudios) switched from 12h (`2:00 PM`) to 24h (`14:00`) display, matching the French market convention.
- **Rating filter enhancement** — the Discover page rating filter now also sorts results by available slot count, so studios with more availability rank higher within the same rating tier.
- **Navbar fix** — removed a stray closing `</div>` that broke the navbar layout.
- **i18n: guest mode keys** — added French and English translation keys for guest prompts and login CTAs.

### Mobile (LYBR-mobile)
- **Bookings Calendar** — new shared `BookingsCalendar` component with two view modes. Month view shows a 7-column grid (Mon–Sun) with status-colored dots and booking count badges per day. Week view displays a time grid (7am–11pm) with positioned booking blocks, overlap handling, and a current-time indicator. Both modes include a selected day panel listing that day's bookings as tappable cards. Navigation with prev/next buttons and "Aujourd'hui" reset. Role-aware status legend (host sees confirmed/cancelled/refunded, artist sees confirmed/refunded). Integrated into both artist and host booking screens with a List/Calendar pill toggle.
- **Calendar utilities** (`src/lib/calendarUtils.ts`) — TypeScript port of the web's calendar helpers: `generateCalendarDays` (Monday-start month grid with overflow days), `getWeekdayHeaders` (French day labels), `getTimeBlockPosition` (pixel positioning for time blocks), `getOverlapGroups` (side-by-side rendering for overlapping bookings).
- **QR code verification** — host booking detail page now includes a camera-based QR code scanner with a targeting overlay for verifying artist identity at session check-in. Scans produce sound effects (success/error WAV files) and haptic feedback. Artist booking detail page displays a scannable QR code containing the booking reference.
- **Guest browsing mode** — the onboarding and login screens now offer a "Continuer sans compte" button that opens a guest-accessible Discover tab. Booking actions gate behind a login prompt via Alert.
- **French equipment names** — studio detail pages on both artist and host sides now display equipment names translated to French instead of raw English keys.
- **Logout redirects** — both artist and host profile screens now redirect to the login page after logout instead of staying on a broken authenticated screen.
- **App name** changed to "LYBR" in `app.json`.
- **BookingModal asset path fix** — corrected a broken import path in the booking modal component.

### Backend (LYBR-api)
- No backend changes in this period.

## Recent Functional Changes (Feb 20 → Feb 23, 2026)

### Web (LYBR-web)
- **Booking Detail Page** — new dedicated page at `/bookings/:bookingId` that serves both hosts and artists. The page uses a responsive two-column layout: the left column features a studio hero image with a glass-blur overlay showing the studio name and city, a contact card with avatar, email (clickable `mailto:`) and phone (clickable `tel:`), a review section that displays the artist's star rating and comment (title adapts per role: "Votre avis" for artist, "Avis de l'artiste" for host), and a refund/cancellation info card when applicable. The right column holds session details (date, time range, computed duration), a full payment breakdown (total, 15% platform commission, 85% host earnings), a booking info card (reference ID, creation date, current status), and role-aware action buttons. Hosts see Approve/Decline for pending bookings and Cancel for upcoming confirmed ones (via RefundModal). Artists see "Write Review" for completed sessions. The entire page is fully internationalized with 30+ translation keys in both French and English.
- **Clickable booking cards** — BookingsBoard cards now navigate to the detail page on click. Inline action buttons use `stopPropagation` to prevent accidental navigation.
- **Host review badges** — the `review` relation was missing from the host's booking list query, so rating badges never showed for hosts. Fixed: both roles now see review scores on their booking cards.
- **Price filter currency** — the Discover page price range slider and filter pills now display `€/h` instead of `$`.
- **Phone icon** added to the centralized icon system (`faPhone` → `Phone` export in `components/icons/index.jsx`).
- **Web styling pass** — updated the BookingsBoard, StudioDetailPage, Navbar, StudioCard, and various UI form components (Button, Input, Select, Textarea) with refined design-system styles. Added a `MiniStudioMap` component for inline map previews. The HomePage landing page was also polished.

### Mobile (LYBR-mobile)
- **Color system migration** — replaced all scattered hardcoded hex values across host and artist screens with centralized theme tokens (`colors.dark`, `colors.primary`, `colors.surface`, `colors.muted`, etc.). This makes future theme changes a one-line edit in `src/theme/colors.ts`.
- **Skeleton loading states** — added shimmer placeholder components to Discover, Bookings, and host My Studios screens. Users now see structured loading indicators instead of blank screens while data fetches.
- **Refund card redesign** — the refund/cancellation info cards on both the artist (`(tabs)/bookings/[bookingId]`) and host (`(host)/bookings/[bookingId]`) detail pages were redesigned. Instead of a plain left-border card, each scenario now gets a tinted background matching its severity, a colored icon, and clearer messaging: who cancelled, the refund percentage, and the amount refunded.
- **Host booking enhancements** — the host bookings list now includes richer inline cards with payment info and more filter options. The host booking detail page received a full payment breakdown section.

### Backend (LYBR-api)
- **Booking detail: contact phone** — `GET /bookings/:id` (`findOne`) now selects `phone` alongside `name`, `email`, and `avatarUrl` for both the artist and host, enabling the web booking detail page to show full contact info.
- **Booking list: review relation for hosts** — `findAll` was only including the `review` relation for artists. Now both roles get `review: { select: { id, rating } }` in the base include, so hosts see rating badges on their booking cards.

## Recent Functional Changes (Feb 18 → Feb 20, 2026)

### Mobile (LYBR-mobile)
- **Host view — complete implementation** (2026-02-20):
  - New `(host)` Expo Router group with 5-tab `HostTabBar` (Studios, Créneaux, Réservations, Alertes, Profil).
  - Screens: `my-studios/index` (list + delete + manage), `my-studios/[studioId]` (detail + slot management + pending bookings), `my-studios/create` (4-step form: info → address → images → equipment), `add-slots/index` (calendar + Modal-based time pickers), `bookings/index` (filter tabs + approve/decline), `bookings/[bookingId]` (full detail + actions), `notifications/index`, `profile/index` + `profile/edit`.
  - Role-based routing: `login.tsx` now redirects `host` → `/(host)/my-studios`, `artist` → `/(tabs)/discover`.
  - `(host)/_layout.tsx` guards: unauthenticated → login, non-host → `/(tabs)/discover`.
  - Tab bar auto-hides on detail screens via `useFocusEffect` + `useUIStore.hideTabBar/showTabBar`.
  - Time picker redesigned as Modal bottom sheet (fixes ScrollView clipping issue).

### Backend (LYBR-api)
- **`hostId` filter on `GET /studios`** (2026-02-20): Added `hostId?: string` to `FilterStudiosDto`. Previously sending `hostId` caused a `400 ForbiddenException` due to `forbidNonWhitelisted: true`. Studios `list()` now filters `where.hostId` when provided.
- **`_count` in studios list response**: `bookings` and `reviews` counts now included in `GET /studios` results.

## Recent Functional Changes (Jan 31 → Feb 18, 2026)

### Mobile (LYBR-mobile)
- **Navigation + map UX polish** (`bb348f8`):
  - Added `hideTabBar` / `showTabBar` actions in UI store.
  - Updated custom tab bar to support animated visibility based on route + UI state.
  - Added `useFocusEffect` behavior so tab bar reappears correctly when returning to Discover.
  - Improved spacing on Discover, Notifications, and Profile screens.
  - Added `CommentDots` icon to the icon library.
- **Map flow improvements** (`bb348f8` + interactive map line):
  - Map screen can auto-select a studio when opened from studio detail.
  - Interactive map experience includes studio markers and popup/card details.
- **Auth resilience hardening** (`07f17ed`):
  - Session bootstrap now preserves local login on temporary offline/network errors.
  - Logout is now restricted to real auth failures (`401/403`).

### Web (LYBR-web)
- **Interactive map feature** (`feature/interactive_map` merge + Feb 17 commits):
  - Added map container and marker/popup UI for studios.
  - Added dedicated map page with studio fetching + filters integration.
  - Added cleanup logic for map markers/popups on unmount.
- **Media upload improvements** (Feb 17 commits):
  - Avatar upload flow with compression.
  - Studio gallery upload/edit/delete support in studio forms.
  - Supabase URL validation utilities and related DTO updates.

### Platform history
- **Mobile app introduction** (Jan 31): React Native + Expo app launched for artist flows (discover, booking, payments, bookings management, reviews).

_Last synchronized with commits on: 2026-03-13_

## 1. Vision & Product Scope
- **Goal**: Build a booking platform where artists discover recording/creation studios, request sessions, and manage collaboration logistics with hosts.
- **Market Strategy**: Launch as a **French-first marketplace** (France 🇫🇷 only) for the first 2 years, then expand worldwide in Phase 3.
- **Primary actors**: `artist`, `host`, `admin` (reserved for moderation & ops).
- **Guiding principles**: secure authentication, predictable booking lifecycle, transparent pricing/payments, messaging-first collaboration, cross-platform reach (web + mobile).

## 2. Architecture Snapshot (Current State)
### Backend (`LYBR-api`)
- NestJS 11 w/ Prisma ORM, PostgreSQL datastore.
- Auth module: JWT-based register/login/me endpoints, bcrypt hashing, role-aware guard layer.
- Studios module: 
  - Host-only creation with equipment support (nested create).
  - Public listing with host metadata and future slots count; supports query filters: `city`, `minPrice`, `maxPrice`, `equipments`, `search`, **`hostId`** (new — returns only that host's studios). Response includes `_count.bookings` and `_count.reviews`.
  - Enriched `/studios/:id` (host + equipment + future slots + latest reviews).
  - Full CRUD: `POST`, `GET`, `PUT /:id`, `DELETE /:id` with ownership guards.
  - Slot CRUD with overlap prevention + booked-slot edit guard.
- Bookings module: artists can request partial slots (flexible start/duration), hosts confirm/cancel (status tied to `BookingStatus` enum), slot availability toggles automatically, and `GET /bookings` supports pagination + filters.
  - **Slot Splitting**: When payment succeeds, the booked time range is carved out of the original slot. Up to 2 new slots (before/after) are created. Pieces < 1 hour are discarded.
- Reviews module: artists can review studios after confirmed bookings pass, with rating (1-5) and optional comment. Auto-updates studio average rating.
- Users module: profile management (view/edit), password change, public profile lookup.
- Payments module: Stripe integration with session-based flow (`create-session` → payment → `confirm-session`). Booking created only after payment succeeds. Includes slot splitting logic.
- Lists module: `StudioList` and `StudioListItem` models. List CRUD (create/read/update/delete) with ownership guards. Studio-scoped endpoints: toggle favorite, add to lists, remove from list, list status check, batch favorites check. Default "Favoris" list auto-created on first use. Delete protection (cannot delete list with studios).
- Prisma schema models: `User`, `Studio`, `Equipment`, `Slot`, `Booking`, `Review`, `Conversation`, `Message`, `ConversationParticipant`, `StudioList`, `StudioListItem`.
- Testing scaffold: default e2e sample (`test/app.e2e-spec.ts`).

### Database
- Dockerized PostgreSQL (`LYBR-infra/docker-compose.yml`), seeded via Prisma migrations.
- Schema includes enums: `BookingStatus`, `PaymentStatus`, `UserRole`.

### Infrastructure (`LYBR-infra`)
- Compose stack: `postgres`, `redis`, `minio`. Redis/MinIO are unused in code today but earmarked for caching/sessions and file storage.

### Web Frontend (`LYBR-web`)
- React + Vite + TailwindCSS with custom design system.
- **Design System**:
  - Colors: Primary (#FB350E red), Dark (#29235C purple), Light (#F2F4F5).
  - Typography: Satoshi (body), Kaushan Script (display titles via `font-display`).
  - Reusable UI components: Button, Card, Input, Textarea, Select, Alert, Modal.
- **Completed Features**:
  - Auth: Login/Register forms with JWT persistence.
  - Discover Studios: Grid of StudioCards with slots count badges.
  - Search & Filters: Real-time filtering by city, price range (dual slider), and equipment.
  - Studio Detail Page: Hero image, equipment display, reviews, booking widget.
  - Flexible Booking Modal: Clean dropdown-based time selection (start/end) with auto-calculated duration.
  - Host Dashboard: My Studios list, Create/Edit studio forms with EquipmentSelector.
  - Bookings Board: Kanban-style board with list/calendar toggle, pending/confirmed/cancelled columns, review submission for past bookings. Booking cards are clickable and navigate to the detail page.
  - Booking Detail Page: Full two-column layout (`/bookings/:bookingId`) with studio hero image, contact card (email + phone), review display (star ratings), payment breakdown (total / 15% commission / 85% earnings), refund info, and role-aware action buttons (approve/decline for hosts, write review for artists). Fully internationalized (FR/EN).
  - Bookings Calendar: Monthly calendar view with booking indicators, day selection panel, status badges.
  - Reviews: Submit reviews with star rating from bookings board, display on studio detail page, success animation, reviewed badge display.
  - Profile: View profile with stats, edit profile form, password change modal.
  - Navbar: Role-aware navigation with active state detection.
  - Favorites & Lists: FavoriteButton on studio cards and detail pages, SaveToListModal with inline list creation, MyListsPage (`/lists`) and ListDetailPage (`/lists/:listId`), useFavorites hook with batch check and optimistic updates. Toast notifications with list names, delete protection for non-empty lists.
  - Guest Mode: Unauthenticated browsing via GuestShell layout with login prompts on booking actions.
  - 24-hour Time Format: All booking components use 24h display (French convention).
  - i18n: Full French/English internationalization with browser detection and language switcher (flag icons).
- **Component Library**:
  - `StudioCard` - Reusable studio preview card.
  - `StudioForm` - Shared form for create/edit with equipment.
  - `EquipmentSelector` - Airbnb-style picker with categories and quantities.
  - `EquipmentDisplay` - Grouped display for studio detail page.
  - `BookingModal` - Dropdown-based time selection (start/end) with auto-calculated duration badge.
  - `BookingsCalendar` (web) - Monthly/weekly calendar view with booking indicators and day selection panel.
- `BookingsCalendar` (mobile) - React Native month/week calendar with status dots, time grid, and selected day panel.
  - `ReviewModal` - Star rating picker with success animation.
  - `RefundModal` - Refund confirmation with tiered policy display and amount calculation.
  - `SearchFilters` - Real-time search bar with expandable filters panel.
  - `PriceRangeSlider` - Dual-thumb slider for min/max price (€/h).
  - `LanguageSwitcher` - Flag-based FR/EN language toggle.
  - `MiniStudioMap` - Inline map preview for studio location.
  - `FavoriteButton` - Heart toggle with list icon support and animated feedback.
  - `SaveToListModal` - Modal for saving studios to lists with checkboxes, inline creation, and icon picker.
  - `StarRating` - Filled/unfilled star display for review ratings.
  - Icons system via Font Awesome (centralized in `components/icons/index.jsx`).
- **i18n System**:
  - react-i18next with browser language detection.
  - Translation files: `src/i18n/locales/en.json`, `src/i18n/locales/fr.json`.
  - Date formatting with date-fns locale support.

### Mobile (`LYBR-mobile`)
- React Native + Expo mobile app is actively implemented and shipped in MVP scope.
- Core delivered flows: authentication, discover, studio details, bookings, notifications, profile, booking/payment flow, reviews/refunds.
- **Host view fully implemented** (Feb 2026): complete `(host)` route group with 5-tab navigation, studio CRUD (4-step form with image upload to Supabase), slot management (calendar + modal time picker), bookings management (approve/decline), notifications, and profile edit. Role-based routing dispatches hosts vs artists post-login.
- Recent delivered polish: map UX, tab bar route-aware behavior, and improved auth/session reliability under network instability.
- **Color system migration** (Feb 2026): all screens now use centralized theme tokens from `src/theme/colors.ts` instead of hardcoded hex values. Skeleton loading placeholders added to key list views.
- **Refund card redesign** (Feb 2026): tinted background cards with contextual colors and clear cancellation messaging on both artist and host booking detail pages.
- **Bookings Calendar** (Mar 2026): shared `BookingsCalendar` component with month view (status dots, booking counts) and week view (time grid with positioned blocks). List/Calendar toggle on both artist and host booking screens. Calendar utilities ported from web to TypeScript (`calendarUtils.ts`).
- **QR code verification** (Mar 2026): hosts scan a QR code from the artist's booking screen to verify identity at check-in. Camera overlay with sound effects and haptic feedback.
- **Guest browsing** (Mar 2026): unauthenticated users can explore the Discover tab without an account. Booking actions require login via Alert prompt.
- **French equipment names** (Mar 2026): studio detail pages display equipment in French instead of raw English keys.
- **Favorites & Lists** (Mar 2026): `FavoriteButton` with animated scale bounce, `SaveToListBottomSheet` for saving studios to lists, `useFavorites` hook with batch check. Integrated on Discover and studio detail screens. My Lists and List Detail screens accessible from profile. Same feature parity as web.

## 3. Completed Milestones
- ✅ Local infra bootstrap with Docker (Postgres, Redis, MinIO).
- ✅ Prisma schema + initial migration (`20251017155859_init`).
- ✅ AuthN/AuthZ flow (register/login/me, JWT guard, role decorator & guard).
- ✅ Studios API with full CRUD (create, read, update, delete) + ownership guards.
- ✅ Equipment model and nested create/update in studio endpoints.
- ✅ Studio details endpoint w/ slots, reviews, equipment, host info.
- ✅ Slot management with overlap prevention and booked-slot protection.
- ✅ Bookings module (artist request with flexible times, host approval/cancel).
- ✅ Search & filter endpoint (city, price range, equipment, text search).
- ✅ Filter options endpoint for dynamic dropdown/slider data.
- ✅ React frontend with TanStack Query + Axios API client layer.
- ✅ Custom design system (colors, typography, component library).
- ✅ Discover page with StudioCard grid and real-time search/filters.
- ✅ Studio detail page with equipment display and booking widget.
- ✅ Flexible BookingModal for partial slot booking.
- ✅ Host studio management (create, edit with pen icon, delete).
- ✅ EquipmentSelector component (Airbnb-style with icons).
- ✅ Bookings board with Kanban columns.
- ✅ Prisma seed script for demo data.
- ✅ Reviews API and display on studio detail page.
- ✅ Profile pages (view/edit) with password change.
- ✅ i18n internationalization (French/English) with react-i18next.
- ✅ Bookings calendar view with monthly navigation and day selection.
- ✅ Improved BookingModal with dropdown time selectors.
- ✅ Notifications system with polling (booking requests, confirmations, cancellations, reviews).
- ✅ Notification click navigation (to studio, bookings, calendar with date).
- ✅ Stripe payment integration (session-based flow, no orphan bookings).
- ✅ PaymentForm component with Stripe Elements.
- ✅ BookingWithPaymentModal (3-step: select → pay → success with navigation).
- ✅ Slot splitting on payment success (original slot carved, leftovers created).
- ✅ Refund system with tiered artist refunds (90%/75%/50%) and full host refunds (100%).
- ✅ RefundModal component with policy display and confirmation UI.
- ✅ Interactive map experience (web + mobile) with marker-based studio exploration.
- ✅ Avatar and studio image upload flows with Supabase-backed storage validation.
- ✅ Mobile tab bar visibility control and discover/map navigation polish.
- ✅ Mobile auth bootstrap resilience (prevents unintended logout on transient offline/network failures).
- ✅ **Mobile Host View**: complete `(host)` route group — My Studios (list/detail/create 4-step), Add Slots (calendar + modal time pickers), Bookings (list + approve/decline + detail), Notifications, Profile/Edit. Role-based post-login routing.
- ✅ **Backend `hostId` filter**: `GET /studios?hostId=<id>` now supported in `FilterStudiosDto`; `_count` (bookings, reviews) added to list response.
- ✅ **Web Booking Detail Page**: dedicated page at `/bookings/:bookingId` with two-column layout, studio hero, contact info (email + phone), review display (star ratings), payment breakdown (total / 15% fee / 85% earnings), refund/cancellation info, role-aware actions. Fully i18n.
- ✅ **Clickable booking cards** on web BookingsBoard with navigation to detail page.
- ✅ **Host review visibility**: `review` relation now included in host's `findAll` query; both roles see rating badges.
- ✅ **Mobile color system migration**: all screens use centralized theme tokens instead of hardcoded hex values.
- ✅ **Mobile skeleton loading**: shimmer placeholders on Discover, Bookings, and host studio screens.
- ✅ **Mobile refund card redesign**: tinted background cards with contextual messaging on artist and host booking detail pages.
- ✅ **Backend contact phone**: `GET /bookings/:id` now includes `phone` for both artist and host.
- ✅ **Price filter euro currency**: Discover price slider displays `€/h` instead of `$`.
- ✅ **Mobile Bookings Calendar**: shared month/week calendar component on both artist and host screens, with status dots, time-grid booking blocks, day selection panel, and List/Calendar toggle.
- ✅ **QR Code Verification** (mobile): host-side camera scanner and artist-side QR code display for session check-in, with sound effects and haptic feedback.
- ✅ **Guest Browsing Mode**: unauthenticated users can browse studios on web (GuestShell layout) and mobile (guest Discover tab) with login gates on booking actions.
- ✅ **24-hour Time Format** (web): all booking components switched from 12h to 24h display for French market.
- ✅ **French Equipment Names** (mobile): studio detail pages display translated equipment names.
- ✅ **Favorites & Studio Lists** (backend + web + mobile): StudioList/StudioListItem models, ListsModule with CRUD + batch check, FavoriteButton, SaveToListModal/BottomSheet, MyListsPage, ListDetailPage, useFavorites hook with optimistic updates. Pinterest-style custom lists with icons, delete protection for non-empty lists, real-time cache invalidation, i18n (FR/EN).

## 4. Operational Notes & Known Constraints
- **Environment**: copy `.env.example` → `.env`; default `DATABASE_URL` targets docker compose Postgres.
- **Prisma**: run `npm run prisma:migrate` for schema changes, `npm run prisma:generate` after DTO/model edits.
- **Backend dev**: `npm run start:dev` (requires DB up). Port 3000.
- **Frontend dev**: in `LYBR-web`, `npm run dev` (defaults to http://localhost:5174). Ensure API CORS whitelist includes frontend origin.
- **Testing**: only placeholder; real unit/e2e suites pending.
- **Redis/MinIO**: running but unreferenced; plan integration or remove to simplify until needed.

## 5. Roadmap & Next Steps
### Phase 1 – MVP Completion (Current)
_Backend_
1. ✅ **Slot management**: CRUD for studio availability with host ownership checks.
2. ✅ **Booking requests**: artist endpoint to request slot with flexible time selection.
3. ✅ **Studio CRUD**: Full create, read, update, delete with equipment support.
4. ✅ **Validation & guards**: role-based access, ownership verification.
5. ✅ **Search & filters**: City, price range, equipment filtering on studio list endpoint.
6. ✅ **Reviews API**: Artists can submit reviews after confirmed bookings pass (POST /reviews, GET endpoints, auto-rating update).
7. ✅ **Profile API**: GET /users/profile (own), GET /users/:id (public), PATCH /users/profile (update) with stats.

_Frontend_
1. ✅ **API client layer**: TanStack Query + Axios with token injection.
2. ✅ **Host dashboard**: Create/edit studios, equipment selector, slot management.
3. ✅ **Artist flow**: Discover studios, detail page, flexible booking modal.
4. ✅ **Bookings board**: Kanban view for managing booking statuses.
5. ✅ **Search UI**: Real-time filters (city, price range slider, equipment) on Discover page.
6. ✅ **Reviews UI**: Submit reviews from bookings board with star rating, success animation, and reviewed badge.
7. ✅ **Reviews display**: Show reviews on studio detail page with star ratings, reviewer info, and comments.
8. ✅ **Profile pages**: User profile view and edit with stats, bio, avatar, and password change.
9. ✅ **i18n**: Full French/English internationalization with language switcher and date localization.
10. ✅ **Bookings Calendar**: Monthly calendar view with list/calendar toggle, booking indicators, and day selection panel.
11. ✅ **BookingModal UX**: Redesigned with clean dropdown selectors for start/end times.
12. ✅ **Notifications**: Polling-based notifications with navigation to relevant pages.

_Infra & Ops_
1. ✅ Seed scripts for demo data via Prisma.
2. 🔲 Add unit/e2e test coverage for critical paths.

### Phase 2 – Payments & Messaging
_Backend_
1. ✅ **Stripe Integration** for card payments (France-optimized: 2.9% + €0.30/transaction). Session-based flow: `create-session` → payment → `confirm-session` (booking created only after payment succeeds).
2. ✅ **Refund System**: Artist cancellation (tiered: 90%/75%/50%), Host cancellation (100% refund) with RefundModal UI. Only available before session date.
3. ✅ **Host Payouts (IBAN-based)**: Simple manual payout system - hosts enter IBAN, platform tracks 15% fee / 85% host earnings, hosts request payouts (€50 min), admin processes via SEPA bank transfer weekly.
4. 🔲 **Chat via WebSockets**: artist↔host messaging (NestJS Gateway, Redis pub/sub), conversations/unread counts.
5. 🔲 Review entity ownership/permissions (admin override, audit logs).
6. 🔲 Real-time notifications with WebSocket (upgrade from polling).

_Frontend_
1. ✅ **Payment flow UI**: BookingWithPaymentModal (3-step flow), PaymentForm with Stripe Elements.
2. ✅ **Host payout dashboard**: Earnings overview with booking details modal (artist info, session time, payment breakdown: artist paid / platform fee 15% / host earnings 85%), payout request UI.
3. 🔲 In-app messaging (artist↔host chat) with Socket.io client, live thread list, composer, unread badges.
4. 🔲 Studio map integration: embed an interactive map on studio detail pages to visualize location pins and support directions.
5. 🔲 Accept/Decline booking directly from notification dropdown.
6. 🔲 WebSocket integration for real-time notifications.

_Infra_
1. Secure secrets management (.env templates for payment keys, S3/MinIO creds).
2. Evaluate background job runner (Bull queue w/ Redis) for notifications/emails.

### Phase 3 – Polish & Scale
- Profile management (avatars via MinIO/S3, bios, location).
- Reviews & ratings moderation.
- Analytics dashboards for admins (bookings volume, revenue).
- **Worldwide expansion** (EU/International beyond France).
- Mobile app parity (React Native or Flutter on top of existing API).
- CI/CD pipeline (GitHub Actions) running lint/test/build for api & web.
- Observability: structured logging, request tracing, basic metrics.

## 6. Immediate Task Backlog (Actionable Items)
| Priority | Area | Task | Status |
| --- | --- | --- | --- |
| P0 | Backend | Reviews endpoint (POST for artists, GET included in detail) | ✅ Done |
| P0 | Frontend | Reviews submission from bookings board | ✅ Done |
| P0 | Frontend | Reviews display on studio detail page | ✅ Done |
| P1 | Frontend | User profile page (view/edit) | ✅ Done |
| P1 | Backend | Profile update endpoint | ✅ Done |
| P1 | Backend | Password change endpoint | ✅ Done |
| P0 | Backend | Notifications API (CRUD, mark read) | ✅ Done |
| P0 | Frontend | NotificationBell component with polling | ✅ Done |
| P0 | Backend | Stripe payment integration (session-based flow) | ✅ Done |
| P0 | Frontend | BookingWithPaymentModal (3-step flow) | ✅ Done |
| P0 | Backend | Slot splitting on payment success | ✅ Done |
| P1 | Backend | Refund system (artist/host cancellation) | ✅ Done |
| P1 | Frontend | Host payout dashboard | ✅ Done |
| P1 | Backend | Host payouts (IBAN-based manual system) | ✅ Done |
| P1 | QA | Unit tests for booking lifecycle | 🔲 Pending |
| P1 | QA | E2E tests for auth + studio CRUD | 🔲 Pending |
| P2 | Frontend | Image upload (avatar + studio gallery) | ✅ Done |
| P2 | Backend | File upload endpoint with MinIO | 🔲 Pending |
| P2 | Infra | CI/CD pipeline setup | 🔲 Pending |

## 7. Collaboration & Coding Guidelines for Agents
- **Branching**: create feature branches per task; keep PRs scoped and reference this document in summaries.
- **Code style**: stick to existing lint/prettier configs; prefer concise helper comments only for non-trivial logic.
- **Testing**: add unit/e2e coverage alongside new features; ensure `npm test` and `npm run test:e2e` pass before merging.
- **Database changes**: modify `prisma/schema.prisma`, run `npm run prisma:migrate`, commit generated migration, regenerate client.
- **Security**: never log secrets; enforce guards & DTO validation on all routes; sanitize user-supplied JSON (address/location).
- **Documentation**: update README and this reference when feature scope changes; keep API contract examples up to date.
- **Frontend state**: centralize API URLs in config; handle token expiration gracefully (logout on 401).
- **Communication**: record assumptions/open questions in section 9 to maintain context for future contributors.

## 8. Quick Reference Commands
- **Infra up**: `cd LYBR-infra && docker-compose up -d`
- **Reset DB**: `npm run prisma:migrate` (apply) / `npx prisma migrate reset` (danger: wipes data)
- **Generate client**: `npm run prisma:generate`
- **Backend dev**: `npm run start:dev`
- **Frontend dev**: `npm run dev`
- **Open Prisma Studio**: `npm run prisma:studio`

## 9. Open Questions & Follow-ups
1. ✅ **DECIDED**: Stripe for payments (French market optimized, 2.9% + €0.30 per transaction, transparent fees).
2. Are Redis/MinIO mandatory for MVP, or can we postpone to reduce ops overhead?
3. ✅ **DECIDED**: React Native + Expo for mobile app (shipped with full artist + host flows).
4. ✅ **DECIDED**: Single French marketplace (France 🇫🇷 only for Phase 1, expand to EU/worldwide in Phase 3).
5. Define SLA for booking confirmations and cancellation policies.
6. ✅ **DECIDED**: Simple IBAN-based manual payouts (15% platform fee, 85% host share, €50 min, weekly SEPA transfers by admin). Stripe Connect deferred due to complexity.

---
_Keep this file updated at the end of each major task to maintain a shared project compass._
