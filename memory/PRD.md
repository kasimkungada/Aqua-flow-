# AquaFlow — Product Requirements & State

## Original problem statement
Full-stack water delivery management app for the Indian market with Admin Dashboard, Customer Management, Order & Delivery system, Payments, Inventory. Mobile-responsive, blue water theme, Hindi+English labels. Latest scope: transform into a Multi-Business SaaS with Business Registration, Super Admin Panel, plan-based subscriptions, and an extremely simple owner-friendly UI (4 big colorful buttons, Hinglish primary).

## Architecture
- **Frontend**: React 19 + Tailwind + shadcn/ui + lucide-react + sonner toasts, axios api client at `lib/api.js`
- **Backend**: FastAPI + Motor (MongoDB async) + bcrypt + PyJWT, OpenPyXL + ReportLab for exports
- **Auth**: JWT (HS256), token in `localStorage.aquaflow_token`, `Authorization: Bearer`
- **Multi-tenancy**: every domain doc tagged `business_id`. `require_business` dependency injects current tenant id; `require_super_admin` for platform routes.
- **Routes**: 
  - `/` → `HomeRouter` (super_admin → /super, owner → SimpleHome)
  - `/login`, `/signup`, `/onboarding`, `/super`, `/dashboard`, `/customers`, `/customers/:id`, `/orders`, `/deliveries`, `/delivery-boys`, `/payments`, `/inventory`, `/reports`, `/settings`, `/bulk-whatsapp`

## User personas
1. **Business Owner (tenant)** — runs a water-jar delivery shop; mostly non-tech. Primary UI is Simple Mode (4 big buttons). Advanced sidebar accessible via toggle.
2. **Delivery Staff** — assigned to areas, fulfils deliveries (no separate login in current scope; managed by owner).
3. **Super Admin (platform owner)** — manages all registered businesses, changes subscription plans, suspends/deletes tenants.

## Core requirements (static)
- Owner CRUD: customers (with area), orders (manual + recurring), delivery boys, payments (cash/online + UPI deep-link), inventory (full/empty jars + low stock), 31-day khata ledger per customer with rolling balance, monthly reports (Excel + PDF), bulk WhatsApp (bills/reminders/delivery confirms via wa.me deep links), Google Maps route deep-links by area.
- SaaS: business signup with default plan=free, plan limits (Free=50, Basic=200, Pro=unlimited), hard block on customer creation when limit reached, super admin can change plan/active/delete.

## What's been implemented (May 2026)
**Backend**
- Multi-tenant scoping via `business_id` on all collections (customers, orders, payments, delivery_boys, khata_entries, inventory, business_profile).
- `auth.py`: signup, login, my-business (returns plan + usage), require_business, require_super_admin, idempotent seed (owner + super admin), legacy admin migration.
- `super_admin.py`: GET /super/stats, GET /super/businesses, PATCH /super/businesses/{id}/plan, PATCH /super/businesses/{id}/active, DELETE /super/businesses/{id}.
- `routes.py`: plan enforcement on POST /customers (403 at limit).
- `reports.py`, `exports.py`, `whatsapp_routes.py` all scoped by business.

**Frontend**
- New `SimpleHome.jsx` — 4 big colorful buttons (Aaj Ki Delivery, Naya Order, Khata Dekho, Report Dekho) + Hindi subtitles + snapshot strip + quick actions + plan badge + plan-limit warning.
- New `Signup.jsx` — Business Registration with Hinglish labels (Apna business register karo).
- New `SuperPanel.jsx` — platform console with stats tiles, searchable business table, plan dropdown, suspend/delete with confirm.
- Updated `App.js`, `BusinessGate.jsx`, `Layout.jsx` (plan badge + Simple Mode link), `Login.jsx` (Signup link + demo creds for both roles).
- Existing pages (Dashboard, Customers, CustomerDetail/Khata, Orders, Deliveries, DeliveryBoys, Payments, Inventory, Reports, BusinessSettings, BulkWhatsApp) all continue to work in Advanced mode.

## Test status
- 31/31 backend pytest cases pass (`/app/backend/tests/test_aquaflow.py`, `/app/backend/tests/test_multitenant_super.py`).
- All critical frontend flows verified end-to-end (owner login → SimpleHome, super → /super, signup, plan change, RBAC, tenant isolation).
- Test credentials in `/app/memory/test_credentials.md`.

## Prioritized backlog
**P1**
- Stripe/Razorpay self-serve plan upgrade for tenants (currently super admin only).
- Detailed audit log of super admin actions.
- Per-business email notifications on plan change.
- Plan badge upgrade CTA in Layout/SimpleHome that opens upgrade modal.
- Inline form-validation errors on Signup (currently HTML5 default tooltip).

**P2**
- Multi-user per business (manager + staff roles).
- API rate limiting per tenant by plan.
- Public landing page describing plans.
- Free-trial timer / grace period.

## Next action items
- Self-serve plan upgrade with Stripe playbook.
- Public landing page with pricing for inbound conversion.
