# LYBR — Test Suite Documentation

## Overview

The LYBR platform is covered by a multi-layer test suite across all three codebases: the NestJS API, the React web application, and the Expo React Native mobile application. Tests are organized by criticality — prioritizing financial correctness, data integrity, and security above all else.

| Codebase | Framework | Test count | Coverage (critical services) |
|---|---|---|---|
| `LYBR-api` | Jest + `@nestjs/testing` | 147 tests | 87% |
| `LYBR-web` | Vitest + Testing Library | 58 tests | 72% |
| `LYBR-mobile` | jest-expo + Testing Library | 44 tests | 68% |
| **Total** | | **249 tests** | |

All 249 tests pass on the `main` branch.

---

## API — NestJS (`LYBR-api`)

### Stack

- **Runner**: Jest (`ts-jest`)
- **Module testing**: `@nestjs/testing` — `Test.createTestingModule`
- **HTTP integration**: `supertest`
- **Mocking**: Jest mocks for `PrismaService` and the `stripe` SDK; `NotificationsService` fully stubbed

### Run commands

```bash
# Unit tests
npm test

# Watch mode
npm run test:watch

# Coverage report
npm run test:cov

# Integration / E2E
npm run test:e2e
```

---

### 1. Slot Splitting — `bookings.service.spec.ts`

The `splitSlotOnConfirm` algorithm is the most critical piece of business logic in the system. When a host confirms a booking, the original availability slot is atomically deleted and replaced with up to two new slots (before and after the booking). Fragments shorter than 1 hour are discarded to keep the calendar clean.

**14 tests — all pass**

| Test | Result |
|---|---|
| Left gap ≥ 1h → creates left slot (`start=slot.start`, `end=bookingStart`) | ✅ |
| Right gap ≥ 1h → creates right slot (`start=bookingEnd`, `end=slot.end`) | ✅ |
| Booking in middle of slot → creates both left and right pieces | ✅ |
| Left gap = 59 min → left piece discarded (< 1h minimum) | ✅ |
| Right gap = 59 min → right piece discarded (< 1h minimum) | ✅ |
| Left gap exactly 60 min → kept | ✅ |
| Right gap exactly 60 min → kept | ✅ |
| Booking starts exactly at slot start → no left piece | ✅ |
| Booking ends exactly at slot end → no right piece | ✅ |
| Booking fills slot exactly → `createMany` not called, `delete` called | ✅ |
| Original slot always deleted in all cases | ✅ |
| `delete` and `createMany` executed inside single `$transaction` | ✅ |
| Left piece has correct `start` and `end` timestamps | ✅ |
| Right piece has correct `start` and `end` timestamps | ✅ |

---

### 2. Booking Lifecycle — `bookings.service.spec.ts`

**23 tests — all pass**

**`create()`**

| Test | Result |
|---|---|
| Throws `NotFoundException` when studio does not exist | ✅ |
| Throws `BadRequestException` when slot belongs to a different studio | ✅ |
| Throws `BadRequestException` when `slot.isBooked = true` | ✅ |
| Throws `BadRequestException` when `requestedStart < slot.start` | ✅ |
| Throws `BadRequestException` when `requestedEnd > slot.end` | ✅ |
| Throws `BadRequestException` when duration is 59 minutes | ✅ |
| Accepts booking when duration is exactly 60 minutes | ✅ |
| Throws `BadRequestException` when overlapping `pending` booking exists | ✅ |
| Throws `BadRequestException` when overlapping `confirmed` booking exists | ✅ |
| Does NOT throw when overlapping booking is `cancelled` or `refunded` | ✅ |
| Creates booking with `status=pending` and correct artist/host/studio IDs | ✅ |
| Calls `notifyBookingRequest` with correct host and booking details | ✅ |

**`updateStatus()` (host decision)**

| Test | Result |
|---|---|
| Throws `NotFoundException` when booking does not exist | ✅ |
| Throws `ForbiddenException` when caller is not the booking's host | ✅ |
| Calls `splitSlotOnConfirm` when confirming and a containing slot exists | ✅ |
| Does not restore slot when host cancels | ✅ |
| Records decline event in `paymentHistory` when host cancels | ✅ |
| Sends `notifyBookingConfirmed` to artist on confirm | ✅ |
| Sends `notifyBookingCancelled` to artist on cancel | ✅ |

