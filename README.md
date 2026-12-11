# EventCraft — Event Management & Registration Platform

Full-stack MERN application where organizations sign up, create events, design custom no-code landing pages and dynamic registration forms, manage free ticket capacity, publish shareable public event URLs, collect registrations with confirmation emails + QR tickets, and export participant data.

Built for the **Addon Shareware Private Limited** fresher hiring assignment.

---

## Tech Stack & Architecture Rationale

| Layer | Choice | Why This Choice |
| :--- | :--- | :--- |
| **Frontend** | **React 19 + Vite + React Router v7** | Fast SPA navigation with nested `<Outlet />` workspace routes (`EventWorkspaceLayout`) so switching between Details, Landing Builder, Form Builder, and Manage tabs updates only the inner view without full-page reloads. |
| **Styling** | **Tailwind CSS + Lucide Icons** | Rapid responsive UI across mobile, tablet, and desktop with consistent error states, loading skeletons, and toast feedback. |
| **Backend** | **Node.js + Express.js** | Clean REST API architecture (`routes -> controllers -> middleware -> models`) with centralized error handling and strict server-side multi-tenant isolation. |
| **Database** | **MongoDB (Atlas) + Mongoose** | **Why MongoDB:** Each event's Landing Page (`landingConfig`: custom theme, hero, ordered modular sections with varying `data` payloads), Dynamic Form (`formSchema`), and participant submissions (`responses`) are naturally schema-flexible documents. Meanwhile, ticket inventory deductions use atomic conditional updates (`findOneAndUpdate` with `$expr: { $lt: ['$bookedCount', '$quantity'] }` and `$inc`) to prevent overbooking under concurrent requests. |
| **Auth & Security** | **JWT (HTTP-only cookies) + `bcryptjs` + `helmet` + `zod`** | Passwords hashed with bcrypt, stateless HTTP-only session cookies, Zod request validation on both client and server, and server-side ownership guards (`verifyEventOwnership`). |
| **Email & QR** | **Nodemailer (Gmail SMTP / Sandbox) + `qrcode`** | Sends confirmation emails upon participant registration and generates downloadable PNG QR tickets encoding visitor & ticket details. |
| **File Storage** | **Multer (`/uploads`)** | Handles organization logos, event banners/logos, speaker photos, and sponsor logos. |
| **Testing** | **Vitest + Supertest + React Testing Library** | Automated unit and integration coverage for auth isolation, atomic registration, CSV escaping, builders, and admin controls. |

---

## Database Schema & ER Diagram

```mermaid
erDiagram
    ORGANIZATION ||--o{ EVENT : owns
    EVENT ||--o{ TICKET_CATEGORY : defines
    EVENT ||--o{ REGISTRATION : collects
    TICKET_CATEGORY ||--o{ REGISTRATION : categorizes

    ORGANIZATION {
        ObjectId _id PK
        string name
        string email UK
        string phone
        string passwordHash
        string logoUrl
        string description
        boolean isActive
        date createdAt
    }

    EVENT {
        ObjectId _id PK
        ObjectId organizationId FK
        string slug UK
        string title
        string description
        string category
        date eventDate
        string startTime
        string endTime
        string mode
        string venue
        string organizerName
        string contactEmail
        string contactPhone
        string bannerUrl
        string logoUrl
        string status
        number maxCapacity
        date regStartDate
        date regEndDate
        object landingConfig
        array formSchema
        date createdAt
    }

    TICKET_CATEGORY {
        ObjectId _id PK
        ObjectId eventId FK
        string name
        string description
        number quantity
        number bookedCount
    }

    REGISTRATION {
        ObjectId _id PK
        string registrationCode UK
        ObjectId eventId FK
        ObjectId ticketCategoryId FK
        string participantName
        string participantEmail
        string participantPhone
        object responses
        date createdAt
    }

    ADMIN_USER {
        ObjectId _id PK
        string email UK
        string passwordHash
        string name
    }
```

---

## Local Setup Instructions

### Prerequisites
- Node.js v18+ (tested on Node v24.6.0)
- MongoDB Atlas URI or local MongoDB instance

### 1. Clone & Install Dependencies
```bash
git clone <repository-url>
cd addon-assignment
npm run install:all
```

### 2. Configure Environment Variables
Copy the provided `.env.example` files and fill in your values:

```bash
# Backend
cp server/.env.example server/.env

# Frontend
cp client/.env.example client/.env
```

- `server/.env`:
  - `MONGO_URI`: MongoDB Atlas or local MongoDB connection string
  - `JWT_SECRET`: Secret key for signing JWT cookies (32+ chars)
  - `CLIENT_URL`: Frontend origin(s), e.g. `http://localhost:5173` (supports comma-separated URLs for local + deployed frontend)
  - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`: Optional SMTP credentials (Gmail App Password or Mailtrap). If left empty, confirmation emails run in local console preview mode without breaking registrations.
  - `ADMIN_EMAIL`, `ADMIN_PASSWORD`: Optional seed credentials for the platform admin panel.
- `client/.env`:
  - `VITE_API_URL=http://localhost:5000/api`
  - `VITE_ASSET_BASE_URL=http://localhost:5000`

