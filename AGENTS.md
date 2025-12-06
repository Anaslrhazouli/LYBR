# AGENTS.md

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
  - Available icons: Bell, CalendarPlus, CheckCircle, CircleXmark, Star, Clock, Trash, Check, CheckDouble, and all equipment/amenity icons.
- **Components**: Button, Card, Input, Textarea, Select, Alert, Modal (in `components/ui/`).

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
- **Status**: Mid MVP. Core booking loop is functional end-to-end.
- **Completed**:
    - ✅ Full Studios CRUD (create, read, update, delete) with equipment support.
    - ✅ Flexible booking system (dropdown time selection with auto-calculated duration).
    - ✅ Host dashboard (My Studios, create/edit forms, slot management).
    - ✅ Artist booking flow (Discover → Detail → Book).
    - ✅ Bookings board with Kanban columns + Calendar view toggle.
    - ✅ Bookings calendar with monthly navigation, booking indicators, day selection panel.
    - ✅ Design system with custom colors, fonts, and component library.
    - ✅ i18n internationalization (French/English) with language switcher.
    - ✅ Notifications system with polling (booking requests, confirmations, cancellations, reviews).
- **Immediate Priorities**:
    1. **Backend**: Add search/filter params to studios list, Reviews API.
    2. **Frontend**: Search UI on Discover, Reviews display/submit, Profile pages.
- **Phase 2 Backlog**:
    - Accept/Decline booking directly from notification dropdown.
    - Real-time notifications with WebSocket.
    - Chat system between artists and hosts.
    - **Payment integration with Stripe** (France-optimized: 2.9% + €0.30/transaction).

## Key Components Reference

### Backend Endpoints
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/auth/register` | Register new user | Public |
| POST | `/auth/login` | Login user | Public |
| GET | `/auth/me` | Get current user | Auth |
| POST | `/studios` | Create studio | Host |
| GET | `/studios` | List all studios (with filters) | Public |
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
| GET | `/bookings` | List bookings (paginated, filterable) | Auth |
| POST | `/reviews` | Create review for completed booking | Artist |
| GET | `/reviews/studio/:studioId` | Get studio reviews | Public |
| GET | `/reviews/my` | Get user's reviews | Auth |
| GET | `/reviews/check/:bookingId` | Check if booking is reviewable | Auth |
| GET | `/users/profile` | Get current user profile | Auth |
| PATCH | `/users/profile` | Update current user profile | Auth |
| POST | `/users/change-password` | Change password | Auth |
| GET | `/users/:id` | Get public user profile | Public |

### Frontend Pages
| Route | Component | Description |
|-------|-----------|-------------|
| `/discover` | DiscoverStudios | Browse all studios |
| `/studios/:id` | StudioDetailPage | Full studio view with booking |
| `/studios/:id/edit` | EditStudioPage | Edit studio form (host) |
| `/my-studios` | MyStudios | Host's studio list |
| `/create-studio` | CreateStudioPage | New studio form |
| `/bookings` | BookingsBoard | Kanban booking manager |
| `/profile` | ProfilePage | User profile view |
| `/profile/edit` | EditProfilePage | Edit profile & password |

### Reusable Components
- `StudioCard` - Studio preview card with slots badge.
- `StudioForm` - Shared create/edit form with equipment.
- `EquipmentSelector` - Airbnb-style equipment picker.
- `EquipmentDisplay` - Grouped equipment view for detail page.
- `BookingModal` - Dropdown-based time selection (start/end) with duration badge.
- `BookingsCalendar` - Monthly calendar view with booking indicators and day panel.
- `ReviewModal` - Star rating picker with success animation.
- `SearchFilters` - Real-time search with expandable filters panel.
- `PriceRangeSlider` - Dual-thumb slider for min/max price.
- `LanguageSwitcher` - Flag-based FR/EN language toggle.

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
