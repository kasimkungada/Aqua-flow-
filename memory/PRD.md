# AquaFlow — Water Delivery Management (Admin)

## Problem Statement
Full-stack water delivery management app for the Indian market. Admin-facing
dashboard to manage customers, orders, deliveries, delivery staff, payments
(khata), and jar inventory. Bilingual (English + Hindi) labels where helpful.

## Architecture
- Frontend: React (CRA + craco), Tailwind, Shadcn UI, lucide-react, sonner
- Backend: FastAPI + Motor (MongoDB async)
- Auth: JWT (HS256) with Bearer token in Authorization header, stored in localStorage key `aquaflow_token`
- DB: MongoDB (single DB `aquaflow_db`) with string UUIDs as `id` field
- Routing: `/api/*` behind Kubernetes ingress → backend port 8001

## User Personas
- Indian small/mid water-jar supplier owner (primary admin)

## Core Requirements
1. Admin dashboard: overview cards, recent orders, 7-day delivery trend, khata & inventory summary
2. Customer CRUD + search + per-customer balance due
3. Orders: create, filter by status, assign delivery boy, dispatch, mark delivered (auto inventory update + timestamp)
4. Delivery Staff CRUD + active toggle
5. Payments: record cash/online, decrement customer balance, cumulative update of order payment_status
6. Inventory: full/empty jars, low-stock threshold + alert

## Implemented (2026-02-03)
- JWT auth (login, me, logout) + idempotent admin seed
- Full CRUD + dashboard aggregates
- Bilingual EN/HI labels across UI
- Mobile-responsive (sidebar drawer on mobile)
- Bug fix: cumulative payment_status aggregation (2026-02-03)

## Updated (2026-02-06)
- Removed demo seed data and disabled seed_demo on startup (clean app, ready for real customers)
- Added Reports page with 3 tabs (Daily, Weekly, Monthly) including metrics cards, bar + line charts (recharts), top-customer and best-staff tables, and PDF export via browser print

## Updated (2026-02-11)
- Added Customer Detail page at `/customers/:id` with 3 tabs: Monthly Khata, Orders, Profile
- New backend endpoints `GET/PUT /api/customers/{id}/khata` backed by `khata_entries` collection
- Monthly Khata: month/year picker, 31-row editable table (jars delivered/returned/notes), running balance jars, footer summary (total jars, month amount, previous due, grand total due), Download PDF (print) + Share on WhatsApp (`wa.me`)
- Tri-lingual labels (English / हिंदी / ગુજરાતી) across the khata feature
- Customer rows in the list are now clickable links to the detail page

## Updated (2026-02-18) — Area / Zone organisation
- Required `area` field on Customer; persisted as `customer_area` on Orders at creation
- New endpoint `GET /api/customers/areas` (distinct list); `?area=` filter on customers & orders
- Customers page: filter pill bar (All + per-area), area-grouped sections with count badge
- Deliveries page: numbered area groups (1, 2, …) with header "{Area} — N deliveries pending" so the owner knows route order
- Dashboard: new "Pending by Area" card with per-area pending counts

## Updated (2026-02-18) — Auto-assign by area & route optimisation
- `POST /api/orders` now auto-assigns the active delivery boy whose `area` matches the customer's area when no `delivery_boy_id` is passed.
- New `GET /api/area-staff` returns `{ area: { boy_id, boy_name } }` map.
- Orders dialog auto-suggests the area's default boy on customer change with a visible hint badge ("Auto-assigning X for area Y" / "No active staff for area Y").
- Deliveries page sorts area groups by staff-availability (has-staff first), then pending count desc, then alpha. Each area shows a Staff badge.
- Dashboard "Pending by Area" rows now include the staff name (or amber "No staff assigned").

## Updated (2026-05-29) — Maps, Exports, UPI & Auto-WhatsApp
- **Route Map**: Deliveries page has a **"View Route"** button → modal lists ordered stops (by area route) → **"Open in Google Maps"** launches `maps.google.com/dir` URL with each customer address as a waypoint.
- **Excel export** at `GET /api/reports/export/excel?year=&month=` — 2 sheets ("Customer Data" per-day rows, "Area Summary" totals). Reports → Monthly → **Excel** button.
- **PDF bill** at `GET /api/reports/export/pdf?year=&month=&customer_id=` — branded ReportLab PDF with business logo, daily detail table, totals, UPI footer. Khata page → **PDF Bill** button.
- **UPI payments**: BusinessProfile has new `upi_id` field. Khata page → **Pay Now (UPI)** opens `upi://pay?…` deep link, **Mark as Paid** records the full payment. UPI link is auto-embedded in WhatsApp bill messages.
- **Bulk WhatsApp** at `/bulk-whatsapp?mode=bills|reminders|delivery-confirms` — opens a queue with per-row "Send" buttons and "Send All" (350ms-spaced window.open).
- **Dashboard banners**: 3 conditional auto-WhatsApp banners — month-start bills (day ≤ 5), Sunday reminders, end-of-day delivery confirmations.
- New endpoints: `GET /api/whatsapp/queue/bills|reminders|delivery-confirms`, `GET /api/whatsapp/banners`.

## Updated (2026-02-11) — Business Onboarding & Settings
- New `business_profile` singleton collection + `GET/PUT /api/business`
- Onboarding gate: first login without a profile → forced to `/onboarding` form (name, owner, phone, city, default price, optional logo as base64)
- New `/settings` page (Business Settings) editable anytime, in sidebar nav
- Sidebar header now shows business name + city + uploaded logo (fallback to "AquaFlow")
- Centralised WhatsApp templates in `lib/whatsapp.js`: bill (Khata), delivery confirmation (Deliveries), payment reminder (Customers with dues). All templates use the saved business name dynamically.

## Backlog (next)
- P1: Order history on customer detail page (API exists, UI pending)
- P1: Auto-generate recurring orders (daily/weekly) via a scheduled job
- P2: WhatsApp/SMS notifications on dispatch/delivery (Twilio / WhatsApp Cloud API)
- P2: Export monthly revenue report as PDF/CSV
- P2: Multi-admin accounts + roles (admin vs staff)
- P2: Customer-facing order placement portal

## Test Credentials
See `/app/memory/test_credentials.md`.

## Known Limitations
- Recurring schedule setting is stored on customer but jobs are not auto-run yet
- No WhatsApp/SMS integration (per user choice)
