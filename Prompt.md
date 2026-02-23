Frontend — Navigation & Role-Based Access:

_Documentation refresh: 2026-02-23_

## Note (2026-02-23)
The original prompt scope (Phase 1: role-based navigation, slot management, seed scripts) has been fully implemented and extended through multiple subsequent phases including payments, bookings, reviews, host views, booking detail pages, and mobile polish. See AGENTS.md and PROJECT_REFERENCE.md for the current state.

Navigation Bar Implementation:

Display navigation options based on user roles.

If the user is a Host:

Show a “Create Studio” button.

Show “My Studios” to view their own studios on a dedicated page.

If the user is a Client:

Show “Discover Studios” in the navbar.

Clicking “Discover Studios” should display a page listing all available studios.

Routing Setup:

Establish the necessary routes for all views and components described above.

Make sure role-based navigation and routing are functional and intuitive.

Backend — Phase 1: Slot Management (Host):

Slot Management API (Phase 1):

Develop backend functionality to allow Hosts to manage slots for their studios.

Implement all necessary models, controllers, and routes needed for managing slots.

Ensure endpoints allow creation, listing, updating, and deletion of slots.

Seeding & Demo Data:

Seed Scripts (with Prisma):

Create Prisma seed scripts to generate demo data for:

Users

Studios

Slots

Documentation:

Project Documentation File:

List and explain every change or feature implemented (frontend & backend).

Include instructions for:

Testing the slot management API using Postman (endpoints, expected payloads, etc.).

Running the Prisma seed scripts, including setup and execution commands.

Deliverables:

Functional role-based navbar and routing (Host/Client views)

Complete backend slot management for Hosts (Phase 1)

Prisma seed scripts for demo data

One documentation file explaining:

All changes

How to test slot management API (Postman guide)

How to seed data

Objective:
Ensure each step is completed and documented clearly so the project can be tested and demoed efficiently.