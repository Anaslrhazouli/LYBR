# LYBR Phase 1 Implementation Guide

_Documentation refresh: 2026-02-23_

## Recent Pushes (2026-02-23)
- **Web Booking Detail Page** — new page at `/bookings/:bookingId` with two-column layout showing full booking information for hosts and artists (studio hero, contact card with phone, payment breakdown, review display, role-aware actions). Fully internationalized (FR/EN).
- **Clickable booking cards** — BookingsBoard cards now navigate to the booking detail page. Host review badges now visible.
- **Mobile color system migration** — all screens use centralized theme tokens. Skeleton loading added. Refund cards redesigned.
- **Backend fixes** — phone field added to booking detail response, review relation added to host booking list query.
- **Price filter currency** — Discover page price slider corrected to show euros (€/h).

## Overview
This document covers all changes made during LYBR platform development, from Phase 1 (role-based navigation, slot management) through the current phase (booking detail pages, payment UX, mobile polish).

---

## 🎯 Phase 1 Features

### Frontend Updates

#### 1. **Role-Based Navigation System**
- Created `Navbar.jsx` component with dynamic navigation based on user role
- **Host Navigation**: Shows "My Studios" and "Create Studio" links
- **Artist Navigation**: Shows "Discover Studios" link
- Active link highlighting using React Router's `useLocation` hook

#### 2. **Routing Implementation**
- Installed `react-router-dom` for client-side routing
- Configured routes in `App.jsx`:
  - `/` - Login/Register page (redirects to role-specific page if authenticated)
  - `/discover` - Browse all studios (Artist view)
  - `/my-studios` - Manage your studios (Host view)
  - `/create-studio` - Create new studio (Host only)
  - Wildcard redirect to role-based home page

#### 3. **New Pages Created**

**DiscoverStudios.jsx** (Artist View)
- Grid layout displaying all available studios
- Shows studio details: name, price/hour, location, images
- Host information with avatar
- Clean card-based design using Tailwind CSS

**MyStudios.jsx** (Host View)
- Lists all studios owned by the logged-in host
- Action buttons for each studio:
  - **Manage Slots**: Navigate to slot management (coming in Phase 2)
  - **Delete**: Remove studio from platform
- Empty state message when no studios exist

**CreateStudioPage.jsx**
- Wrapper page for the CreateStudio component
- Integrated with routing system

---

### Backend Updates

#### 1. **Slot Management DTOs**

**CreateSlotDto** (`src/studios/dto/create-slot.dto.ts`)
```typescript
{
  start: Date,      // Slot start time (ISO string)
  end: Date,        // Slot end time (ISO string)
  isBooked?: boolean // Optional, defaults to false
}
```

**UpdateSlotDto** (`src/studios/dto/update-slot.dto.ts`)
```typescript
{
  start?: Date,      // Optional slot start time
  end?: Date,        // Optional slot end time
  isBooked?: boolean // Optional booking status
}
```

#### 2. **Slot Management API Endpoints**

All slot endpoints require host authentication and validate ownership.

**POST `/studios/:id/slots`** - Create Slot
- **Auth**: JWT required (host role)
- **Validates**:
  - Studio exists and belongs to the authenticated host
  - Start date is before end date
  - No overlapping slots exist
- **Request Body**:
  ```json
  {
    "start": "2025-01-15T10:00:00.000Z",
    "end": "2025-01-15T14:00:00.000Z",
    "isBooked": false
  }
  ```
- **Response**: Created slot object

**GET `/studios/:id/slots`** - List Slots
- **Auth**: None required (public)
- **Returns**: Array of slots ordered by start time
- **Response Example**:
  ```json
  [
    {
      "id": "uuid",
      "studioId": "uuid",
      "start": "2025-01-15T10:00:00.000Z",
      "end": "2025-01-15T14:00:00.000Z",
      "isBooked": false
    }
  ]
  ```

**PUT `/studios/slots/:slotId`** - Update Slot
- **Auth**: JWT required (host role)
- **Validates**:
  - Slot exists and studio belongs to the authenticated host
  - Updated dates don't overlap with other slots
  - Start remains before end
- **Request Body**: Partial update (all fields optional)
  ```json
  {
    "start": "2025-01-15T11:00:00.000Z",
    "isBooked": true
  }
  ```

