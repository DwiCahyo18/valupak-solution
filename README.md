# Valupak Solution — PT Valupak Reka Tama Internal B2B Platform

**Valupak Solution** is a secure, multi-user internal B2B web application built for **PT Valupak Reka Tama** (packaging consultancy, B2B packaging trading, and value-engineering).

## Tech Stack
- **Frontend:** Next.js 15 (App Router) + TypeScript + Tailwind CSS + Lucide Icons + Recharts
- **Backend / Database:** Firebase Authentication (Google Sign-In + Email/Password), Cloud Firestore, Firebase Storage, Firebase Hosting
- **AI Intelligence:** Google Gemini API (`@google/genai`) behind a secure server-side Next.js API Route (`/api/gemini`)

---

## Core Modules
1. **Executive Dashboard (`/`)** — Dynamically computes the `Pipeline Summary` metrics (48 Target Accounts, 8 Trading, 6 Consulting, 2 Dual Track, 18 Active Next Steps), interactive Recharts Industry & Pipeline Stage visualizations, Upcoming Next Steps filtered by PIC, and Recent Team Activity.
2. **Target Accounts Directory (`/accounts`)** — All 48 companies seeded from `Valupak Target Accounts Directory and Project.xlsx` with 4-group contact matrices, search + 4 filters (Industry, Opportunity Track, Status, PIC), Table & Drag-and-Drop Kanban views, Detail Slide-Over Drawer, Add Account modal, and Excel/CSV Export.
3. **Solution Projects (`/projects`)** — Value-engineering & business consulting initiatives linked to Target Accounts with categories (`PET/Rigid`, `Corrugated/Carton`, `Flexible Laminates`, `Consulting/Audit`, `Trading`), milestone checklists, and attachments.
4. **Materials Library (`/materials`)** — Drag-and-drop presentations & flyers library backed by Firebase Storage, pre-populated with `Valupak - Company Profile - General.pptx` and an inline-previewable PDF overview.
5. **PakVantage.ID** — Direct sidebar launch link to `https://pakvantage.id`.
6. **Persistent Gemini AI Assistant** — Slide-over right drawer with Target Account / Project context injection and 4 one-click strategy chips.

---

## Quick Start (Local Development)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

> **Local Preview Mode:** If `.env.local` is not configured yet, the app boots with a built-in **Local Preview Mode** (pre-loaded with all 48 Excel accounts, starter projects, materials, and RBAC team profiles) so you can test every feature immediately before connecting Firebase.

---

## Connecting Firebase & Gemini API

1. Copy `.env.local.example` to `.env.local`:
   ```bash
   cp .env.local.example .env.local
   ```
2. Fill in your Firebase Web App config (`NEXT_PUBLIC_FIREBASE_*`) and server-side `GEMINI_API_KEY`.
3. Enable **Google Sign-In** and **Email/Password** in Firebase Console → Authentication.
4. Deploy Firestore and Storage security rules:
   ```bash
   firebase deploy --only firestore:rules,storage
   ```
5. Download your Firebase Admin `serviceAccountKey.json` into the project root (never commit it) and bootstrap your initial admin (`dwi.cahyo@valupak.id`) + core team whitelist:
   ```bash
   npm run bootstrap:admin
   ```
6. Seed all 48 target accounts from `data/Valupak Target Accounts Directory and Project.xlsx`:
   ```bash
   npm run seed:accounts
   ```

---

## Security & Multi-User Whitelist (6–10 Users)
- Access is enforced in real time via `ProtectedRoute`, `AuthContext` (`onSnapshot` on `authorized_users/{email}`), and production `firestore.rules` / `storage.rules`.
- Roles supported: `admin` (full CRUD, delete records, and `/settings/team` whitelist management), `advisor`, and `member` (edit accounts, log progress, manage projects, upload materials).
- Unauthenticated visitors redirect to `/login`; authenticated users not in `authorized_users` (or marked `active: false`) are blocked with an **Access Restricted** screen.
- `GEMINI_API_KEY` is strictly server-side inside `src/app/api/gemini/route.ts`.
