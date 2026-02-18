# LYBR Phase 1 Implementation Guide

_Documentation refresh: 2026-02-18_

## Recent Pushes (2026-02-18)
- `bb348f8` — improved mobile Discover/Map experience (tab bar behavior, preselected studio handoff to map, spacing and icon updates).
- `07f17ed` — improved authentication error handling and user-state reliability.
- Mobile auth bootstrap now preserves local session on offline/network errors and invalidates only on `401/403`.
- Quick diagnostics pass on modified mobile files is clean.

## Overview
This document covers all changes made in Phase 1 of the LYBR platform development, focusing on role-based navigation, slot management for hosts, and testing setup.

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
    ├── App.jsx                    # UPDATED: React Router integration
    ├── components/
    │   ├── Navbar.jsx             # NEW: Role-based navigation
    │   ├── Login.jsx              # Existing
    │   ├── Register.jsx           # Existing
    │   ├── CreateStudio.jsx       # Existing
    │   └── ui/                    # Reusable components
    └── pages/
        ├── DiscoverStudios.jsx    # NEW: Artist studio browsing
        ├── MyStudios.jsx          # NEW: Host studio management
        └── CreateStudioPage.jsx   # NEW: Studio creation wrapper
```

---

## 🚀 Next Steps (Phase 2)

1. **Slot Management Frontend**
   - Create SlotManagement page/component
   - Calendar view for slots
   - CRUD operations for slots via API

2. **Booking System**
   - Artist can book available slots
   - Payment integration
   - Booking confirmation flow

3. **Real-time Updates**
   - WebSocket for slot availability
   - Notifications for bookings

4. **Enhanced Features**
   - Studio reviews and ratings
   - Messaging between hosts and artists
   - Search and filtering

---

## 🎨 Design System

**Color Palette** (Tailwind custom theme):
- Blue: `#29335C` (primary, navbar)
- Orange: `#FB350E` (accent, CTAs)
- Grey: `#78828A` (secondary text)
- Text: `#171725` (primary text)
- White/Black: Standard uses

**Components Library**:
- Button (3 variants: primary, secondary, outline)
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

- [ ] Seed database successfully
- [ ] Login as host (`host1@lybr.com`)
- [ ] View "My Studios" page showing 2 studios
- [ ] Create a new slot via Postman
- [ ] Verify overlap detection works
- [ ] Update slot time range
- [ ] Try to delete a booked slot (should fail)
- [ ] Delete an available slot successfully
- [ ] Login as artist (`artist1@lybr.com`)
- [ ] View "Discover Studios" page showing all studios
- [ ] Logout and verify redirect to login

---

**Date**: January 2025  
**Version**: Phase 1 Complete  
**Status**: Ready for Phase 2 Development