**DELETE `/studios/slots/:slotId`** - Delete Slot
- **Auth**: JWT required (host role)
- **Validates**:
  - Slot exists and studio belongs to the authenticated host
  - Slot is not currently booked
- **Response**: Deleted slot object

**GET `/studios/:id`** - Get Studio by ID
- **Auth**: None required (public)
- **Includes**: Host details, equipment list
- **Response**: Studio object with relations

**DELETE `/studios/:id`** - Delete Studio
- **Auth**: JWT required (host role)
- **Validates**: Studio belongs to the authenticated host
- **Response**: Deleted studio object

#### 3. **Service Layer Methods** (`StudiosService`)

- `createSlot()` - Creates slot with overlap detection
- `getSlots()` - Retrieves all slots for a studio
- `updateSlot()` - Updates slot with validation
- `deleteSlot()` - Removes slot if not booked
- `getById()` - Fetches studio with relations
- `delete()` - Removes studio with ownership check

---

## 🌱 Database Seeding

### Running the Seed Script

```powershell
cd c:\Users\anasl\Desktop\LYBR\LYBR-api
npm run prisma:seed
```

### Seed Data Created

**Users**:
- **3 Hosts**:
  - `host1@lybr.com` - Studio Owner Pro (owns 2 studios)
  - `host2@lybr.com` - Sound Master (owns 2 studios)
  - `host3@lybr.com` - Music Hub (owns 1 studio)
  
- **3 Artists**:
  - `artist1@lybr.com` - MC Flow
  - `artist2@lybr.com` - DJ Beats
  - `artist3@lybr.com` - Singer Sarah

**All demo accounts use password**: `password123`

**Studios** (5 total):
1. Downtown Recording Studio (NYC) - $75/hr
2. Sunset Sound Lab (LA) - $60/hr
3. Hip Hop Haven (Atlanta) - $50/hr
4. Acoustic Paradise (Nashville) - $40/hr
5. Electronic Music Factory (Miami) - $90/hr

**Slots** (13 total):
- Distributed across all studios
- Mix of available and booked slots
- Covering dates from tomorrow through next week

---

## 🧪 Testing Guide with Postman

### Setup

1. **Import Environment Variables** (optional)
   - Create environment with:
     - `BASE_URL`: `http://localhost:3000`
     - `JWT_TOKEN`: (set after login)

2. **Start Backend Server**
   ```powershell
   cd c:\Users\anasl\Desktop\LYBR\LYBR-api
   npm run start:dev
   ```

---

### Test Scenarios

#### 1. **Authentication Flow**

**Register a New User** (POST `/auth/register`)
```json
{
  "email": "newhost@test.com",
  "password": "Test123!",
  "name": "Test Host",
  "role": "host"
}
```
- Expected: 201 Created with user object and `accessToken`

**Login as Demo Host** (POST `/auth/login`)
```json
{
  "email": "host1@lybr.com",
  "password": "password123"
}
```
- Expected: 200 OK with user object and `accessToken`
- **Save the `accessToken` for subsequent requests**

**Get Current User** (GET `/auth/me`)
- Headers: `Authorization: Bearer <accessToken>`
- Expected: 200 OK with user profile

---

#### 2. **Studio Management**

**List All Studios** (GET `/studios`)
- No auth required
- Expected: 200 OK with array of 5 seeded studios

**Get Studio by ID** (GET `/studios/:id`)
- Replace `:id` with studio ID from list
- Expected: 200 OK with studio details including host and equipment

**Create Studio** (POST `/studios`)
- Headers: `Authorization: Bearer <host_token>`
- Body:
  ```json
  {
    "name": "My New Studio",
    "description": "Professional recording space",
    "priceHour": 65.00,
    "address": {
      "street": "123 Music St",
      "city": "Boston",
      "state": "MA",
      "zipCode": "02101",
      "country": "USA"
    },
    "location": {
      "latitude": 42.3601,
      "longitude": -71.0589
    },
    "images": [
      "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=800"
    ]
  }
  ```
- Expected: 201 Created with studio object

**Delete Studio** (DELETE `/studios/:id`)
- Headers: `Authorization: Bearer <host_token>`
- Must own the studio
- Expected: 200 OK with deleted studio object

---

#### 3. **Slot Management (Phase 1 Focus)**

