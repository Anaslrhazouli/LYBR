# AGENTS.md

_Documentation refresh: 2026-03-13_

## Recent Pushes (2026-03-13)
- **Mobile Bookings Calendar** — shared `BookingsCalendar` component for React Native with month view (day cells with status-colored dots and booking counts) and week view (time grid 7am–11pm with positioned booking blocks). Includes selected day panel with booking cards, navigation (prev/next month/week, "Aujourd'hui" button), and role-aware status legend. Integrated into both artist and host booking screens with a List/Calendar toggle.
- **Calendar utilities** (`src/lib/calendarUtils.ts`) — ported from web: `generateCalendarDays`, `getWeekdayHeaders`, `getTimeBlockPosition`, `getOverlapGroups`. Monday-start weeks, French locale.
- **QR code verification** (mobile) — hosts can scan a QR code on the artist's booking detail page to verify identity at session check-in. Camera overlay with sound effects (success/error WAV) and haptic feedback. Artists see a generated QR code on their confirmed booking detail.
- **Guest browsing mode** — both web and mobile now allow unauthenticated users to browse studios and discover pages. Web uses a `GuestShell` layout with login prompts on booking actions. Mobile adds a "Continuer sans compte" button on onboarding/login, with a guest-accessible Discover tab.
- **French equipment names** — studio detail pages on mobile (artist + host) now display equipment names in French instead of raw English keys.
- **Logout redirects** — web redirects to `/discover` after logout (prevents stale authenticated pages). Mobile redirects to login screen on both artist and host profile logout.
- **24-hour time format** — all booking-related components on web (BookingModal, BookingsCalendar, SlotManager, BookingsBoard) now use 24h format (`14:00` instead of `2:00 PM`).
- **Rating filter enhancement** (web) — Discover page rating filter now also sorts results by available slot count for better relevance.
- **Navbar fix** (web) — removed stray closing `</div>` that broke layout.

## Recent Pushes (2026-02-23)
- **Web Booking Detail Page** (`/bookings/:bookingId`) — a rich, two-column detail page accessible by both hosts and artists. The left column features a studio hero image with a glass overlay, a contact card (avatar, email, phone), an artist review section with star ratings, and refund/cancellation info when applicable. The right column provides session details (date, time, computed duration), a payment breakdown showing the total amount, the 15% platform commission, and the host's 85% earnings, plus role-aware action buttons: hosts can approve or decline pending bookings or cancel confirmed ones via the RefundModal, while artists see a "Write Review" prompt for completed sessions.
- **Clickable booking cards** — cards on the BookingsBoard now navigate to the detail page on click, with `stopPropagation` on inline action buttons to avoid accidental navigation.
- **Host review visibility fix** — the `review` relation was missing from the host's `findAll` booking query, so rating badges never appeared for hosts. Now both roles see review scores on their booking cards.
- **Mobile color system migration** — all host and artist screens now use centralized theme tokens (`colors.dark`, `colors.primary`, `colors.surface`, etc.) instead of scattered hardcoded hex values, making future theme changes straightforward.
- **Mobile skeleton loading** — proper shimmer placeholders added to Discover, Bookings, and host studio list screens so users see structured loading indicators instead of blank screens.
- **Mobile refund card redesign** — the refund/cancellation info cards on both artist and host booking detail pages now use tinted backgrounds with contextual icon colors and clearer messaging: who cancelled, the refund percentage, and the refund amount.
- **Price filter currency** — the Discover page price range slider and filter pills now display `€/h` instead of `$`.
- **Phone icon** added to the centralized icon system (`faPhone` → `Phone` export).
- **Backend: contact phone** — the `GET /bookings/:id` endpoint now includes `phone` in both the artist and host select, so the booking detail page can display full contact information.

## Recent Pushes (2026-02-20)
- **Host mobile view** — complete `(host)` route group added to the mobile app (My Studios, Add Slots, Bookings, Notifications, Profile with 5-tab `HostTabBar`).
- **Role-based login redirect** (`login.tsx`) — hosts now land on `/(host)/my-studios`, artists on `/(tabs)/discover`.
- **Backend: `hostId` filter** added to `GET /studios` (`FilterStudiosDto`) — enables the mobile host view to fetch only the authenticated host's studios without triggering a `400 ForbiddenException`.
- **Backend: `_count`** (bookings, reviews) now included in the `GET /studios` list response.

## Project Goal
Build a booking platform where artists discover recording/creation studios, request sessions, and manage collaboration logistics with hosts.
**Market Strategy**: Launch as a **French-first marketplace** (France 🇫🇷 only) for the first 2 years, then expand worldwide.
**Primary Actors**: `artist`, `host`, `admin`.

