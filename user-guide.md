# Phase-by-Phase User Guide: Event Management & Registration Platform

> Yeh guide har phase ke build hone ke baad **user (Organizer, Participant, Developer/Tester, aur Admin)** is app ko step-by-step kaise chalayega aur verify karega, uska complete walkthrough hai.

---

## Prerequisites (Pehli Baar Local Run Karne Ke Liye)

1. **Environment Files Setup:**
   - `server/.env.example` ko copy karke `server/.env` banao aur `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, aur SMTP (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`) values bharo.
   - `client/.env.example` ko copy karke `client/.env` banao (`VITE_API_URL=http://localhost:5000/api`).
2. **Start Backend & Frontend:**
   - Terminal 1 (`server/`): `npm install` -> `npm run dev`
   - Terminal 2 (`client/`): `npm install` -> `npm run dev`
3. Browser mein app kholo (usually `http://localhost:5173`).

---

## Phase 1 User Guide: Organization Sign-up, Login & Security

### Organizer Kya Karega:
1. **Sign Up (`/signup`):**
   - Apni organization ki details bharo: *Organization Name* (e.g. `CodeSpark Club`), *Email*, *Phone*, *Password*, *Description*, aur *Logo* image upload karo.
   - **Create Account** par click karo. Account bante hi aap automatically `/dashboard` par pahunch jaoge.
2. **Logout & Login (`/login`):**
   - Top navbar mein **Logout** click karo -> aap `/login` par aa jaoge.
   - Wapas apna email aur password daal kar **Login** karo.
3. **Isolation Check (Tester Tip):**
   - Ek doosri organization (`MusicClub`) se sign up karo. Verify karo ki `MusicClub` ko `CodeSpark Club` ka koi bhi data ya URL access karne par permission error milta hai.

---

## Phase 2 User Guide: Organization Dashboard, Event Creation & Ticket Setup

### Organizer Kya Karega:
1. **Dashboard Dekho (`/dashboard`):**
   - Login ke baad aapko 3 summary cards dikhenge: **Total Events**, **Active Events**, aur **Total Registrations**.
   - Neeche **Upcoming Events**, **Past Events**, aur **Recent Registrations** sections dikhenge.
2. **Naya Event Banao (`+ Create Event`):**
   - **"+ Create Event"** button dabao.
   - **Basic Details Bharo:** Event Name (e.g. `TechFest 2027`), Description, Category, Date, Start Time, End Time, Mode (`Online` ya `Offline`), Venue/Meeting Link, Organizer Name, aur Contact Email/Phone.
   - **Media Upload:** Event Banner aur Event Logo upload karo.
   - Save karne par ek unique public URL slug generate hoga (e.g. `techfest-2027`) aur event **Draft** state mein save ho jayega.
3. **Ticket Categories & Capacity Set Karo:**
   - Event ke **Tickets** tab mein jao.
   - Event ki **Maximum Total Capacity** daalo (e.g. `200`).
   - **Registration Start Date** aur **End Date** set karo.
   - **Add Ticket Category** par click karke free categories banao:
     - e.g. `Student Pass` — Quantity: `150`
     - e.g. `VIP Pass` — Quantity: `50`
   - **Save Tickets** click karo.

---

## Phase 3 User Guide: Landing Page Builder & Preview

### Organizer Kya Karega:
1. Event workspace mein **Landing Page Builder** tab kholo.
2. **Appearance Customize Karo:**
   - Template select karo *(agar bonus templates enabled hon)*.
   - **Primary Color** aur **Font Family** choose karo.
   - **Hero Heading**, **Event Description**, **Highlights** (bullet points), aur **Custom Banner/Images** edit karo.
3. **Sections Manage & Reorder Karo:**
   - Available sections: *About the Event*, *Event Schedule*, *Speakers / Guests*, *Sponsors*, *Venue Details*, *FAQs*, *Contact Information*.
   - Kisi bhi section ko toggle se **On/Off** karo aur uske andar ka content (e.g., speaker name/photo, schedule time slots, FAQ Q&A) add/edit karo.
   - **Up / Down** buttons (ya drag-and-drop) se sections ka order upar-neeche karo.
4. **Preview & Save:**
   - **Preview** button click karke dekho ki public visitors ko page desktop aur mobile par kaisa dikhega.
   - Satisfied hone par **Save Landing Page** par click karo.

---

## Phase 4 User Guide: Dynamic Registration Form Builder

### Organizer Kya Karega:
1. Event workspace mein **Form Builder** tab kholo.
2. **Fields Add Karo:**
   - **"+ Add Field"** dabao aur participant se poochhne wale sawal banao:
     - *Short Text* (e.g. `Full Name`, `College/University`)
     - *Email* (e.g. `Email Address`)
     - *Phone* (e.g. `WhatsApp Number`)
     - *Number* (e.g. `Age` / `Team Size`)
     - *Long Text* (e.g. `Why do you want to attend?`)
     - *Dropdown / Radio / Checkbox* (e.g. `Year of Study` -> options: `1st`, `2nd`, `3rd`, `4th`)
     - *Date* (e.g. `Date of Birth`)