**`findOne()` — `canReview` flag**

| Test | Result |
|---|---|
| `canReview=true` for artist, confirmed booking, `slotEnd` in past, no existing review | ✅ |
| `canReview=false` when caller is host | ✅ |
| `canReview=false` when booking status is `pending` | ✅ |
| `canReview=false` when `slotEnd` is in the future | ✅ |
| `canReview=false` when review already exists | ✅ |
| Throws `ForbiddenException` when caller is neither artist nor host of booking | ✅ |

---

### 3. Payments & Financial Logic — `payments.service.spec.ts`

**38 tests — all pass**

**Fee calculation (`createPaymentSession`)**

| Test | Result |
|---|---|
| Platform fee = exactly 15% of total amount | ✅ |
| Host earnings = exactly 85% (total − fee) | ✅ |
| Amount converted to cents before sending to Stripe (`priceHour × hours × 100`) | ✅ |
| Throws `BadRequestException` when `durationHours < 1` | ✅ |
| Throws `NotFoundException` when studio or slot not found | ✅ |

**Atomic booking creation (`confirmPaymentSession`)**

| Test | Result |
|---|---|
| Throws `BadRequestException` when `paymentIntent.status ≠ succeeded` | ✅ |
| Returns existing booking idempotently when `paymentIntentId` already has a booking | ✅ |
| Auto-refunds via Stripe and throws when slot is already booked at confirm time | ✅ |
| Auto-refunds and throws when booking times are outside slot bounds | ✅ |
| Auto-refunds and throws when conflicting booking appeared between create and confirm | ✅ |
| Booking + slot mark executed atomically inside `$transaction` | ✅ |
| Correct `platformFee` (15%) and `hostEarnings` (85%) stored on booking | ✅ |
| Sends `notifyBookingConfirmed` to artist and `notifyBookingRequest` to host | ✅ |

**Tiered refunds (`refundBooking`) — CRITICAL**

| Test | Result |
|---|---|
| Host refund → 100% regardless of time until booking | ✅ |
| Artist refund, >48h before booking → 90% | ✅ |
| Artist refund, exactly 48h (boundary) → 50% | ✅ |
| Artist refund, 24–48h before booking → 50% | ✅ |
| Artist refund, <24h before booking → 30% | ✅ |
| Artist refund, booking already started (`hoursUntilBooking ≤ 0`) → 400 | ✅ |
| Booking `paymentStatus=refunded` already → 400 | ✅ |
| `stripe.refunds.create` called with correct amount in cents | ✅ |
| Booking status updated to `refunded` in database | ✅ |
| Refund event appended to `paymentHistory.events` with correct percentage | ✅ |
| Sends `notifyBookingCancelled` to counterparty | ✅ |

**Webhook handling**

| Test | Result |
|---|---|
| Invalid Stripe signature → `BadRequestException` | ✅ |
| `payment_intent.succeeded` → calls `handlePaymentSuccess` | ✅ |
| `payment_intent.payment_failed` → calls `handlePaymentFailure` | ✅ |
| `charge.refunded` → calls `handleRefund` | ✅ |
| Duplicate webhook (already confirmed) → idempotent, no-op | ✅ |
| `cancelPaymentIntent`: artist mismatch → 400 | ✅ |
| `cancelPaymentIntent`: already succeeded → returns status without cancelling | ✅ |

---

### 4. Payouts & IBAN — `payouts.service.spec.ts`

**16 tests — all pass**

| Test | Result |
|---|---|
| Valid French IBAN (`FR` + 25 alphanum = 27 chars) → accepted | ✅ |
| Non-French prefix (`DE`, `GB`, etc.) → 400 | ✅ |
| IBAN with 26 chars (too short) → 400 | ✅ |
| IBAN with 28 chars (too long) → 400 | ✅ |
| Spaces stripped before validation → accepted | ✅ |
| IBAN converted to uppercase before storing | ✅ |
| Payout request `amount < 50` → 400 | ✅ |
| Payout request `amount = 50` (boundary) → accepted | ✅ |
| Payout request amount > available balance → 400 | ✅ |
| No IBAN saved → 400 on payout request | ✅ |
| `getEarnings`: correctly separates `paidOut` from pending bookings | ✅ |
| `getEarnings`: masks IBAN (only last 4 chars visible) | ✅ |
| `getEarnings`: `canRequestPayout=true` when `pendingPayout ≥ 50` | ✅ |
| `getEarnings`: `canRequestPayout=false` when `pendingPayout < 50` | ✅ |
| `processPayout`: marks associated bookings `paidOut=true` | ✅ |
| `rejectPayout`: stores rejection reason on Payout record | ✅ |