## Tech Stack
- **Backend**: NestJS 11, Prisma ORM, PostgreSQL.
- **Frontend**: React, Vite, TailwindCSS, TanStack Query, Axios, react-i18next, date-fns.
- **Infra**: Docker Compose (Postgres, Redis, MinIO).

## Design System
- **Colors**: Primary `#FB350E` (red), Dark `#29235C` (purple), Light `#F2F4F5`.
- **Typography**: Satoshi (body via `font-sans`), Kaushan Script (display titles via `font-display`).
- **Icons**: Font Awesome via centralized icon system (`components/icons/index.jsx`).
  - **⚠️ STRICT RULE**: NEVER create inline SVGs. Always use icons from `components/icons/index.jsx`.
  - If an icon doesn't exist, add it to `components/icons/index.jsx` first, then import and use it.
  - Available icons: Bell, CalendarPlus, CheckCircle, CircleXmark, Star, Clock, Trash, Check, CheckDouble, Phone, Envelope, Euro, AlertTriangle, ArrowLeft, LocationDot, and all equipment/amenity icons.
- **UI Components**: Button, Card, Input, Textarea, Select, Alert, Modal (in `components/ui/`).
  - **⚠️ STRICT RULE**: BEFORE creating any new UI element, CHECK `components/ui/` for existing components.
  - **NEVER** create buttons with inline Tailwind classes. Always use `<Button variant="..." />` from `components/ui`.
  - Button variants: `primary` (dark bg), `secondary` (bordered), `accent` (red bg), `danger` (red bg), `ghost` (text only).
  - Button sizes: `sm`, `md`, `lg`.
  - For buttons inside modals, use `className="!rounded-lg !normal-case !tracking-normal"` to override pill shape.
  - Use `Input`, `Textarea`, `Select` for form fields.
  - Use `Card` for content containers.
  - Use `Alert` for error/success messages.
  - Use `Modal` for dialog overlays (or custom modals with consistent styling).