### 3. (Optional) Seed Demo Organization, Event & Admin User
```bash
npm --prefix server run seed
```

### 4. Run Both Servers Together
```bash
npm run dev
```
- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:5000/api/health`

### 5. Run Tests & Production Build
```bash
npm test
npm run build
```

---

## Test Credentials

*(Seeded automatically via `npm --prefix server run seed`; Admin account also auto-seeds on first admin login)*

- **Organization Account:**
  - **Login URL:** `/login`
  - **Email:** `demo@codespark.in`
  - **Password:** `Demo@1234`
  - **Sample Published Public Event URL:** `/event/techfest-2027`
- **Platform Admin Account (Bonus Module 10):**
  - **Login URL:** `/admin/login`
  - **Email:** `admin@eventcraft.local` *(or `ADMIN_EMAIL` in `server/.env`)*
  - **Password:** `Admin@123456` *(or `ADMIN_PASSWORD` in `server/.env`)*

---

## Features Status

### Completed (Core Modules 1–9 + UI/UX 11)
- **Organization Auth & Isolation:** Sign up with logo, login, logout, HTTP-only JWT cookies, bcrypt password hashing, and server-side ownership checks (`verifyOrgAuth`, `verifyEventOwnership`).
- **Organization Dashboard:** Live totals (created events, active events, registrations), upcoming/past split, recent registrations feed, and Create Event shortcut.
- **Step-by-Step Event Creation & Editing:** 3-step wizard with inline field-level validation, banner/logo upload, unique readable slug generation, and ticket configuration.
- **No-Code Landing Page Builder:** 2 layout templates (`Modern Gradient` & `Editorial Clean`), custom colors/fonts, hero heading/highlights/banner upload, all 7 modular sections (`About`, `Schedule`, `Speakers/Guests`, `Sponsors`, `Venue`, `FAQs`, `Contact`), show/hide, add/remove, Up/Down reordering, live Desktop/Mobile preview, Pre-publish Preview modal, and debounced auto-save.
- **Dynamic Registration Form Builder:** 9 field types (`short_text`, `long_text`, `email`, `phone`, `number`, `dropdown`, `radio`, `checkbox`, `date`), quick presets, mandatory/optional toggle, custom options, and live form validation preview.
- **Tickets & Capacity:** Multiple free categories, per-category quantities, event-wide `maxCapacity`, registration open/close window, live remaining seats, and automatic closure on sold-out or expired deadlines.
- **Publishing & Participant Registration:** Publish/unpublish/close controls, login-free `/event/:slug` page, server-side validation, atomic seat deduction, unique `REG-XXXXXXXX` code, confirmation page, and Nodemailer confirmation email.
- **Event Management Dashboard:** Per-event stats, category progress bars, search (name/email/phone/code), filter (ticket category & date range), full participant response modal, RFC-4180 CSV export, and cancel/delete lifecycle actions.
- **UI/UX:** Mobile, tablet, and desktop responsive layouts, nested workspace routing, loading skeletons, empty states, and floating toast notifications.

### Completed Bonus Items
- **Admin Panel (`/admin`):** Separate admin login, platform-wide metrics, activate/deactivate organizations, and event takedown/restore.
- **Downloadable QR Code Tickets:** PNG QR code encoding Ticket ID, Event Name, Ticket Type, Name, Email, and Mobile.
- **2nd Landing Page Template:** `Editorial Clean` alongside `Modern Gradient`.
- **Registrations-Over-Time Chart:** Daily sign-up bar chart on the Event Management Dashboard.
- **Automated Test Suites:** 45 backend tests (`server/tests/`) and 14 frontend tests (`client/src/test/`).

### Skipped Optional Bonus Items & Known Issues
- **Skipped Optional Bonus Items:** Multiple gallery images & promotional video link (Module 3), drag-and-drop section/field ordering (Up/Down buttons implemented instead), and file-upload form field / custom min-max length rules (Module 5).
- **Known Issues / Limitations:**
  - Uploaded images are stored locally under `server/uploads/` using Multer. On ephemeral cloud hosts (like Render's free tier), uploaded files reset when a container restarts; swapping `uploadMiddleware.js` to Cloudinary/S3 is recommended for long-term cloud persistence.
  - `EventEditPage.jsx` updates `contactPhone` if already set, though the inline edit form currently exposes `organizerName` and `contactEmail` (contact phone can also be edited in the Landing Builder Contact section).

---

## Assumptions Made
1. All ticket registrations are free (`₹0`), so no payment gateway or pricing fields are included.
2. When `SMTP_HOST`, `SMTP_USER`, and `SMTP_PASS` are omitted in local development, registration succeeds and logs an email preview rather than failing the visitor's registration.
3. Participant `name`, `email`, and `phone` are automatically extracted from the dynamic form responses based on field types/labels (`email`, `phone`, `name`) so search, CSV export, and confirmation emails remain reliable even if an organizer customizes field labels.