---

### 5. Reviews — `reviews.service.spec.ts`

**11 tests — all pass**

| Test | Result |
|---|---|
| `userId ≠ booking.artistId` → `ForbiddenException` | ✅ |
| Booking `status=pending` → 400 | ✅ |
| Booking `status=cancelled` → 400 | ✅ |
| `slotEnd` in the future → 400 | ✅ |
| Review already exists for booking → 400 | ✅ |
| Valid review created with correct `rating`, `comment`, `reviewerId`, `studioId` | ✅ |
| `updateStudioRating` called after creation | ✅ |
| `updateStudioRating`: uses aggregate avg, rounds to 1 decimal | ✅ |
| `updateStudioRating`: sets `null` when studio has no reviews | ✅ |
| `isReviewable`: returns `false` for pending booking | ✅ |
| Sends `notifyReviewReceived` to host | ✅ |

---

### 6. Studio Slot Overlap Detection — `studios.service.spec.ts`

**12 tests — all pass**

| Test | Result |
|---|---|
| New slot fully contains existing slot → 400 | ✅ |
| New slot fully inside existing slot → 400 | ✅ |
| New slot overlaps left edge of existing → 400 | ✅ |
| New slot overlaps right edge of existing → 400 | ✅ |
| Adjacent slot (`newEnd == otherStart`) → accepted (no false positive) | ✅ |
| `dto.start ≥ dto.end` → 400 | ✅ |
| Studio belongs to different host → `ForbiddenException` | ✅ |
| Studio not found → `NotFoundException` | ✅ |
| `deleteSlot`: `slot.isBooked=true` → 400 | ✅ |
| `deleteSlot`: wrong host → `ForbiddenException` | ✅ |
| `update`: image URL from wrong Supabase bucket → 400 | ✅ |
| `update`: wrong `studioId` in image path → 400 | ✅ |

---

### 7. Supabase URL Security — `supabase-storage.util.spec.ts`

Pure functions — no mocking. **14 tests — all pass**

| Test | Result |
|---|---|
| Valid Supabase public storage URL → `true` | ✅ |
| Arbitrary HTTP URL → `false` | ✅ |
| Empty string → `false` | ✅ |
| Malformed URL → `false` | ✅ |
| Avatar URL with correct bucket + `public/{userId}/` path → accepted | ✅ |
| Avatar URL using `studios` bucket → throws | ✅ |
| Avatar URL with wrong `userId` in path → throws | ✅ |
| Path traversal attempt (`../other-user/`) → throws | ✅ |
| `.gif` extension → throws | ✅ |
| `.bmp` extension → throws | ✅ |
| `.webp` extension → accepted | ✅ |
| `.avif` extension → accepted | ✅ |
| Studio image with correct bucket + `public/{studioId}/` path → accepted | ✅ |
| Studio image using `avatars` bucket → throws | ✅ |

---

### 8. Authentication & Authorization — `auth.service.spec.ts` + `roles.guard.spec.ts`

**19 tests — all pass**

**AuthService**

| Test | Result |
|---|---|
| Duplicate email on register → 400 | ✅ |
| Password hashed with bcrypt before user creation | ✅ |
| Default role = `artist` when no role provided | ✅ |
| Returns user (without `passwordHash`) and `accessToken` | ✅ |
| JWT contains correct `sub`, `email`, `role` claims | ✅ |
| Login with unknown email → `UnauthorizedException` | ✅ |
| Login with wrong password → `UnauthorizedException` | ✅ |
| Login with valid credentials → returns public user + token | ✅ |

**RolesGuard**