**Create Slot** (POST `/studios/:studioId/slots`)
- Headers: `Authorization: Bearer <host_token>`
- Body:
  ```json
  {
    "start": "2025-01-20T10:00:00.000Z",
    "end": "2025-01-20T14:00:00.000Z",
    "isBooked": false
  }
  ```
- Expected: 201 Created with slot object
- Test overlap detection: Create another slot with overlapping times
  - Expected: 400 Bad Request with overlap error

**List Slots for Studio** (GET `/studios/:studioId/slots`)
- No auth required
- Expected: 200 OK with array of slots sorted by start time

**Update Slot** (PUT `/studios/slots/:slotId`)
- Headers: `Authorization: Bearer <host_token>`
- Body (all fields optional):
  ```json
  {
    "start": "2025-01-20T11:00:00.000Z",
    "isBooked": true
  }
  ```
- Expected: 200 OK with updated slot
- Test validation: Try setting start after end
  - Expected: 400 Bad Request

**Delete Slot** (DELETE `/studios/slots/:slotId`)
- Headers: `Authorization: Bearer <host_token>`
- Expected: 200 OK with deleted slot
- Test booking protection: Try deleting a booked slot
  - Expected: 400 Bad Request

---

### Error Cases to Test

1. **Unauthorized Access**
   - Create/update/delete slots without JWT token
   - Expected: 401 Unauthorized

2. **Forbidden Access**
   - Try to manage slots for a studio you don't own
   - Expected: 403 Forbidden

3. **Validation Errors**
   - Send invalid date formats
   - Omit required fields
   - Expected: 400 Bad Request with validation details

4. **Not Found**
   - Use non-existent studio or slot IDs
   - Expected: 404 Not Found

---

## 📁 File Structure

### Backend
```
LYBR-api/
├── prisma/
│   ├── schema.prisma              # Database schema
│   ├── seed.ts                    # NEW: Seed script
│   └── migrations/
├── src/
│   ├── studios/
│   │   ├── studios.controller.ts  # UPDATED: Added slot endpoints
│   │   ├── studios.service.ts     # UPDATED: Added slot methods
│   │   └── dto/
│   │       ├── create-slot.dto.ts # NEW: Slot creation validation
│   │       └── update-slot.dto.ts # NEW: Slot update validation
│   └── ...
└── package.json                   # UPDATED: Added seed script
```

### Frontend
```
LYBR-web/
└── src/
    ├── App.jsx                    # React Router with role-based routing
    ├── components/
    │   ├── Navbar.jsx             # Role-based navigation
    │   ├── Login.jsx              # Login form
    │   ├── Register.jsx           # Registration form
    │   ├── SearchFilters.jsx      # Real-time search with expandable filters (€/h)
    │   ├── RefundModal.jsx        # Refund confirmation with tiered policy
    │   ├── icons/
    │   │   └── index.jsx          # Centralized Font Awesome icon exports
    │   └── ui/                    # Reusable components (Button, Card, Input, etc.)
    ├── i18n/
    │   └── locales/
    │       ├── fr.json            # French translations (includes bookings.detail.*)
    │       └── en.json            # English translations
    └── pages/
        ├── DiscoverStudios.jsx    # Artist studio browsing with search/filters
        ├── StudioDetailPage.jsx   # Full studio view with booking widget
        ├── MyStudios.jsx          # Host studio management
        ├── CreateStudioPage.jsx   # Studio creation form
        ├── EditStudioPage.jsx     # Studio edit form
        ├── BookingsBoard.jsx      # Kanban booking manager (clickable cards)
        ├── BookingDetailPage.jsx  # NEW: Full booking detail (host + artist)
        ├── ProfilePage.jsx        # User profile view
        ├── EditProfilePage.jsx    # Edit profile form
        ├── HostPayouts.jsx        # Host earnings dashboard
        ├── PayoutSetup.jsx        # IBAN setup form
        ├── MapPage.jsx            # Interactive studio map
        └── HomePage.jsx           # Landing page for guests
```

---

## 🚀 Next Steps (Phase 2) — Status: ✅ COMPLETED

1. **Slot Management Frontend** ✅
   - SlotManagement integrated into host studio detail
   - Calendar view for slots
   - CRUD operations for slots via API

