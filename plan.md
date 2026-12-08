# MERN Implementation & Testing Plan: Event Management & Registration Platform

> **Reference:** [Event Platform Hiring Assignment.pdf](./Event%20Platform%20Hiring%20Assignment.pdf)  
> **Tech Stack:** MongoDB (Mongoose) + Express.js + React (Vite + Tailwind CSS) + Node.js (MERN)

---

## Architecture & Core Rules

- **Backend (`server/`):** Express REST API, Mongoose models (`Organization`, `Event`, `TicketCategory`, `Registration`, `AdminUser`), JWT auth in HTTP-only cookies, `bcryptjs` password hashing, `zod` validation, `multer` file upload, `nodemailer` email delivery.
- **Frontend (`client/`):** React + Vite + React Router + Tailwind CSS + Axios (`withCredentials: true`).
- **Database Choice Rationale (for README):** MongoDB document structure naturally fits dynamic `landingConfig` (custom sections, styles) and variable `formSchema` / participant `responses`, while ticket inventory updates use atomic `$inc` operations to prevent overbooking.
- **Non-Negotiable Rules:**
  - Server-side multi-tenant isolation (`event.organizationId === req.orgId`) on every protected route.
  - Client + server validation on every form.
  - Regular Git commits per phase/feature; never commit `.env` (provide `.env.example`).

---

## Phase 1: Project Setup, Database & Organization Auth *(Module 1)*

### Scope
- Monorepo setup (`server/` & `client/`), `.env.example`, `.gitignore`, MongoDB connection, Mongoose schemas.
- Organization Sign-up (name, email, phone, password, logo, description), Login, Logout, Auth persistence (`/api/auth/me`), and server-side ownership guards.

### Working (How It Works)
1. **Signup Flow:** User submits org details + logo image -> `multer` saves image & returns `logoUrl` -> `zod` validates payload -> `bcryptjs` hashes password -> `Organization` document created in MongoDB -> JWT signed & set in HTTP-only cookie.
2. **Login Flow:** Email + password verified via `bcrypt.compare()` -> JWT issued in cookie (`httpOnly`, `sameSite`).
3. **Access Control Middleware:**
   - `verifyOrgAuth`: Reads JWT cookie, attaches `req.orgId`, rejects invalid/missing token with `401`.
   - `verifyEventOwnership`: Loads `Event` by `:id`, verifies `event.organizationId.equals(req.orgId)`, rejects mismatch with `403`.

### Testing Plan
- **Unit Tests:**
  - Password hashing helper returns hash !== plaintext and `comparePassword()` passes/fails accurately.
  - JWT `signToken()` & `verifyToken()` return expected payload (`orgId`) and throw on tampered/expired tokens.
  - Auth Zod schemas reject weak passwords, invalid email formats, missing org name/phone.
- **Integration Tests:**
  - `POST /api/auth/signup`: Creates `Organization` in test DB, saves logo URL, returns `201` without `passwordHash` in response; duplicate email returns `409`.
  - `POST /api/auth/login`: Valid credentials set auth cookie (`200`); wrong password returns `401`.
  - `GET /api/auth/me`: Returns current org when cookie present; `401` when absent.
  - `verifyEventOwnership`: Org B requesting Org A's resource returns `403 Forbidden`.
- **Functional / E2E Tests:**
  - Open `/signup` -> register Org A with logo -> redirected to `/dashboard`.
  - Refresh page -> session stays active via `/api/auth/me`.
  - Click Logout -> cookie cleared -> visiting `/dashboard` redirects to `/login`.

### Git Milestone
`feat(phase-1): initialize MERN workspace, DB models, and org auth with ownership middleware`

---

## Phase 2: Organization Dashboard, Event Creation & Ticket Categories *(Modules 2, 3, 6)*

### Scope
- Org Dashboard: Total events, active events, total registrations, upcoming vs past events, recent registrations, quick "Create Event" action.
- Event Creation: Basic details (name, description, category, date, start/end time, online/offline, venue/location, organizer details, contact info) + Banner & Logo upload + unique readable `slug`.
- Ticket Categories & Capacity: Multiple free categories (e.g., General, Student Pass, VIP), per-category quantity, event `maxCapacity`, `regStartDate` & `regEndDate`.

### Working (How It Works)
1. **Dashboard Aggregation:** `GET /api/dashboard` queries `Event` where `organizationId: req.orgId`, computes counts (`totalEvents`, `activeEvents` where `status === 'published'`), splits events by `eventDate >= today` (upcoming) vs `< today` (past), and fetches latest `Registration` docs across org's events.
2. **Event Creation:** `POST /api/events` validates fields, uploads banner/logo, slugifies `title` (e.g. `techfest-2027`, appending short suffix if slug exists), initializes default `landingConfig` and `formSchema`, saves `Event` with `status: 'draft'`.
3. **Ticket Setup:** `PUT /api/events/:id/tickets` validates `regStartDate < regEndDate`, ensures `maxCapacity > 0`, and upserts `TicketCategory` records while blocking reduction of `quantity` below current `bookedCount`.