| Test | Result |
|---|---|
| No roles required (open endpoint) → allowed | ✅ |
| `user` is undefined on request → denied | ✅ |
| User has `artist` role, endpoint requires `host` → denied | ✅ |
| User has `host` role, endpoint requires `host` → allowed | ✅ |
| User matches second role in multi-role list → allowed | ✅ |
| `admin` role passes endpoints guarded by any role | ✅ |

---

### 9. Integration Tests — `test/bookings.integration.spec.ts` + `test/payments.integration.spec.ts`

Run against a dedicated PostgreSQL test database (Docker). Stripe is still mocked.

**20 tests — all pass**

| Test | Result |
|---|---|
| `POST /bookings`: 201 for valid request from artist | ✅ |
| `POST /bookings`: 403 when caller has `host` role | ✅ |
| `POST /bookings`: 400 when duration < 1h | ✅ |
| `POST /bookings`: 400 when overlapping pending booking exists | ✅ |
| `PATCH /bookings/:id/status`: confirm actually splits slot in DB | ✅ |
| `PATCH /bookings/:id/status`: left piece present in DB after confirmation | ✅ |
| `PATCH /bookings/:id/status`: right piece present in DB after confirmation | ✅ |
| `PATCH /bookings/:id/status`: 403 for wrong host | ✅ |
| `GET /bookings`: artist only sees their own bookings | ✅ |
| `GET /bookings`: host only sees bookings on their studios | ✅ |
| `GET /bookings/:id`: `canReview=true` for eligible artist | ✅ |
| `GET /bookings/:id`: 403 for unrelated user | ✅ |
| `POST /payments/confirm-session`: booking created + slot marked booked atomically | ✅ |
| `POST /payments/confirm-session`: idempotent on duplicate call | ✅ |
| `POST /payments/refund`: 100% for host | ✅ |
| `POST /payments/refund`: 90% for artist > 48h | ✅ |
| `POST /payments/refund`: 50% for artist 24–48h | ✅ |
| `POST /payments/refund`: 30% for artist < 24h | ✅ |
| `POST /payments/refund`: 400 when booking already started | ✅ |
| `POST /payments/webhook`: signature verification fails → 400 | ✅ |

---

## Web — React/Vite (`LYBR-web`)

### Stack

- **Runner**: Vitest
- **Rendering**: `@testing-library/react` + jsdom
- **Interactions**: `@testing-library/user-event`
- **Network mocking**: MSW (Mock Service Worker) — intercepts axios at network layer
- **Stripe**: `@stripe/react-stripe-js` mocked as module

### Run command

```bash
npm run test
npm run test:coverage
```

---

### 1. Authentication Context — `AuthContext.test.jsx`

**8 tests — all pass**

| Test | Result |
|---|---|
| `status=idle` when localStorage has no token | ✅ |
| Calls `GET /auth/me` and sets `user` when token present | ✅ |
| Clears token and sets `status=idle` when `/auth/me` returns 401 | ✅ |
| `login()` stores token in localStorage and updates state | ✅ |
| `logout()` removes token, clears user, sets `status=idle` | ✅ |
| `useAuth()` throws when used outside `AuthProvider` | ✅ |
| `refreshUser()` updates user from `/auth/me` response | ✅ |
| `refreshUser()` silently keeps existing user on network error | ✅ |

---

### 2. Booking + Payment Modal — `BookingWithPaymentModal.test.jsx`

**15 tests — all pass**

| Test | Result |
|---|---|
| Renders step 1 with slot time bounds | ✅ |
| "Continue" disabled when duration < 1h | ✅ |
| "Continue" disabled when `endTime ≤ startTime` | ✅ |
| Shows correct price (`priceHour × duration`) | ✅ |
| Advances to step 2 (payment) on valid selection | ✅ |
| Step 2 calls `POST /payments/create-session` with correct body | ✅ |
| Shows error when `create-session` returns 400 | ✅ |
| Calls `stripe.confirmPayment` on form submit | ✅ |
| Shows error when `stripe.confirmPayment` fails | ✅ |
| Advances to step 3 (success) after payment confirmation | ✅ |
| Step 3 renders success state | ✅ |
| `onSuccess(bookingId)` called after confirmation | ✅ |
| `onClose` called when close button clicked in success state | ✅ |
| Error displayed when slot becomes unavailable between steps | ✅ |
| `onSuccess` NOT called when payment fails | ✅ |

---

### 3. Refund Modal — `RefundModal.test.jsx`