## Code Style & Best Practices
- **SOLID Principles**: Adhere to SOLID principles for scalable and maintainable code.
- **DRY (Don't Repeat Yourself)**: Avoid code duplication; extract reusable logic into helpers or components.
- **Security**:
    - Never log secrets.
    - Enforce guards & DTO validation on all routes.
    - Sanitize user inputs.
- **Testing**:
    - Add unit/e2e coverage for new features.
    - Ensure `npm test` passes before merging.
- **Database**:
    - Modify `prisma/schema.prisma` for DB changes.
    - Run `npm run prisma:migrate` to apply changes.
    - Run `npm run prisma:generate` to update the client.

## Current Context (MVP Phase)
- **Status**: Mid MVP. Core booking loop with payments is functional end-to-end.
- **Completed**:
    - ✅ Full Studios CRUD (create, read, update, delete) with equipment support.
    - ✅ Flexible booking system (dropdown time selection with auto-calculated duration).
    - ✅ Host dashboard (My Studios, create/edit forms, slot management).
    - ✅ Artist booking flow (Discover → Detail → Book → Pay).
    - ✅ Bookings board with Kanban columns + Calendar view toggle.
    - ✅ Bookings calendar with monthly navigation, booking indicators, day selection panel.
    - ✅ Design system with custom colors, fonts, and component library.
    - ✅ i18n internationalization (French/English) with language switcher.
    - ✅ Notifications system with polling (booking requests, confirmations, cancellations, reviews).
    - ✅ **Stripe Payment Integration** (session-based flow, booking created only after payment succeeds).
    - ✅ **Slot Splitting** on successful payment (original slot carved, leftover pieces created).
    - ✅ **Refund System** (artist tiered 90%/75%/50%, host full 100%, RefundModal UI). Only available before session date.
    - ✅ **Host Payouts** (IBAN-based manual system, 15% platform fee, 85% host share, €50 minimum, weekly SEPA transfers).
    - ✅ **Mobile Host View** — complete host experience on mobile: My Studios list/detail/create (4-step form), Add Slots (calendar + time pickers), Bookings (list + detail + approve/decline), Notifications, Profile. Role-based routing post-login (`host` → `/(host)/my-studios`, `artist` → `/(tabs)/discover`).
    - ✅ **Web Booking Detail Page** — dedicated page at `/bookings/:bookingId` with two-column layout (studio hero, contact info, review, payment breakdown, actions). Fully internationalized (FR/EN). Both host and artist roles supported with role-specific UI.
    - ✅ **Mobile Color System & Skeleton Loading** — unified theme tokens across all mobile screens, plus shimmer loading placeholders on key list views.
    - ✅ **Refund Card Redesign** (mobile) — tinted background cards with contextual colors and clear cancellation messaging on both artist and host booking detail pages.
    - ✅ **Mobile Bookings Calendar** — shared month/week calendar view on both artist and host booking screens, with day selection panel, status dots, time-grid booking blocks, and List/Calendar toggle.
    - ✅ **QR Code Verification** (mobile) — host-side camera scanner and artist-side QR code display for session check-in identity verification, with sound effects and haptic feedback.
    - ✅ **Guest Browsing Mode** — unauthenticated users can browse studios on both web (GuestShell) and mobile (guest Discover tab) with login prompts on booking actions.
    - ✅ **24-hour Time Format** — all web booking components switched from 12h to 24h time display.
    - ✅ **French Equipment Names** — mobile studio detail pages display translated equipment names.
- **Immediate Priorities**:
    1. **Testing**: End-to-end testing of full booking + payout flow.
    2. **Polish**: Error handling, loading states, edge cases.
- **Phase 2 Backlog**:
    - Accept/Decline booking directly from notification dropdown.
    - Real-time notifications with WebSocket.
    - Chat system between artists and hosts.

## Key Components Reference

### Backend Endpoints
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/auth/register` | Register new user | Public |
| POST | `/auth/login` | Login user | Public |
| GET | `/auth/me` | Get current user | Auth |
| POST | `/studios` | Create studio | Host |
| GET | `/studios` | List all studios (filters: city, price, equipment, search, **hostId**) | Public |
| GET | `/studios/filters/options` | Get filter options (cities, price range, equipment) | Public |
| GET | `/studios/:id` | Studio detail (with slots, reviews, equipment) | Public |
| PUT | `/studios/:id` | Update studio | Host (owner) |
| DELETE | `/studios/:id` | Delete studio | Host (owner) |
| POST | `/studios/:id/slots` | Create availability slot | Host |
| GET | `/studios/:id/slots` | Get studio slots | Public |
| PUT | `/studios/slots/:slotId` | Update slot | Host (owner) |
| DELETE | `/studios/slots/:slotId` | Delete slot | Host (owner) |
| POST | `/bookings` | Request booking | Artist |
| PATCH | `/bookings/:id/status` | Confirm/cancel booking | Host |
| GET | `/bookings` | List bookings (paginated, filterable, includes review) | Auth |
| GET | `/bookings/:id` | Booking detail (studio, artist/host contact with phone, review, paymentHistory) | Auth |
| POST | `/reviews` | Create review for completed booking | Artist |
| GET | `/reviews/studio/:studioId` | Get studio reviews | Public |
| GET | `/reviews/my` | Get user's reviews | Auth |
| GET | `/reviews/check/:bookingId` | Check if booking is reviewable | Auth |
| GET | `/users/profile` | Get current user profile | Auth |
| PATCH | `/users/profile` | Update current user profile | Auth |
| POST | `/users/change-password` | Change password | Auth |
| GET | `/users/:id` | Get public user profile | Public |
| POST | `/payments/create-session` | Create payment session (no booking yet) | Artist |
| POST | `/payments/confirm-session` | Confirm payment and create booking | Artist |
| POST | `/payments/webhook` | Handle Stripe webhooks | Public |
| POST | `/payments/refund` | Request refund for booking | Auth |
| POST | `/payouts/iban` | Save host IBAN details | Host |
| GET | `/payouts/earnings` | Get earnings summary and history | Host |
| POST | `/payouts/request` | Request manual payout | Host |
| GET | `/payouts/admin/pending` | List pending payout requests | Admin |
| POST | `/payouts/admin/:id/process` | Mark payout as processed | Admin |
| POST | `/payouts/admin/:id/reject` | Reject payout request | Admin |

### Frontend Pages
| Route | Component | Description |
|-------|-----------|-------------|
| `/discover` | DiscoverStudios | Browse all studios |
| `/studios/:id` | StudioDetailPage | Full studio view with booking |
| `/studios/:id/edit` | EditStudioPage | Edit studio form (host) |
| `/my-studios` | MyStudios | Host's studio list |
| `/create-studio` | CreateStudioPage | New studio form |
| `/bookings` | BookingsBoard | Kanban booking manager |
| `/bookings/:bookingId` | BookingDetailPage | Full booking detail (host + artist) |
| `/profile` | ProfilePage | User profile view |
| `/profile/edit` | EditProfilePage | Edit profile & password |
| `/host/payouts` | HostPayouts | Host earnings dashboard with booking details modal |
| `/host/payouts/setup` | PayoutSetup | IBAN setup form for hosts |

### Reusable Components
- `StudioCard` - Studio preview card with slots badge.
- `StudioForm` - Shared create/edit form with equipment.
- `EquipmentSelector` - Airbnb-style equipment picker.
- `EquipmentDisplay` - Grouped equipment view for detail page.
- `BookingModal` - Dropdown-based time selection (start/end) with duration badge.
- `BookingWithPaymentModal` - Full booking + payment flow (3 steps: select time → pay → success).
- `PaymentForm` - Stripe Elements card input with validation.
- `BookingsCalendar` (web) - Monthly/weekly calendar view with booking indicators and day panel.
- `BookingsCalendar` (mobile) - React Native month/week calendar with status dots, time grid, and selected day panel.
- `ReviewModal` - Star rating picker with success animation.
- `SearchFilters` - Real-time search with expandable filters panel.
- `PriceRangeSlider` - Dual-thumb slider for min/max price (€/h).
- `LanguageSwitcher` - Flag-based FR/EN language toggle.
- `RefundModal` - Refund confirmation with tiered policy display and amount calculation.
- `StarRating` - Filled/unfilled star display for review ratings.

## Collaboration
- **Branching**: Create feature branches per task.
- **Commits**: Keep PRs scoped and reference `PROJECT_REFERENCE.md`.

## Database Schema & Interaction
The project uses **Prisma ORM** with **PostgreSQL**.

### Key Models
- **User**: Handles authentication and profile data. Roles: `artist`, `host`, `admin`.
- **Studio**: Managed by hosts. Contains details like price, location, and equipment.
- **Equipment**: Belongs to Studio. Has name, category, quantity.
- **Slot**: Availability blocks for studios.
- **Booking**: Links an `artist` to a `studio` for a specific time range. Statuses: `pending`, `confirmed`, `cancelled`.
- **Review**: Ratings and comments for completed bookings.

### Slot Splitting Logic (Partial Booking)
When an artist books only part of a slot, the system automatically splits the availability:

**Example**: Slot 10 AM → 10 PM, Artist books 1 PM → 3 PM
- Original slot is **deleted**
- Two new slots are created:
  - **Left piece**: 10 AM → 1 PM (available)
  - **Right piece**: 3 PM → 10 PM (available)
- The booking occupies 1 PM → 3 PM

**Rules**:
- Leftover pieces smaller than 1 hour are discarded (not practical to book)
- Slot splitting happens when payment succeeds (via `confirmBookingAfterPayment`)
- On cancellation, split pieces remain as-is (no merge logic)

### Backend Interaction
- **Access**: Use the `PrismaService` (extends `PrismaClient`) injected into other services.
- **Workflow**:
    1.  Define/Update models in `prisma/schema.prisma`.
    2.  Run `npm run prisma:migrate` to update the DB schema.
    3.  Run `npm run prisma:generate` to update the TypeScript client.
    4.  Use DTOs to validate incoming data before passing to Prisma.
- **Example**:
    ```typescript
    // Fetching a studio with relations
    const studio = await this.prisma.studio.findUnique({
      where: { id },
      include: { slots: true, reviews: true, equipments: true },
    });
    ```

## Frontend Guidelines
Respect that:
> You tend to converge toward generic, "on distribution" outputs. In frontend design, this creates what users call the "AI slop" aesthetic. Avoid this: make creative, distinctive frontends that surprise and delight.

**Focus on**:
- **Typography**: Use Satoshi for body, Kaushan Script for display. Avoid generic fonts.
- **Color & Theme**: Commit to the established palette. Primary (#FB350E) for accents, Dark (#29235C) for text.
- **Motion**: Use CSS animations and transitions. Focus on page load reveals and micro-interactions.
- **Backgrounds**: Create depth with subtle patterns or gradients, not flat colors.

**Avoid**:
- Overused font families (Inter, Roboto, Arial)
- Clichéd color schemes (purple gradients on white)
- Predictable layouts and cookie-cutter patterns
- **Inline SVGs** - Always use `components/icons/index.jsx`

## Quick Reference Commands
```bash
# Infrastructure
cd LYBR-infra && docker-compose up -d

# Backend
cd LYBR-api
npm run start:dev          # Dev server (port 3000)
npm run prisma:migrate     # Apply migrations
npm run prisma:generate    # Regenerate client
npm run prisma:studio      # Open Prisma Studio

# Frontend
cd LYBR-web
npm run dev                # Dev server (port 5174)
```
