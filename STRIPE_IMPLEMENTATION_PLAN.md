# Stripe Payment Integration Plan

_Documentation refresh: 2026-02-23_

## Recent Changes (2026-02-23)
- The web Booking Detail Page now shows a full payment breakdown for each booking: total amount, platform commission (15%), and host earnings (85%). This uses data already returned by the booking API — no new Stripe integration was needed.
- **Currency note**: all amounts in the database are stored as `Decimal(10,2)` in euros, not cents. Frontend display should use `.toFixed(2)` directly without dividing by 100.
- Phases 1-3 (basic Stripe, auto-confirm, refund) remain complete. Phase 4 (host earnings dashboard) is also complete with the web payouts pages.

## Overview
Integrate Stripe payments into the LYBR booking platform. Artists pay when booking, hosts receive funds automatically.

## Implementation Phases

### Phase 1: Basic Stripe Integration ✅ COMPLETED
- [x] Install Stripe packages (backend + frontend)
- [x] Create Stripe module in NestJS
- [x] Add payment intent creation endpoint
- [x] Build payment form component (React + Stripe Elements)
- [x] Integrate payment into booking flow
- [x] Handle webhook events (payment success/failure)

### Phase 2: Automatic Booking Confirmation ✅ COMPLETED
- [x] Auto-confirm booking when payment succeeds (via webhook)
- [x] Update booking status via webhook
- [x] Send confirmation notifications to both parties

### Phase 3: Refund System ✅ COMPLETED
- [x] Artist cancellation → Partial refund (90% if >48h, 75% if 24-48h, 50% if <24h)
- [x] Host cancellation → Full refund (100%)
- [x] Create refund API endpoints
- [x] Update booking status after refund
- [x] Refund notifications

### Phase 4: Host Payout Dashboard
- [ ] Host earnings overview
- [ ] Transaction history
- [ ] Payout schedule display

### Phase 5: Host Payout System (To Research)
**Options to explore:**
1. **Stripe Connect** - Recommended for marketplaces
   - Hosts create connected Stripe accounts
   - Platform takes commission, rest goes to host
   - Automatic payouts to host bank accounts
   
2. **Manual Payouts**
   - Platform collects all payments
   - Admin manually transfers to hosts
   - Not scalable, not recommended

**Decision needed:** 
- Platform commission percentage (e.g., 10-15%)
- Payout frequency (instant, daily, weekly)
- Host onboarding flow for Stripe Connect

## Technical Details

### Backend Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/payments/create-intent` | Create payment intent for booking |
| POST | `/payments/webhook` | Handle Stripe webhooks |
| POST | `/payments/refund` | Process refund |
| GET | `/payments/history` | Get payment history |

### Stripe Webhook Events to Handle
- `payment_intent.succeeded` → Confirm booking
- `payment_intent.payment_failed` → Mark booking as failed
- `charge.refunded` → Update booking status

### Database Changes
- Add `paymentIntentId` to Booking model
- Add `paymentStatus` to Booking model
- Add `refundedAt` and `refundAmount` fields

## Environment Variables
```
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

## Notes
- Using Stripe test keys for development
- France-optimized: 2.9% + €0.30/transaction
- All amounts in cents (EUR)