2. **Booking System** ✅
   - Artist can book available slots
   - Payment integration
   - Booking confirmation flow

3. **Notifications** ✅
   - Polling-based notifications with type-specific handling
   - Notification click navigation to relevant pages

4. **Enhanced Features** ✅
   - Studio reviews and ratings
   - Search and filtering (city, price €/h, equipment)
   - Booking detail page (web + mobile) with payment breakdown
   - 🔲 Messaging between hosts and artists (pending)
   - 🔲 WebSocket for real-time notifications (pending)

---

## 🎨 Design System

**Color Palette** (Tailwind custom theme):
- Primary: `#FB350E` (red — CTAs, accents, active states)
- Dark: `#29235C` (purple — text, navbar, gradients)
- Light: `#F2F4F5` (backgrounds)
- Surface/Surface-raised: white-based card backgrounds
- Ink: dark text color
- Muted: secondary text
- Accent: lime green (success accents)
- Coral: booking-related highlights

**Components Library**:
- Button (5 variants: primary, secondary, accent, danger, ghost; 3 sizes: sm, md, lg)
- Input, Textarea, Select
- Card (with Header, Body, Footer)
- Alert (success, error, info)

---

## 📚 API Reference Summary

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/register` | None | Register new user |
| POST | `/auth/login` | None | Login and get JWT |
| GET | `/auth/me` | JWT | Get current user |
| GET | `/studios` | None | List all studios |
| GET | `/studios/:id` | None | Get studio details |
| POST | `/studios` | JWT (host) | Create studio |
| DELETE | `/studios/:id` | JWT (host) | Delete owned studio |
| POST | `/studios/:id/slots` | JWT (host) | Create slot |
| GET | `/studios/:id/slots` | None | List studio slots |
| PUT | `/studios/slots/:slotId` | JWT (host) | Update slot |
| DELETE | `/studios/slots/:slotId` | JWT (host) | Delete slot |

---

## 💡 Key Implementation Details

### Slot Overlap Detection
The system prevents double-booking by checking three overlap scenarios:
1. New slot starts during an existing slot
2. New slot ends during an existing slot
3. New slot completely contains an existing slot

### Role-Based Access Control
- JWT tokens include user role
- `@Roles()` decorator on controller methods
- `RolesGuard` validates user permissions
- Frontend navbar adapts to role

### Database Relations
- User → Studios (one-to-many via `hostId`)
- Studio → Slots (one-to-many with cascade delete)
- Slot → Studio (many-to-one)

---

## 🐛 Troubleshooting

**Backend won't start:**
- Check PostgreSQL is running: `docker ps`
- Verify connection string in `.env`
- Run `npm run prisma:generate`

**Frontend routing issues:**
- Clear localStorage and re-login
- Check JWT token is being stored
- Verify role in token payload

**Seed script fails:**
- Ensure database is empty or run `npx prisma migrate reset`
- Check all dependencies installed: `npm install`

---

## ✅ Testing Checklist

### Phase 1 (Slots & Auth)
- [x] Seed database successfully
- [x] Login as host (`host1@lybr.com`)
- [x] View "My Studios" page showing studios
- [x] Create a new slot via Postman
- [x] Verify overlap detection works
- [x] Update slot time range
- [x] Try to delete a booked slot (should fail)
- [x] Delete an available slot successfully
- [x] Login as artist (`artist1@lybr.com`)
- [x] View "Discover Studios" page showing all studios
- [x] Logout and verify redirect to login

### Current Phase (Booking Detail & UX)
- [ ] Click a booking card on BookingsBoard → navigates to `/bookings/:id`
- [ ] Host sees Approve/Decline buttons for pending bookings
- [ ] Host sees Cancel button for upcoming confirmed bookings
- [ ] Artist sees review section for completed bookings
- [ ] Payment breakdown shows correct amounts (total / 15% fee / 85% earnings)
- [ ] Contact card shows email and phone for both roles
- [ ] Refund/cancellation info card appears for cancelled bookings
- [ ] Back navigation "← Mes réservations" works
- [ ] Page is responsive (two-column on desktop, stacks on mobile)
- [ ] Price filter shows euros (€/h) instead of dollars

---

**Date**: February 2026
**Version**: Late MVP
**Status**: Booking detail pages complete, preparing for user testing