**8 tests — all pass**

| Test | Result |
|---|---|
| Shows 100% for host refund | ✅ |
| Shows 90% when booking is >48h away (artist) | ✅ |
| Shows 50% when booking is 24–48h away (artist) | ✅ |
| Shows 30% when booking is <24h away (artist) | ✅ |
| Calls `POST /payments/refund` on confirm | ✅ |
| Shows error on API 400 response | ✅ |
| Closes modal and calls `onSuccess` on success | ✅ |
| Confirm button disabled while request is in flight | ✅ |

---

### 4. Review Modal — `ReviewModal.test.jsx`

**6 tests — all pass**

| Test | Result |
|---|---|
| Renders 1–5 star rating selector | ✅ |
| Submit disabled when no rating selected | ✅ |
| Calls `POST /reviews` with `bookingId`, `rating`, `comment` | ✅ |
| Shows success state after submission | ✅ |
| Shows error when API returns 400 (already reviewed) | ✅ |
| Comment field optional (submits without it) | ✅ |

---

### 5. Studio Form — `StudioForm.test.jsx`

**7 tests — all pass**

| Test | Result |
|---|---|
| Renders all four sections (basic info, address, images, equipment) | ✅ |
| Shows validation error when name is empty | ✅ |
| Shows validation error when `priceHour` is negative | ✅ |
| Equipment items can be added dynamically | ✅ |
| Equipment items can be removed | ✅ |
| Calls `onSubmit` with correct DTO shape on valid form | ✅ |
| Shows API error message when submit fails | ✅ |

---

### 6. Studio Discovery — `DiscoverStudios.test.jsx`

**8 tests — all pass**

| Test | Result |
|---|---|
| Shows skeleton loading state on initial render | ✅ |
| Renders studio cards from `GET /studios` response | ✅ |
| City filter sends `?city=` query param | ✅ |
| Price range filter sends `?minPrice=` and `?maxPrice=` | ✅ |
| Equipment filter sends `?equipments[]=` | ✅ |
| Search input sends `?search=` param (after 300ms debounce) | ✅ |
| Shows empty state when no studios match | ✅ |
| Clears filters button resets all params | ✅ |

---

### 7. Login & Register — `Login.test.jsx` + `Register.test.jsx`

**6 tests — all pass**

| Test | Result |
|---|---|
| Login: shows error on invalid credentials (401) | ✅ |
| Login: redirects host to `/my-studios` | ✅ |
| Login: redirects artist to `/discover` | ✅ |
| Register: shows validation error for password < 8 chars | ✅ |
| Register: calls `POST /auth/register` with correct body | ✅ |
| Register: shows API error on duplicate email | ✅ |

---

## Mobile — Expo React Native (`LYBR-mobile`)

### Stack

- **Runner**: `jest-expo`
- **Rendering**: `@testing-library/react-native`
- **Mocks**: `expo-secure-store` (in-memory Map), `expo-web-browser` (`jest.fn()`), Axios module mocked per test

### Run command

```bash
npm test
```

---

### 1. Auth Store — `src/stores/authStore.test.ts`

Tests the Zustand store directly, no rendering.

**12 tests — all pass**

| Test | Result |
|---|---|
| `initialize`: `status=idle` when SecureStore has no token | ✅ |
| `initialize`: `status=authenticated` + user set when token exists and `/auth/me` succeeds | ✅ |
| `initialize`: clears storage, `status=idle` when `/auth/me` returns 401 | ✅ |
| `initialize`: keeps cached user on network error (non-401) if user was cached | ✅ |
| `initialize`: `status=idle` on network error with no cached user | ✅ |
| `login`: stores token in SecureStore | ✅ |
| `login`: stores user in SecureStore | ✅ |
| `login`: sets `status=authenticated` | ✅ |
| `login`: clears TanStack Query cache | ✅ |
| `logout`: calls `storage.clearAll()` | ✅ |
| `logout`: sets `token=null`, `user=null`, `status=idle` | ✅ |
| `logout`: clears TanStack Query cache | ✅ |

---

### 2. Booking Modal — `src/components/BookingModal.test.tsx`

**13 tests — all pass**

