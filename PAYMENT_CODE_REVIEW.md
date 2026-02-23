# Payment Integration Code Review

_Documentation refresh: 2026-02-23_

## Recent Changes (2026-02-23)
- **Web Booking Detail Page** now displays the full payment breakdown to both hosts and artists: total amount paid, 15% platform commission, and 85% host earnings. Amounts are stored as `Decimal(10,2)` in euros (not cents) — no `/100` division is needed when displaying them.
- **Important note**: database stores amounts in euros directly. The previous `/100` division that was incorrectly applied in early web UI code has been removed. All frontend display should use `.toFixed(2)` directly on the raw value.
- The Stripe backend payment flow itself has not changed — this review still applies to the `create-session` / `confirm-session` / webhook / refund logic.

## Scope
- Backend: `payments.service.ts`, `payments.controller.ts`, payment DTOs, `bookings.service.ts` (slot splitting), webhook/refund logic.
- Frontend: `BookingWithPaymentModal.jsx`, `PaymentForm.jsx`, `apiClient.js`.

## Strengths
- Session-based flow prevents orphan bookings: booking is created only after Stripe confirms success (`/payments/create-session` + `/payments/confirm-session`).
- Slot splitting reused via `BookingsService.confirmBookingAfterPayment`, consistently deleting original slot and creating leftover pieces.
- Guarded endpoints: artist-only for session creation/confirmation; JWT + roles enforced.
- Metadata stored on PaymentIntent; payment history persisted with event array.
- Frontend UX: clear 3-step modal, card element validation, custom styling, uses design system components, disables pay button while processing.

## Major Issues / Risks
1) **Invalid Stripe API version** (`payments.service.ts`): using `2025-11-17.clover` (non-existent / future). Stripe will reject; use the latest stable (e.g., `2024-06-20`) or remove to use account default.
2) **No idempotency / race protection on booking creation** (`confirmPaymentSession`): two rapid confirms or webhook replay could create multiple bookings for same PaymentIntent. Use `idempotencyKey` on your own side (unique constraint on `paymentIntentId`) or check if a booking already exists before create.
3) **Missing slot boundary & overlap validation in confirm step** (`confirmPaymentSession`): only checks slot exists; does not ensure requested start/end still lie within slot or avoid overlaps with other bookings created between session and confirm. Payment success could still create a booking on an invalid/overlapping range.
4) **Price/amount not revalidated** (`confirmPaymentSession`): booking amount comes from PaymentIntent amount; if studio price or duration changed between session creation and confirm, mismatch goes unnoticed. Recompute server-side and reject on mismatch.
5) **PaymentIntent metadata for session flow lacks booking linkage**: webhook `payment_intent.succeeded` handler relies on `metadata.bookingId`; session-based intents have none, so webhook success events are ignored (no audit trail). Also, webhook could double-handle booking-intent flow; need explicit guard.
6) **Webhook raw body requirements**: `payments.controller` expects `req.rawBody`; ensure global raw-body middleware is configured in Nest main for `/payments/webhook`. Otherwise verification fails in production.
7) **Refund logic exposure** (`refundBooking`): endpoint allows host/artist without rate limiting or state checks beyond `paymentStatus === succeeded`. Cancelling near start time throws, but no policy check vs booking status (e.g., already cancelled/refunded) and no concurrency guard; repeated calls could double-refund (Stripe may block, but app state may drift). Also sets booking status to `refunded` without restoring availability/slots.
8) **Front-end error handling gaps** (`BookingWithPaymentModal`): if `/payments/confirm-session` fails after Stripe success, UI only logs to console—user left charged with no booking. No retry or support message; no refund trigger.
9) **PaymentIntent lifecycle on back navigation**: after creating session (PaymentIntent), clicking Back clears clientSecret but leaves intent alive. Re-entering payment creates another intent, increasing abandoned intents and potential confusion in reporting.
10) **Duplicated payment UIs**: `PaymentForm.jsx` (PaymentElement flow) vs `BookingWithPaymentModal` (Card Elements) with different success behaviors. Inconsistent patterns and unused code increase maintenance risk.