3. **Validation & Order Set Karo:**
   - Har field ke saamne **Mandatory / Optional** toggle set karo.
   - Kisi field ko hatana ho toh **Delete** icon dabao, ya Up/Down se order change karo.
4. **Save Form** click karo. Yeh form automatically aapke event ke public page par dikhne lagega.

---

## Phase 5 User Guide: Publishing, Public Link & Participant Registration

### Part A — Organizer Event Publish Karega:
1. Event header ya Manage tab mein **"Publish Event"** button click karo. *(Dhyan rahe: kam se kam 1 ticket category set honi chahiye.)*
2. Screen par event ka **Public Link** dikhega (e.g. `http://localhost:5173/event/techfest-2027`). **Copy Link** dabao aur share karo.

### Part B — Participant (Visitor) Register Karega:
1. Bina login kiye browser (ya Incognito tab) mein public link kholo: `/event/techfest-2027`.
2. Poora customized **Landing Page** scroll karke dekho (Banner, About, Speakers, Schedule, Venue, FAQs).
3. **Registration Section** mein jao:
   - Live **Remaining Seats** dekho har ticket category ke paas.
   - Apni **Ticket Category** (e.g. `Student Pass`) select karo.
   - Saare mandatory aur optional **Dynamic Form Fields** bharo aur **Register Now** click karo.
4. **Confirmation:**
   - Agar koi mandatory field chhoot gayi ya email/phone galat hai, toh clear error message dikhega.
   - Sahi submission par **Confirmation Page** khulega jismein aapka unique **Registration ID** aur chosen ticket category dikhegi.
   - Apna email inbox (ya Mailtrap sandbox) check karo — **Confirmation Email** aa chuka hoga.
5. **Auto-Close Behavior:**
   - Jab kisi category ya event ki seats `0` ho jayein, ya Registration End Date nikal jaye, toh public page par automatically **"Registrations Closed / Sold Out"** dikhega aur form submit nahi hoga.

---

## Phase 6 User Guide: Event Management Dashboard & CSV Export

### Organizer Kya Karega:
1. Dashboard se kisi bhi event ke **Manage** button par click karo.
2. **Live Stats Dekho:**
   - Total Registrations, har Ticket Category ka breakdown (`Booked / Total`), aur Remaining Seats.
3. **Participants Search, Filter & View:**
   - Search box mein participant ka **Name, Email, ya Phone** daal kar turant dhoondo.
   - **Ticket Category** dropdown ya **Registration Date** filter se list narrow karo.
   - Kisi bhi participant row par click karke uska **poora bhara hua form** (saare custom fields) dekho.
4. **Export CSV:**
   - **"Export CSV"** button click karo — saare filtered/all participants ka data `.csv` file ke roop mein download ho jayega (Excel / Google Sheets mein kholne ke liye ready).
5. **Event Actions:**
   - Zaroorat padne par top controls se **Edit Details**, **Unpublish**, **Close Registrations**, **Cancel Event**, ya **Delete Event** use karo.

---

## Phase 7 User Guide: Bonus Features *(Agar Implemented Hon)*

1. **QR Code Ticket (Participant):**
   - Registration complete hone par Confirmation Page par apna **QR Code Ticket** dekho aur **Download Ticket** click karke save karo.
2. **Registrations Chart (Organizer):**
   - Event Management Dashboard par daily registrations ka trend chart dekho.
3. **Platform Admin Panel (`/admin`):**
   - Admin credentials se `/admin/login` par login karo.
   - Saari organizations, saare events, aur platform ke total registrations dekho.
   - Kisi spam organization ke aage **Deactivate** dabao (ab wo org login/publish nahi kar payegi), ya kisi inappropriate event par **Take Down** click karo.

---

## Phase 8 User Guide: Submission & Verification Checklist

1. **README Verification:** Confirm karo ki `README.md` mein tech stack rationale, local setup steps, `.env.example`, ER diagram, aur test org/admin credentials likhe hain.
2. **Live Deployment Check:** Deployed frontend URL par ek end-to-end registration test karo (Incognito mode mein) aur confirm karo ki images, public link, email, aur CSV export sab kaam kar rahe hain.
3. **Demo Video Recording (3–5 Minutes):**
   Is order mein screen record karo:
   `Org Sign-up -> Create Event -> Build Landing Page (+ Preview) -> Build Dynamic Form -> Set Ticket Categories -> Publish -> Open Public Link (Incognito) -> Register as Visitor -> Show Confirmation & Email -> Open Event Management Dashboard -> Search/Filter & Export CSV`.
