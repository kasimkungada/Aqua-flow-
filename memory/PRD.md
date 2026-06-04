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

## What's been implemented (May 2026 + Jun 2026)
**Backend**
- Multi-tenant scoping via `business_id` on all collections.
- `auth.py`: signup, login, my-business, require_business, require_super_admin, seed, migration.
- `super_admin.py`: super-admin endpoints.
- `routes.py`: plan enforcement on POST /customers.
- `models.py`: BusinessProfile gained `language` (en/hi/gu/bn/ur/ar/es/fr). Stored per-tenant.

**Frontend**
- `SimpleHome.jsx` — 4 big colorful buttons, fully translated.
- `Signup.jsx`, `SuperPanel.jsx`, `Onboarding.jsx` (now 2-step: language picker → business form).
- `BusinessSettings.jsx` — App Language card with 8-language tile picker; click persists immediately to backend AND switches UI.
- **i18n system** (`/app/frontend/src/i18n/`):
  - `translations.js` — dictionary covering nav/home/login/signup/onboarding/dashboard/settings/common (80+ keys × 8 languages).
  - `LanguageContext.jsx` — provider + `useT()` + `useLang()` hooks. Sets `<html lang>` + `dir="rtl"` for Arabic/Urdu globally.
  - `LanguageBridge.jsx` — syncs `business.language` from backend → context on login.
- All dual-language Hindi patterns removed across Dashboard, Customers, Orders, Deliveries, DeliveryBoys, Payments, Inventory, Reports, CustomerDetail, StatusBadge, Login, Layout, SimpleHome.

## Test status
- 59/59 backend pytest cases pass (test_aquaflow.py + test_multitenant_super.py + test_language.py + test_cookie_auth.py with 17 new cookie-auth cases).
- All critical frontend flows verified end-to-end via Playwright (cookie login, dashboard, logout cookie clear, signup w/o localStorage token, i18n live-switch, multi-tenant isolation, plan enforcement, RBAC).
- Test credentials in `/app/memory/test_credentials.md`.

## Security & quality posture (June 2026 audit)
- **Auth tokens** are stored ONLY in httpOnly cookies (`access_token`; HttpOnly, Secure, SameSite=Lax, Max-Age=86400, Path=/). No JS code reads/writes auth tokens.
- **CORS** toggles `allow_credentials` based on `CORS_ORIGINS` (false on wildcard, true on specific origins).
- All Context providers (Auth, Business, Language) wrap their value in `useMemo` to avoid spurious re-renders.
- Every `useEffect`/`useCallback` in Customers, CustomerDetail, Dashboard, Orders, Reports has correct deps; no `eslint-disable next-line` remains.
- Empty catches replaced with `console.warn(...)` in AuthContext, BusinessContext, LanguageContext, Customers.
- Shared `downloadFile(path, filename)` helper in `lib/api.js` (cookie credentials) replaces inline `fetch(headers: Authorization)` patterns in Reports + CustomerDetail.
- `craco.config.js` no longer console.warns on optional dev plugins.
- Secrets are env-driven (JWT_SECRET, ADMIN_*, SUPER_ADMIN_*).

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