### Testing Plan
- **Unit Tests:**
  - `generateUniqueSlug("TechFest 2027!")` produces `"techfest-2027"`.
  - Date window validator rejects `regEndDate <= regStartDate` and `endTime <= startTime`.
  - Ticket quantity validator rejects negative/zero quantity or `quantity < bookedCount`.
- **Integration Tests:**
  - `GET /api/dashboard`: Returns exact counts scoped strictly to logged-in `orgId` (Org B events excluded).
  - `POST /api/events`: Creates event with default `draft` status, stores banner/logo URLs, handles duplicate title slugs cleanly.
  - `PUT /api/events/:id/tickets`: Creates multiple categories, updates existing ones, returns `400` if `quantity < bookedCount`, returns `403` for non-owner org.
- **Functional / E2E Tests:**
  - Login -> Dashboard shows `0` stats and empty state -> Click "Create New Event".
  - Fill event form + upload banner & logo -> Add 2 ticket categories (`Student Pass: 100`, `VIP: 20`), max capacity `120`, registration dates -> Save -> Event appears under Upcoming Events on Dashboard.

### Git Milestone
`feat(phase-2): add org dashboard, event creation with media upload, and ticket categories`

---

## Phase 3: Landing Page Builder & Live Preview *(Module 4 — Most Important)*

### Scope
- No-code Landing Page Builder with at least 1 polished template *(Bonus: 2+ templates)*.
- Editable headings, event description, highlights, custom banners/images.
- 7 configurable sections: `About the Event`, `Event Schedule`, `Speakers / Guests`, `Sponsors`, `Venue Details`, `FAQs`, `Contact Information`.
- Add, remove, and reorder sections (Up/Down buttons; *Bonus: drag-and-drop*).
- Theme customization (colors, fonts, appearance) + **Preview** mode before publishing.

### Working (How It Works)
1. **State Schema:** `event.landingConfig` stores:
   - `templateId`: `"modern"`
   - `theme`: `{ primaryColor, accentColor, fontFamily }`
   - `hero`: `{ heading, subheading, bannerUrl, highlights[] }`
   - `sections`: ordered array `[{ id, type, title, enabled, data }]`
2. **Builder UI:** Left panel edits theme/hero/sections and uses `moveSection(index, -1 | +1)` to reorder; Right panel renders `<LandingRenderer config={draftConfig} />` in real time.
3. **Persistence & Preview:** `PATCH /api/events/:id/landing` validates and saves `landingConfig`; "Preview" opens full-screen/modal view matching exact public `/event/:slug` layout.

### Testing Plan
- **Unit Tests:**
  - `reorderSections()` helper moves items up/down accurately and preserves bounds (`index 0` cannot move up, last cannot move down).
  - `toggleSection()` toggles `enabled` flag without losing saved `data`.
  - `landingConfig` Zod validator rejects invalid hex color codes or unsupported section types.
- **Integration Tests:**
  - `PATCH /api/events/:id/landing`: Saves updated `theme`, `hero`, and reordered `sections` array to MongoDB and persists across `GET /api/events/:id`.
  - Non-owner org receives `403` when attempting `PATCH /api/events/:id/landing`.
- **Functional / E2E Tests:**
  - Open Landing Page Builder -> change primary color & font -> edit heading & add 3 highlights -> upload custom image -> add Speaker & FAQ items -> move `Speakers` above `Schedule` using Up button -> click **Save** & **Preview** -> verify exact order, colors, and content render in Preview.

### Git Milestone
`feat(phase-3): implement landing page builder with section reordering, theming, and preview`

---

## Phase 4: Dynamic Registration Form Builder *(Module 5)*

### Scope
- Organizations build custom participant registration forms without writing code.
- Add/remove fields, reorder fields, mark each field Mandatory or Optional.
- Field types: `short_text`, `long_text`, `email`, `phone`, `number`, `dropdown`, `radio`, `checkbox`, `date` *(Bonus: file upload)*.
- Custom options editor for `dropdown`, `radio`, and `checkbox` fields.

### Working (How It Works)
1. **Schema Storage:** `event.formSchema` holds an ordered array of field definitions:
   `{ id, label, type, required, placeholder, options[] }`.
