# LYBR — Product Roadmap

## Overview

This document outlines the LYBR platform roadmap across three major versions. Features are grouped by strategic theme and ordered by implementation dependency. Each version builds on the previous one without requiring breaking changes to existing functionality.

| Version | Theme | Scope |
|---|---|---|
| **V2** | Foundation & Retention | Complete half-built systems, add high-value features with low architectural risk |
| **V3** | Major Features | New infrastructure, schema migrations, external integrations |
| **V4** | Strategic & Complex | New business models, infrastructure overhauls, premium features |

---

# V2 — Foundation & Retention

**Goal:** Ship features that complete what's already started, fix real pain points for both artists and hosts, and increase platform retention. All V2 features build on existing architecture — no new real-time infrastructure, no breaking schema changes.

---

## 1. Real Push Notifications

**Why:** `expo-notifications` is already installed in the mobile app and registered in `app.json`. The `NotificationsService` only writes database records — nothing ever reaches the user's phone. Artists and hosts miss booking confirmations and cancellations unless they open the app.

**What changes:**

*API (`LYBR-api`)*
- Add `expoPushToken: String?` to the `User` model in `prisma/schema.prisma`
- Add `PATCH /users/push-token` endpoint — called by the app on login to register the device token
- In `src/notifications/notifications.service.ts`, after creating every DB notification, fire an Expo push via the [Expo Push API](https://api.expo.dev/v2/push/send). No SDK needed — a plain `fetch` POST.
- Use the existing notification type + i18n title/message keys to build the push payload

*Mobile (`LYBR-mobile`)*
- On login success in `authStore.ts`, call `expo-notifications` `registerForPushNotificationsAsync()` and send the token to `PATCH /users/push-token`
- Handle foreground notifications with `expo-notifications` listener
- Add notification permission prompt on first launch (not blocking, gracefully degrades)

**Notification types already covered by existing system:**
- `booking_request` → host gets push when artist books
- `booking_confirmed` → artist gets push when host confirms
- `booking_cancelled` → both parties get push on cancel
- `review_received` → host gets push when artist reviews
- `slot_reminder` → artist gets push 24h before session (currently never fired — fire it here)

---

## 2. Slot Restoration on Cancellation

**Why:** When a booking is cancelled, the slot time windows are permanently lost. Hosts have to manually recreate availability. The code explicitly comments *"we don't restore slots on cancel"* — this is a known gap that costs hosts revenue.

**What changes:**

*API (`LYBR-api`)*
- In `src/bookings/bookings.service.ts` `updateStatus()`, when `dto.status === 'cancelled'`:
  - Find the slot that originally contained the booking's time window (`start <= booking.slotStart AND end >= booking.slotEnd AND studioId = booking.studioId`)
  - Set `isBooked = false` on that slot
  - Note: split pieces created by `splitSlotOnConfirm` cannot be auto-merged — only the single original slot that contains the time window is restored
- If no containing slot is found (slot was deleted), create a new one: `{ start: booking.slotStart, end: booking.slotEnd, studioId, isBooked: false }`

**Business rule:** Slot restoration only applies to `confirmed → cancelled` transitions, not `pending → cancelled` (pending bookings don't lock slots).

---

## 3. Messaging System (V1 — REST / Polling)

**Why:** Artists and hosts have no way to communicate before or after a booking. The database schema is fully ready (`Conversation`, `ConversationParticipant`, `Message` models all exist in `schema.prisma`) — just no backend or frontend implementation. V2 ships a REST-based version that works perfectly. V3 upgrades it to WebSockets for real-time delivery.

**What changes:**

*API (`LYBR-api`) — new module `src/conversations/`*

Endpoints:
```
POST   /conversations                         Create or retrieve conversation between two users
GET    /conversations                         List all conversations for current user (with last message preview)
GET    /conversations/:id/messages            Paginated message history
POST   /conversations/:id/messages            Send a message
PATCH  /conversations/:id/messages/:msgId/read  Mark as read
```

Key logic:
- `POST /conversations` — upsert: if a conversation already exists between the two users, return it. Otherwise create one with both participants. Linked to a `bookingId` for context (artist messages host from their booking detail).
- Messages ordered by `createdAt DESC`, paginated (cursor-based)
- Conversation list returns `lastMessage` + unread count per thread
- Only conversation participants can read/write messages (`ForbiddenException` otherwise)

*Web (`LYBR-web`)*
- Conversation list page: `/messages` — thread list with last message preview, unread count badge
- Thread view: message bubbles, text input, send button
- "Message host" button on `StudioDetailPage.jsx` and `BookingDetailPage.jsx`
- Poll `GET /conversations/:id/messages` every 10 seconds when thread is open

*Mobile (`LYBR-mobile`)*
- New tab in both `(tabs)` and `(host)` navigation: Messages
- Thread list screen + message thread screen
- "Message host" button on booking detail and studio detail screens
- Same 10-second polling approach

**V3 upgrade path:** Add `@nestjs/websockets` gateway on top — same DB, same endpoints, just push events instead of polling. Zero data migration.

---

## 4. Search by Available Date

**Why:** Artists know *when* they want to record. Currently there is no way to filter studios by a specific date — the Discover page only shows studios with any future slot. A date picker filter is a core booking UX feature that directly reduces drop-off.

**What changes:**

*API (`LYBR-api`)*
- Add `availableDate?: string` (ISO date string `YYYY-MM-DD`) to `FilterStudiosDto` in `src/studios/dto/filter-studios.dto.ts`
- In `src/studios/studios.service.ts` `list()`: when `availableDate` is set, add a `WHERE` clause to only return studios that have at least one non-booked slot on that date:
  ```
  slots: { some: { isBooked: false, start: { gte: startOfDay(date) }, end: { lte: endOfDay(date) } } }
  ```

*Web (`LYBR-web`)*
- Date picker in `SearchFilters.jsx` (after city/price filters)
- Sends `?availableDate=2026-03-15` param

*Mobile (`LYBR-mobile`)*
- Date picker in Discover filter bar (calendar modal)

---

## 5. Favorites / Saved Studios

**Why:** Artists who browse studios have no way to save one for later. This is a basic engagement feature that increases return visits and conversion.

**What changes:**

*API (`LYBR-api`)*
- New `Favorite` model in `schema.prisma`:
  ```prisma
  model Favorite {
    userId    String
    studioId  String
    createdAt DateTime @default(now())
    user      User     @relation(onDelete: Cascade)
    studio    Studio   @relation(onDelete: Cascade)
    @@id([userId, studioId])
  }
  ```
- Endpoints on `StudiosController`:
  - `POST /studios/:id/favorite` — toggle on (artist only)
  - `DELETE /studios/:id/favorite` — toggle off
  - `GET /studios/favorites` — list favorited studios with full studio data

- In `list()` response, add `isFavorited: boolean` field (when user is authenticated)

*Web (`LYBR-web`)*
- Heart icon on every studio card and studio detail page
- Filled/outlined state based on `isFavorited`
- Saved studios accessible from profile page

*Mobile (`LYBR-mobile`)*
- Same heart button on studio cards in Discover and on studio detail screen
- "Saved" section on Profile tab

---

## 6. Host Dashboard with Earnings Charts

**Why:** The `/payouts/earnings` endpoint already returns all the data needed — total earnings, per-booking amounts, history. There are just no charts anywhere. Hosts have no visual sense of growth or occupancy.

**What changes:**

*API (`LYBR-api`)*
- Extend `GET /payouts/earnings` response to include `monthlyBreakdown: { month: string, earnings: number, bookings: number }[]` — computed from existing booking data, last 12 months

*Web (`LYBR-web`)*
- Install `recharts` (lightweight, React-native)
- In `HostPayouts.jsx`:
  - Bar chart: monthly earnings (last 12 months)
  - Line chart: bookings per month
  - KPI cards: total earnings, pending payout, completion rate (confirmed / total bookings)
  - Top performing studio (if host has multiple studios)

*Mobile (`LYBR-mobile`)*
- Install `victory-native` (Expo-compatible)
- Same charts on the Host Profile tab

---

## 7. Host Response to Reviews

**Why:** Hosts can receive reviews but can't reply. A public host response is a major trust signal for artists reading reviews — it shows the host is engaged and professional. Standard on every marketplace (Airbnb, Booking.com, etc.).

**What changes:**

*API (`LYBR-api`)*
- Add to `Review` model: `hostReply: String?` + `hostRepliedAt: DateTime?`
- New endpoint: `PATCH /reviews/:id/reply` — host only, must own the studio the review is for
- `GET /reviews/studio/:studioId` already returns reviews — add `hostReply` and `hostRepliedAt` to response

*Web (`LYBR-web`)*
- On `StudioDetailPage.jsx`, below each review: show host reply if exists, or "Reply" button if user is the host
- Reply input appears inline

*Mobile (`LYBR-mobile`)*
- Same display on studio detail screen
- Host can reply from the Reviews section of their studio management screen

---

## 8. Artist Portfolio / Links

**Why:** Hosts want to know who is booking their studio. Artists have `bio` but no way to share their work — no SoundCloud, Spotify, Instagram, or website. One-line schema change with meaningful community impact.

**What changes:**

*API (`LYBR-api`)*
- Add `links: Json?` to `User` model: `{ soundcloud?: string, spotify?: string, instagram?: string, youtube?: string, website?: string }`
- Exposed via `PATCH /users/profile` (update) and `GET /users/:id` (public read)

*Web + Mobile*
- Social link icons on public profile pages and on booking cards visible to hosts
- Link form in profile edit screen

---

## 9. Public Artist Profiles

**Why:** `GET /users/:id` already exists but returns minimal data. A proper public profile page lets hosts vet artists, creates a community layer, and encourages artists to complete their profiles.

**What changes:**

*API (`LYBR-api`)*
- Extend `GET /users/:id` response for artist profiles: `{ name, avatarUrl, bio, links, location, totalBookings, memberSince, recentReviews (written by them), verified }`
- No private data exposed (no email, phone, bookingIds of others)

*Web (`LYBR-web`)*
- New page `/artists/:id` — avatar, name, bio, links, stats, reviews written
- Accessible from any booking card (host view) or studio review

*Mobile (`LYBR-mobile`)*
- New screen navigable from booking detail (host taps artist name) and from reviews on studio detail

---

## 10. Booking Notes Field

**Why:** Artists often need to communicate setup requirements — *"I need a vocal booth configured"*, *"arriving 15 min late"*. Currently there is no field for this. One-line schema change with high trust impact.

**What changes:**

*API*
- Add `notes: String?` to `Booking` model
- Accepted in `POST /bookings` body
- Shown to host on booking detail view

*Web + Mobile*
- Optional textarea in the booking flow (step 1, below time selection)
- Displayed on booking detail card for the host

---

## 11. Verified Host Badge

**Why:** Artists choosing between two similar studios have no trust signal beyond ratings. A "Verified" badge (manually set by admin for now, automated in V3) signals an established, reliable host.

**What changes:**

*API*
- Add `verified: Boolean @default(false)` to `User` model
- New endpoint: `PATCH /users/:id/verify` (admin role only) — sets `verified=true`

*Web + Mobile*
- Checkmark badge on studio cards, studio detail pages, and host profiles
- Filterable in Discover (optional: "Show verified studios only")

---

## 12. "Available This Week" Badge on Studio Cards

**Why:** Studio cards show name, price, rating — but not whether there are any bookable slots soon. Adding *"5 slots this week"* or *"Next available: Friday"* increases click-through without any API change (slot data is already in the response).

**What changes:**

*Web + Mobile only (no backend change)*
- Compute from `studio.slots` (already returned by `GET /studios`):
  - Count slots with `start` within the next 7 days and `isBooked = false`
  - If > 0: show green pill *"3 slots this week"*
  - If 0 but slots exist in the future: show *"Next: [date]"*
  - If no slots: show *"No availability"* in muted color

---

## V2 — Build Order

| Step | Features | Rationale |
|---|---|---|
| 1 | Push notifications | High impact, `expo-notifications` already installed |
| 2 | Slot restoration + Booking notes | Quick backend fixes, data integrity |
| 3 | Favorites + Search by date | Core discovery improvements |
| 4 | Host review reply + Verified badge + Available badge | Trust signals, no infra needed |
| 5 | Artist portfolio + Public profiles | Community layer |
| 6 | Messaging system (REST polling) | Largest V2 feature, needs other UX stable first |
| 7 | Earnings charts | Polish, chart library install |

---

---

# V3 — Major Features

**Goal:** Features that require new infrastructure (WebSockets, email service, OAuth), careful database migrations, or significant new UI sections. Admin UI leads V3 because both Featured Studio Placement and Verified Badge automation depend on it.

---

## 1. Admin UI

**Why it leads V3:** Featured placement, verified badge automation, and payout management all need an admin interface. Build it first so the rest of V3 can use it.

**Scope:**
- New web section `/admin` — protected by `admin` role (already exists in the auth system)
- **Payouts dashboard:** table of pending payout requests, approve/reject buttons, IBAN display (currently only accessible via raw API calls)
- **User management:** search users, toggle `verified`, view booking history
- **Studio management:** toggle `featured`, view reports
- **Platform stats:** total bookings, revenue, active studios, new users (last 30 days)

**Tech:** React + TanStack Query (same stack as the rest of the web app). No new dependencies needed.

---

## 2. Messaging — Real-Time Upgrade

**Why V3:** V2 ships REST polling. V3 upgrades the same system to WebSockets — zero data migration, same endpoints enhanced.

**What changes:**
- Add `@nestjs/websockets` + `socket.io` gateway to the API
- On `POST /conversations/:id/messages`, emit a `new_message` socket event to the recipient
- Web and mobile switch from polling to socket subscription when a thread is open
- Polling remains as fallback for background/offline scenarios

---

## 3. Rating Breakdown

**Why V3:** This is a breaking schema change. The current `Review` model only has a single `Int rating`. A migration that adds sub-ratings affects every place reviews are displayed across API, web, and mobile. Needs careful rollout.

**What changes:**
- Replace `Int rating` on `Review` with: `soundQuality: Int`, `equipment: Int`, `cleanliness: Int`, `valueForMoney: Int` (all 1–5). Keep `Int rating` as the computed average for backward compatibility.
- Data migration: existing reviews get `null` on all sub-ratings, `rating` preserved
- `updateStudioRating()` averages across the overall `rating` field (unchanged)
- UI: star picker for each sub-category in ReviewModal. Breakdown chart on studio detail.

---

## 4. Google / Apple Sign-In

**Why V3:** `expo-auth-session` is already installed on mobile (fast). But the API needs a new OAuth strategy, and Apple requires App Store entitlement review (submit early). External approval timelines make this unpredictable for V2.

**What changes:**
- API: `passport-google-oauth20` strategy + `POST /auth/google` and `POST /auth/apple` endpoints — upsert user by email, return JWT
- Mobile: configure `expo-auth-session` providers for Google and Apple
- Web: Google Identity SDK button, Apple JS SDK button
- Handle account merging: if user previously registered with email and now signs in with Google using the same email, link the accounts

---

## 5. Email Notifications

**Why V3:** Currently zero emails are sent. No booking confirmation, no reminder, no refund receipt. This is a significant trust gap but it requires a transactional email service setup (Resend or SendGrid) and HTML template design.

**Templates to build (minimum viable):**
1. Booking confirmed — sent to artist with studio name, date, address, host contact
2. Session reminder — 24h before `slotStart`, sent to artist
3. Refund processed — sent to artist with refund amount
4. Booking cancelled — sent to both parties with reason if provided

**What changes:**
- Install Resend SDK (or SendGrid) in the API
- Add `sendEmail()` helper to `NotificationsService` (alongside existing push notification helper)
- Call from all existing `notifyBooking*` helpers

---

## 6. Last-Minute Deals

**Why V3:** Slots 24–48h away that are still unbooked are dead revenue. A discount feature requires a small schema addition and a new discovery section.

**What changes:**
- Add `discountPercent: Int?` to `Slot` model (host sets this per slot, 0–50%)
- When `discountPercent` is set and `start` is within 48h, the computed booking price is reduced
- New `GET /studios/last-minute` endpoint: slots with `discountPercent != null` and `start` within 48h
- New "Last-Minute Deals" section in Discover (below featured studios)

---

## 7. Featured Studio Placement

**Why it's last in V3:** Depends on Admin UI being built first (admin toggles the `featured` flag).

**What changes:**
- Add `featured: Boolean @default(false)` + `featuredUntil: DateTime?` to `Studio`
- In `studios.service.ts` `list()`: sort `featured=true` studios first, auto-un-feature after `featuredUntil`
- Admin UI toggle to set/unset featured status with expiry date
- "Featured" badge on studio cards in Discover

---

---

# V4 — Strategic & Complex

**Goal:** Features that open new business models, require infrastructure overhauls, or involve significant legal/product design work. These are planned now but executed after V3 is stable.

---

## 1. Stripe Connect — Automated Host Payouts

**Why V4:** This completely replaces the existing IBAN-based manual payout flow. Every existing host needs to re-onboard to a Stripe Express account. It's the right long-term architecture but it's a breaking migration for all current hosts.

**What it solves:**
- Eliminates the French-IBAN-only restriction instantly (Stripe Connect works internationally)
- Automates payouts — no admin manually processes bank transfers
- Hosts get paid faster (next business day vs. manual processing)
- Full Stripe dashboard for hosts: payout history, tax documents, dispute management

**What changes:**
- Remove `iban`, `ibanHolderName` from `User` — replaced by `stripeConnectAccountId`
- New host onboarding flow: Stripe Express account creation + KYC (handled by Stripe)
- On `confirmPaymentSession`, use Stripe's `transfer_data` to automatically route 85% to host's Connect account
- Payouts happen automatically via Stripe's payout schedule — `PayoutsController` is replaced by a Stripe webhook listener
- Admin payout management UI becomes unnecessary (Stripe handles it)

---

## 2. Ghost Session — Anonymous Booking Mode

**Why V4:** A premium feature for high-profile artists who can't reveal their recording location. Legal review required (privacy terms, host agreement). Small market, high prestige.

**How it works:**
- Artist selects "Private Session" at checkout — pays a premium (e.g., +20%)
- Booking appears on host's calendar as *"Verified Artist — Private Session"* — no name, no avatar, no contact info
- Host agrees to a non-disclosure clause before accepting (shown as a modal on their bookings screen)
- LYBR acts as the full intermediary for communication (via the messaging system built in V2/V3)
- Session is never publicly referenceable — studio cannot post about it on social media

**What changes:**
- `private: Boolean @default(false)` + `privacyPremiumPercent: Int?` on `Booking`
- Host identity shown to artist (they know who the host is), artist identity hidden from host
- Premium flows through standard Stripe payment with adjusted amount
- Legal: add privacy clause to host terms of service

---

## 3. Split Session — Co-Booking Between Strangers

**Why V4:** A new product concept within the platform. Extremely complex: matching, shared booking lifecycle, dual payment, UI for two independent users simultaneously.

**How it works:**
- Artist books a 4-hour slot, designates 2 hours as "shareable" at half price
- The open half is listed publicly in a "Split Sessions" section of Discover
- A second artist claims it and pays their half via the standard payment flow
- Both artists see each other's basic profile before confirming
- LYBR takes full commission on both payments separately

**What changes:**
- `CoBooking` model linking two `Booking` records and a shared `Slot`
- New `GET /studios/split-sessions` endpoint — available shared slots
- `POST /bookings/:id/join` — second artist claims a split session
- Dual payment flow: first artist creates the split, second artist's payment triggers the slot lock
- Messaging thread automatically created between both artists
- UI: "Make shareable" toggle on booking confirmation + "Split Sessions" discovery tab

---

---

# Version Summary

| Feature | Your V | My V | Reason for move |
|---|---|---|---|
| Messaging System | V2 | V2 | Kept — but ships as REST polling in V2, real-time in V3 |
| Real Push Notifications | V2 | V2 | ✅ |
| Slot Restoration on Cancellation | V2 | V2 | ✅ |
| Search by Available Date | V2 | V2 | ✅ |
| Favorites / Saved Studios | V2 | V2 | ✅ |
| Host Dashboard with Earnings Charts | V2 | V2 | ✅ |
| Host Response to Reviews | V2 | V2 | ✅ |
| Artist Portfolio / Links | V2 | V2 | ✅ |
| Public Artist Profiles | V2 | V2 | ✅ |
| Rating Breakdown | V2 | **V3** | Breaking schema change, risky for V2 |
| Admin UI | V2 | **V3** | Standalone project — leads V3 |
| Google / Apple Sign-In | V2 | **V3** | External approval timelines unpredictable |
| Booking Notes Field | V3 | **V2** | Trivially easy — one field |
| Verified Host Badge | V3 | **V2** | Simple boolean + one endpoint |
| "Available This Week" Badge | V3 | **V2** | Frontend only — zero backend change |
| Email Notifications | V3 | V3 | ✅ |
| Last-Minute Deals | V3 | V3 | ✅ |
| Featured Studio Placement | V3 | V3 | ✅ (needs Admin UI first) |
| Split Session — Co-booking | V3 | **V4** | New product concept, very complex |
| Stripe Connect | V3 | **V4** | Breaking migration for all existing hosts |
| Ghost Session | V4 | V4 | ✅ |
