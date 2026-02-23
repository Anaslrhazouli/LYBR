# LYBR API

_Documentation refresh: 2026-02-23_

The backend for the LYBR studio booking platform, built with NestJS 11, Prisma ORM, and PostgreSQL. It handles authentication, studio management, booking lifecycle, payments (Stripe), reviews, notifications, and host payouts.

## Recent Changes (2026-02-23)
- **Booking detail: contact phone** — the `GET /bookings/:id` endpoint now includes `phone` in its select for both the artist and host, enabling the web booking detail page to display full contact information alongside email and avatar.
- **Booking list: review relation for hosts** — the `findAll` method previously only included the `review` relation for artists. It now includes `review: { select: { id, rating } }` for both roles, so hosts see rating badges on their booking cards in the web and mobile apps.

## Setup

```bash
npm install
cp .env.example .env          # configure DATABASE_URL, STRIPE keys, etc.
npm run prisma:migrate         # apply database migrations
npm run prisma:generate        # generate Prisma client
npm run start:dev              # start dev server (port 3000)
```

The API uses `FRONTEND_URL` (comma-separated) for CORS. Default whitelist includes `http://localhost:5173`, `http://localhost:5174`, and `http://localhost:3000`. Make sure there are no trailing slashes in the origin URLs.

## Production

The API is deployed on Railway at `https://lybr-production.up.railway.app`. Set `FRONTEND_URL` in Railway environment variables to match your frontend origins.

## API Endpoints

### Health
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Root health check (returns API name + status) |
| GET | `/health` | Detailed health check (uptime, memory, database connectivity) |

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | Register new user (artist/host) |
| POST | `/auth/login` | Login and receive JWT |
| GET | `/auth/me` | Get current authenticated user |

### Studios
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/studios` | Create studio (host only) |
| GET | `/studios` | List studios (filters: city, minPrice, maxPrice, equipments, search, hostId) |
| GET | `/studios/filters/options` | Get filter options (cities, price range, equipment categories) |
| GET | `/studios/landing/top-rated` | Top-rated studios for the landing page (public, no auth) |
| GET | `/studios/landing/recently-booked` | Recently booked studios for the landing page (public, no auth) |
| GET | `/studios/:id` | Studio detail with slots, reviews, equipment, host info |
| PUT | `/studios/:id` | Update studio (owner only) |
| PATCH | `/studios/:id/images` | Update studio image array (owner only) |
| DELETE | `/studios/:id` | Delete studio (owner only) |

### Slots
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/studios/:id/slots` | Create availability slot (host only) |
| GET | `/studios/:id/slots` | List studio slots |
| PUT | `/studios/slots/:slotId` | Update slot (owner only) |
| DELETE | `/studios/slots/:slotId` | Delete slot (owner only, not booked) |

### Bookings
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/bookings` | Request booking (artist only) |
| GET | `/bookings` | List bookings (paginated, filterable, includes review) |
| GET | `/bookings/:id` | Booking detail (studio, artist/host with phone, review, paymentHistory) |
| PATCH | `/bookings/:id/status` | Confirm/cancel booking (host only) |

### Reviews
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/reviews` | Create review for completed booking (artist only) |
| GET | `/reviews/studio/:studioId` | Get studio reviews |
| GET | `/reviews/my` | Get current user's reviews |
| GET | `/reviews/check/:bookingId` | Check if booking is reviewable |

### Payments
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/payments/create-session` | Create Stripe payment session for booking (artist only) |
| POST | `/payments/confirm-session` | Confirm session payment and create booking (artist only) |
| POST | `/payments/create-intent` | Create a Stripe PaymentIntent directly (legacy flow) |
| POST | `/payments/confirm` | Confirm a PaymentIntent-based payment (legacy flow) |
| POST | `/payments/create-checkout` | Create Stripe Checkout session (mobile/redirect flow) |
| POST | `/payments/confirm-checkout` | Confirm Checkout session and finalize booking |
| POST | `/payments/cancel-intent` | Cancel an unused PaymentIntent |
| POST | `/payments/webhook` | Handle Stripe webhook events |
| POST | `/payments/refund` | Request refund for booking |
| GET | `/payments/history` | Get payment history for current user |

### Payouts
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/payouts/iban` | Save host IBAN details |
| GET | `/payouts/earnings` | Get earnings summary and history |
| POST | `/payouts/request` | Request manual payout (min 50 euros) |
| GET | `/payouts/admin/pending` | List pending payout requests (admin) |
| POST | `/payouts/admin/:id/process` | Mark payout as processed (admin) |
| POST | `/payouts/admin/:id/reject` | Reject payout request (admin) |

### Users
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/users/profile` | Get current user profile |
| PATCH | `/users/profile` | Update profile |
| POST | `/users/change-password` | Change password |
| GET | `/users/:id` | Get public user profile |
| PUT | `/users/:id/avatar` | Update user avatar URL |

### Notifications
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/notifications` | List user notifications |
| GET | `/notifications/unread-count` | Get count of unread notifications |
| PATCH | `/notifications/:id/read` | Mark notification as read |
| PATCH | `/notifications/read-all` | Mark all notifications as read |
| DELETE | `/notifications/:id` | Delete a notification |

## Key Business Logic

### Slot Splitting
When an artist books only part of a slot, the system splits the availability. For example, if a slot covers 10 AM to 10 PM and the artist books 1 PM to 3 PM, the original slot is deleted and two new slots are created (10 AM-1 PM and 3 PM-10 PM). Leftover pieces smaller than 1 hour are discarded.

### Payment Flow
Bookings are created only after payment succeeds. The flow is: `create-session` (returns Stripe checkout URL) -> user pays on Stripe -> `confirm-session` (creates booking + splits slot). This prevents orphan bookings.

### Refund Policy
- **Artist cancellation**: tiered based on time until session (>48h: 90%, 24-48h: 75%, <24h: 50%)
- **Host cancellation**: full 100% refund to artist
- Refunds are only available before the session start time

### Host Payouts
Platform takes a 15% commission on every booking. Hosts earn 85%. Payouts are IBAN-based with a minimum of 50 euros, processed weekly via SEPA bank transfer by admin.

## Database
- **ORM**: Prisma with PostgreSQL
- **Key models**: User, Studio, Equipment, Slot, Booking, Review, Notification
- **Amounts**: stored as `Decimal(10,2)` in euros (not cents)
- Inspect data: `npm run prisma:studio`

## Environment Variables
```
DATABASE_URL=postgresql://lybr:lybr@localhost:5432/lybrdev
JWT_SECRET=your-jwt-secret
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
FRONTEND_URL=http://localhost:5174,http://localhost:5173
```