2. **Builder UI:** Clicking "Add Field" appends a field card; selecting `dropdown`, `radio`, or `checkbox` reveals an options list editor (add/remove option tags).
3. **Persistence:** `PATCH /api/events/:id/form` validates schema integrity (e.g., option-based types must have at least 1 non-empty option, unique field IDs) and saves to `Event`.

### Testing Plan
- **Unit Tests:**
  - Dynamic field validator checks: `dropdown`/`radio`/`checkbox` without options fails; empty label fails.
  - Dynamic submission validator (`validateDynamicResponses(formSchema, answers)`): checks required fields, email format, phone format, numeric parsing, and valid choice membership.
- **Integration Tests:**
  - `PATCH /api/events/:id/form`: Saves all 9 field types with custom options and returns `200`; rejects malformed field types with `400`.
  - Reloading `/dashboard/events/:id/form-builder` fetches and hydrates saved fields accurately.
- **Functional / E2E Tests:**
  - Add `Full Name` (short_text, required), `Email` (email, required), `Phone` (phone, required), `Year` (dropdown: `1st, 2nd, 3rd`, required), `Tracks` (checkbox: `Web, AI`, optional), `Lunch` (radio: `Yes, No`, required) -> Save -> Reload page -> verify all fields & options persist.

### Git Milestone
`feat(phase-4): build dynamic registration form builder and shared dynamic validator`

---

## Phase 5: Publishing, Public Link & Participant Registration *(Modules 7 & 8)*

### Scope
- Publish, Unpublish, Close Registrations controls + unique readable public URL (`/event/:slug`).
- Public access without login: view full landing page, ticket categories with remaining seats, fill dynamic form, and submit registration.
- Auto-close when seats run out (`0` remaining) or `regEndDate` passes.
- Save all fields in DB, generate unique `registrationCode`, store ticket category, show Confirmation Page, and send Confirmation Email *(Bonus: QR code ticket)*.

### Working (How It Works)
1. **Publish Gate:** `PATCH /api/events/:id/status` checks that event has at least 1 `TicketCategory` before allowing `published`.
2. **Public Fetch (`GET /api/public/events/:slug`):** Rejects `draft` events (`404`); computes `remainingSeats` per category and overall event capacity; returns `registrationOpen` boolean + closure reason (`"sold_out"`, `"expired"`, `"closed"`).
3. **Registration Submit (`POST /api/public/events/:slug/register`):**
   - Validates `status === 'published'` and `now` within `[regStartDate, regEndDate]`.
   - Runs `validateDynamicResponses(event.formSchema, req.body.responses)`.
   - Atomically increments `TicketCategory.bookedCount` using `findOneAndUpdate({ _id, eventId, $expr: { $lt: ["$bookedCount", "$quantity"] } }, { $inc: { bookedCount: 1 } })`.
   - Checks event-level `maxCapacity`; if exceeded, rolls back `$inc` and returns `409 Conflict`.
   - Creates `Registration` with unique `registrationCode` (e.g., `REG-TF27-A1B2C3`).
   - Sends confirmation email via `nodemailer` (errors logged without failing saved registration).

### Testing Plan
- **Unit Tests:**
  - `computeRegistrationAvailability(event, categories, now)` returns open/closed states for: before `regStartDate`, after `regEndDate`, `totalRemaining === 0`, `status === 'closed'`.
  - `generateRegistrationCode()` produces unique uppercase codes matching expected pattern.
- **Integration Tests:**
  - `GET /api/public/events/:slug`: `404` when `draft`; `200` when `published` with accurate `remainingSeats`.
  - `POST /api/public/events/:slug/register`:
    - Missing required dynamic field or bad email/phone -> `400`, `bookedCount` unchanged.
    - Valid payload -> `201`, `Registration` saved, `bookedCount` incremented by `1`, mailer invoked once with participant email & `registrationCode`.
    - Parallel/concurrent requests when only `1` seat remains -> **only 1 succeeds (`201`)**, second fails (`409` Sold Out), no overbooking!
    - Request after `regEndDate` -> `400/409` Registration Closed.
- **Functional / E2E Tests:**
  - Publish event -> Copy `/event/:slug` -> Open in Incognito window (no login) -> Verify landing page renders -> Submit invalid email (see inline error) -> Select `Student Pass` & submit valid form -> See Confirmation Page with Registration ID -> Verify Confirmation Email arrives (Mailtrap/Gmail) -> Verify remaining seats decreased by 1; register last seat and confirm form auto-closes.

### Git Milestone
`feat(phase-5): implement publishing, public event page, atomic registration, and email confirmation`

---

## Phase 6: Event Management Dashboard & UI/UX Polish *(Modules 9 & 11)*