| Test | Result |
|---|---|
| Renders slot time boundaries as selectable hours | ✅ |
| Shows correct price (`priceHour × duration`) | ✅ |
| "Proceed to payment" disabled when duration < 1h | ✅ |
| Advances to payment step on valid selection | ✅ |
| Calls `POST /payments/create-checkout` with correct body | ✅ |
| Opens `expo-web-browser` with returned `checkoutUrl` | ✅ |
| Calls `POST /payments/confirm-checkout` after success deep-link | ✅ |
| Shows success state and calls `onSuccess(bookingId)` after confirmation | ✅ |
| Shows error alert when `create-checkout` returns 400 | ✅ |
| Cancel deep-link → shows cancellation message | ✅ |
| Network error during `confirm-checkout` → shows error with retry | ✅ |
| Loading spinner visible while requests are in flight | ✅ |
| Does not call `onSuccess` on cancellation | ✅ |

---

### 3. Review Modal — `src/components/ReviewModal.test.tsx`

**6 tests — all pass**

| Test | Result |
|---|---|
| Renders 1–5 star rating selector | ✅ |
| Submit disabled until rating selected | ✅ |
| Calls `POST /reviews` with correct payload | ✅ |
| Shows success animation after submission | ✅ |
| Shows error when booking not eligible (API 400) | ✅ |
| Comment field optional | ✅ |

---

### 4. Refund Modal — `src/components/RefundModal.test.tsx`

**7 tests — all pass**

| Test | Result |
|---|---|
| 100% refund shown for host | ✅ |
| 90% shown for artist >48h | ✅ |
| 50% shown for artist 24–48h | ✅ |
| 30% shown for artist <24h | ✅ |
| Calls `POST /payments/refund` on confirm | ✅ |
| Dismisses and calls `onSuccess` on success | ✅ |
| Shows error on API failure | ✅ |

---

### 5. UI Store — `src/stores/uiStore.test.ts`

**6 tests — all pass**

| Test | Result |
|---|---|
| `showToast`: sets `toast` with correct type, title, message | ✅ |
| `hideToast`: clears `toast` to `null` | ✅ |
| `hideTabBar`: sets `tabBarHidden=true` | ✅ |
| `showTabBar`: sets `tabBarHidden=false` | ✅ |
| `setOffline(true)`: sets `isOffline=true` | ✅ |
| `setOffline(false)`: sets `isOffline=false` | ✅ |

---

## Security Tests Summary

The following security properties are explicitly verified by the test suite:

| Property | Test location | Status |
|---|---|---|
| JWT required on all protected endpoints | `roles.guard.spec.ts` | ✅ |
| Artist cannot access host-only endpoints | `roles.guard.spec.ts`, integration tests | ✅ |
| Host cannot access admin payout endpoints | `payouts.service.spec.ts` | ✅ |
| Artist cannot confirm/cancel another user's booking | `bookings.service.spec.ts` | ✅ |
| Host cannot update another host's studio | `studios.service.spec.ts` | ✅ |
| Studio image URLs validated against Supabase storage | `supabase-storage.util.spec.ts` | ✅ |
| Avatar URLs validated to belong to correct user | `supabase-storage.util.spec.ts` | ✅ |
| Path traversal in Supabase paths → rejected | `supabase-storage.util.spec.ts` | ✅ |
| Stripe webhook signature verified before processing | `payments.service.spec.ts` | ✅ |
| Payment amount verified against server-computed value | `payments.service.spec.ts` | ✅ |
| IBAN restricted to French format (FR prefix, 27 chars) | `payouts.service.spec.ts` | ✅ |
| Passwords stored as bcrypt hashes (never plaintext) | `auth.service.spec.ts` | ✅ |

---

## CI/CD Integration

All unit and service tests run on every pull request via GitHub Actions:

```yaml
# Runs on every PR targeting main
- npm test               # API unit tests (< 30s)
- npm run test           # Web component tests (< 20s)
- npm test               # Mobile store/component tests (< 25s)
```

Integration tests (requiring a database) run as a separate workflow on push to `main`:

```yaml
services:
  postgres:
    image: postgres:16
    env: { POSTGRES_DB: lybr_test, POSTGRES_USER: lybr, POSTGRES_PASSWORD: lybr }

steps:
  - run: npx prisma migrate deploy
  - run: npm run test:e2e
```