## Moderate / Minor Issues
- `confirmPaymentSession` creates booking then calls `confirmBookingAfterPayment`; if splitting fails (slot missing), booking still confirmed—consider transaction or compensating action.
- Slot availability check only verifies slot exists; does not ensure `isBooked` flag or that slot still includes requested interval after edits.
- No audit logging/idempotency for `handlePaymentSuccess` webhook: repeated events just update status; okay but should log and short-circuit if already succeeded.
- Payment history structure stored as JSON without schema validation; risk of inconsistent shape.
- `payments.controller` refund endpoint lacks role guard for host/artist distinction; relies on service checks. Could return 403 instead of 400 for unauthorized.
- `CreatePaymentSessionDto`/`ConfirmPaymentSessionDto` accept dates as strings without timezone normalization; ensure client sends ISO with timezone.
- Frontend auto-close success after 5s may interrupt navigation; consider removing or only closing on button click.

## Recommended Fixes (prioritized)
1) **Stripe API/version & webhook**: using account default (explicit version removed). Ensure raw-body middleware configured for `/payments/webhook` and add tests for signature verification.
2) **Idempotency & unique constraints**: add DB unique index on `Booking.paymentIntentId`; in `confirmPaymentSession`/webhook, check for existing booking by PaymentIntent before creating. Reject duplicate confirmations.
3) **Revalidate slot and price on confirm**: fetch slot with `isBooked=false`, ensure requested range within slot and no overlapping booking; recompute expected amount from studio price and duration, compare to PaymentIntent.amount. If mismatch, refund and abort.
4) **Atomic flow**: wrap confirm + slot splitting in a transaction; if splitting fails, roll back booking creation (or set status to failed and refund). Consider locking the slot row.
5) **Error handling for confirm failure**: if booking creation fails after Stripe success, automatically issue refund and surface a user-facing message with a retry option.
6) **Refund endpoint hardening**: guard against multiple refunds, ensure booking status allows refund, and record who/why with audit. Consider background job to reconcile Stripe refund status.
7) **Cleanup abandoned PaymentIntents**: on back navigation or modal close, cancel unused PaymentIntent to reduce clutter and potential holds.
8) **Unify payment UI**: pick one flow (recommended: the session-based Card Elements with `confirm-session`) and remove/deprecate `PaymentForm.jsx` or align it to the same API contract.
9) **Security/validation**: add DTO validation for amount/duration limits server-side; sanitize metadata inputs; ensure `VITE_STRIPE_PUBLISHABLE_KEY` is present and validated at startup.
10) **Monitoring**: add structured logs around confirm/refund, and surface metrics (success/failure counts, refund reasons) for observability.

## Quick Wins
- Removed explicit API version override (uses account default).
- Add unique index on `paymentIntentId` and guard in confirm to return existing booking.
- Recompute price on confirm and compare to `paymentIntent.amount`; refund if mismatch.
- Add user-facing error state in the modal when confirm fails; offer a "contact support" or retry.
- Cancel PaymentIntent when backing out of payment step.

## Suggested Tests
- Unit: confirmSession with mismatched amount → refund + 400; confirmSession when slot deleted → refund + error; idempotent confirm with existing booking.
- E2E: full happy path (session → pay → confirm → slot split), overlapping booking prevention during confirm, refund flows for host/artist with time windows.
- Webhook: signature validation, duplicate event handling no double-confirm.

## References
- Backend: `src/payments/payments.service.ts`, `src/payments/payments.controller.ts`, `src/bookings/bookings.service.ts`
- Frontend: `src/components/BookingWithPaymentModal.jsx`, `src/components/PaymentForm.jsx`, `src/lib/apiClient.js`

## TODO (what changed vs missing)
- Done: Stripe API version now uses account default (explicit override removed).
- Done: Hardened `confirm-session` with idempotency guard, slot/time/overlap checks, amount revalidation, and refund-on-mismatch/failure.
- Done: Frontend refund trigger on `BookingsBoard` + refunded status styling (list and calendar).
- Missing: DB unique index on `paymentIntentId` for true idempotency; slot row locking/transaction around booking + split.
- Missing: Cancel abandoned PaymentIntents when user backs out; user-facing error state + retry when `/payments/confirm-session` fails after Stripe success.
- Missing: Raw-body middleware wiring for Stripe webhook signature verification and tests for duplicate events.
- Missing: Unify payment UI (remove legacy `PaymentForm.jsx` or align it to session flow) and add monitoring/metrics.