### Scope
- Per-event stats: total registrations, registrations per ticket category, remaining seats.
- Participant management: view all participants + full dynamic responses, search by name/email/phone, filter by ticket category & registration date, **Export CSV**.
- Event actions: edit details, edit landing page, edit tickets, close registrations, publish/unpublish, cancel/delete event.
- UI/UX audit: responsive (mobile, tablet, desktop), client+server validation, loading states, empty states, clear error messages.

### Working (How It Works)
1. **Analytics & List (`GET /api/events/:id/manage` & `/registrations`):** Builds MongoDB filter query (`$or` regex on `participantName`, `participantEmail`, `participantPhone`; exact match on `ticketCategoryId`; `createdAt` date range `$gte`/`$lte`) and returns paginated results + category breakdown.
2. **CSV Export (`GET /api/events/:id/registrations/export`):** Collects fixed columns (`Registration Code`, `Name`, `Email`, `Phone`, `Ticket Category`, `Registered At`) + dynamic headers from `event.formSchema`, escapes quotes/commas/CSV-injection prefixes, sets `Content-Type: text/csv` & `Content-Disposition: attachment`.
3. **Event Lifecycle Actions:** Cancel marks `status = 'cancelled'`; Delete cleans up associated `TicketCategory` & `Registration` docs (with confirmation dialog).

### Testing Plan
- **Unit Tests:**
  - `formatRegistrationsToCSV(registrations, formSchema)` handles commas, quotes, missing optional fields, and multi-select checkbox arrays cleanly.
  - Query filter builder constructs safe regex & date range MongoDB queries.
- **Integration Tests:**
  - `GET /api/events/:id/registrations?search=rahul&category=...&from=...&to=...` returns exact matching subset.
  - `GET /api/events/:id/registrations/export` returns `200`, `text/csv`, and accurate row count + headers.
  - `DELETE /api/events/:id` removes event + tickets + registrations (`403` for non-owner).
- **Functional / E2E Tests:**
  - Open Event Management Dashboard -> Verify stats match actual registrations -> Search `"Rahul"`, filter by `Student Pass` and date -> Click a row to view full dynamic answers -> Click **Export CSV** and open downloaded `.csv` file -> Test mobile (`375px`), tablet (`768px`), and desktop (`1280px`) layouts.

### Git Milestone
`feat(phase-6): add event management dashboard, search/filters, CSV export, and UI polish`

---

## Phase 7: Bonus Features *(Only After Phases 1–6 Pass Completely)*

### Scope
1. **Downloadable QR Ticket:** `qrcode` data URL generated per `registrationCode` on Confirmation Page + downloadable PNG/print view.
2. **2nd Landing Page Template + Drag-and-Drop:** Second layout template (`"editorial"`) + `@dnd-kit` drag-and-drop section/field ordering.
3. **Registrations-Over-Time Chart:** Daily registration trend chart on Event Management Dashboard.
4. **Admin Panel *(Module 10)*:** Separate `/admin/login` and `/admin` dashboard to view all orgs, all events, platform total registrations, activate/deactivate organizations (blocking deactivated org login/actions), and take down inappropriate events.

### Testing Plan
- **Unit:** QR payload contains exact `registrationCode`; chart data aggregator groups registrations by `YYYY-MM-DD`; admin middleware rejects org tokens (`403`).
- **Integration:** `PATCH /api/admin/orgs/:id/toggle` sets `isActive: false` and blocks that org's subsequent login/API calls; `PATCH /api/admin/events/:id/takedown` hides event from public `/event/:slug`.
- **Functional:** Login as Admin -> view platform metrics -> deactivate test org -> verify org login fails -> take down test event -> verify public URL shows unavailable.

### Git Milestone
`feat(phase-7): add bonus QR tickets, second template, analytics chart, and admin panel`

---

## Phase 8: Final Verification, Documentation, Deployment & Demo Video

### Scope
- Full regression test across Modules 1–11.
- Deploy Backend (`Render`/`Railway`), Frontend (`Vercel`/`Netlify`), Database (`MongoDB Atlas`).
- Complete `README.md` (overview, stack & DB rationale, local setup + `.env.example`, ER diagram, test org & admin credentials, features completed/skipped, assumptions).
- Record **3–5 minute Demo Video** covering: Org Sign-up -> Create Event -> Landing Builder -> Form Builder -> Tickets -> Publish -> Public Registration -> Management Dashboard & CSV Export.

### Testing Plan
- **Production Smoke Test (Live Deployed URLs):**
  - Run full happy path + 1 negative/ownership test on live URLs (confirming CORS, cookies, file uploads, and email work in production).
  - Clone repo fresh in a temp folder and verify setup instructions in `README.md` work from scratch.

### Git Milestone
`docs(phase-8): finalize README, .env.example, and deployment configuration`
