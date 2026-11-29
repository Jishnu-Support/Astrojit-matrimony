<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="frontend/public/astrojit-horizontal-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="frontend/public/astrojit-horizontal.png" />
  <img alt="Astrojit — Vedic Astrology, Consultation & Guidance" src="frontend/public/astrojit-horizontal.png" width="460" />
</picture>

<h3>Multi-Role Vedic Astrology, Thirukanitha Parashara Horoscope, Vivaha Matchmaking & Matrimony Platform</h3>

<p>
  <img src="https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
  <img src="https://img.shields.io/badge/Express-4-111827?style=for-the-badge&logo=express&logoColor=white" alt="Express 4" />
  <img src="https://img.shields.io/badge/PostgreSQL-Ready-336791?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL Ready" />
  <img src="https://img.shields.io/badge/Languages-6_Indian_%26_EN-B45309?style=for-the-badge" alt="6 Languages" />
</p>

<p>
  <a href="#-platform-capabilities">Capabilities</a> •
  <a href="#-portals--rbac-hierarchy">Portals &amp; RBAC</a> •
  <a href="#-system-architecture">Architecture</a> •
  <a href="#-quick-start">Quick Start</a> •
  <a href="#-repository-structure">Project Structure</a>
</p>

</div>

---

> [!NOTE]
> **Astrojit** combines astronomical precision (`astronomy-engine` with Lahiri/Chitrapaksha Ayanamsha) with classical **Suddha Thirukanitha Parashara** & **Nirayana Muhurtha Panchangam** rules across Client, Astrologer, Vendor, Matrimony, and Company Super Admin / Admin workspaces.

---

## ✨ Platform Capabilities

| Module | Highlights |
| :--- | :--- |
| 🌞 **Daily Panchangam** | Real-time 5 Angas (**Tithi**, **Vaara**, **Nakshatra + Pada**, **Yoga**, **Karana**), **Rahu Kalam / Yamagandam / Gulika**, Auspicious Muhurats, Sunrise/Sunset/Moonrise/Moonset, and a live solar/lunar horizon banner. |
| 🪐 **20-Section Thirukanitha Horoscope** | Full **South Indian (`4×4`)** & **North Indian (Diamond)** charts (`D1`–`D60` divisional charts with Sri Yantra watermark), Nirayana Planetary Table, **Shadbala**, **Ashtakavarga (`337` bindus + Shodhana)**, **120-Year Vimshottari Dasha/Bhukti**, **Gocharam**, **Pancha Pakshi**, **Upagrahas**, and **16 Jathaga Yogas**. |
| 🖨️ **Certified Print Editions** | **1-Page Patrika (A4)** and **Multi-Page Booklet (Half A4 / A5)** print layouts with synced custom Astrologer Letterhead branding (`1-Pager Letterhead Branding Details`) and isolated iframe printing. |
| 💑 **12-Section Vedic Matchmaking** | **10 & 12 Tamil Vivaha Poruthams** (including Rajju Aroha/Avaroha & Subha Shashtashtakam exemptions), **36 Gunas Ashtakoota**, **Chevvai/Guja Dasha**, **Rahu-Ketu**, **Puthrasthanam**, **Paksha**, **Mars-Venus**, **Shashtashtagam**, **Chandran**, **Guru**, **45-Year Dasa Sandhi Scan**, and **27-Star Compatibility Finder**. |
| 💍 **Vedic Matrimony Portal** | Dedicated Matrimony workspace with verified profiles (`Blue Tick`), horoscope auto-fill for clients & family members, live compatibility checker, interests, shortlists, and printable **Marriage Biodata**. |
| 🛍️ **Puja & Spiritual Marketplace** | Certified vendor catalog for spiritual products (Gemstones, Rudraksha, Yantras, Books) and ritual booking services (Homam, Jaap, Archana). |
| 🌙 **UI Themes & 6-Language i18n** | Sacred Ivory **Light Theme** + Automatic **Lunar Night-Sky Dark Theme** (live astronomical Moon phase sky light & starfield), localized in **English, தமிழ், ಕನ್ನಡ, हिंदी, తెలుగు, and বাংলা**. |

---

## 👥 Portals & RBAC Hierarchy

```mermaid
flowchart LR
  U[User Sign-In / OTP] --> R{Role Routing}
  R -->|Client| C[Client Dashboard<br/>Panchangam • Horoscope • Matchmaking • Matrimony • Shop]
  R -->|Astrologer| A[Astrologer Portal<br/>Consultations • Client Intake • Match Reviews • Letterhead]
  R -->|Vendor| V[Vendor Portal<br/>Inventory & Ritual Services]
  R -->|Company| RBAC{Admin Level}
  RBAC -->|super_admin| SA[Company Super Admin<br/>Team RBAC • Full Supervision • Deletes & Purge]
  RBAC -->|admin| AD[Company Admin<br/>Overview • Clients • Astrologers • Matrimony Verify]
```

### Multi-Admin & Super Admin Governance (Company Portal)
- Supports **multiple `super_admin` and `admin` accounts** stored in `companyAdmins` (synced across JSON fallback and PostgreSQL).
- **Super Admins** can create, promote/demote, enable/disable, edit, reset passwords for, and remove Company Admins/Super Admins, plus run destructive cleanup actions.
- **Company Admins** can supervise platform metrics, inspect clients/astrologers/vendors/products, use Horoscope tools, and verify/revoke Matrimony Blue Ticks — without access to RBAC team mutations or destructive deletions.
- Primary root account (`jit_admin`) is protected against accidental deletion, demotion, or disabling.

---

## 🚀 Quick Start

### Prerequisites
- **Node.js 20+** and **npm**
- Optional: **PostgreSQL** (`DATABASE_URL` in `backend/.env`) — if omitted, the backend persists automatically to `backend/data/astrojit_db.json`.

### 1. Start the Backend API (Port `5000`)
```bash
cd backend
cp .env.example .env   # Configure PORT, JWT_SECRET, and optional DATABASE_URL
npm install
npm start
```

### 2. Start the Frontend App (Port `3005`)
```bash
cd frontend
npm install
npm run dev
```
Open **`http://localhost:3005`** in your browser (`vite.config.js` proxies `/api` requests automatically to `http://localhost:5000`).

<details>
<summary><strong>🐳 Run Full Stack with Docker</strong></summary>

The root [`Dockerfile`](Dockerfile) builds the Vite frontend bundle and serves both API + static assets from Node 20 on port `5000`:

```bash
docker build -t astrojit-platform .
docker run -d -p 5000:5000 \
  -e PORT=5000 \
  -e JWT_SECRET=your_secret_here \
  -e DATABASE_URL=postgresql://user:pass@host:5432/astrojit \
  --name astrojit astrojit-platform
```

</details>

<details>
<summary><strong>⚙️ Environment Variables (<code>backend/.env</code>)</strong></summary>

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `PORT` | No | `5000` | Express HTTP server port |
| `JWT_SECRET` | Yes (Prod) | Dev fallback | Secret key used to sign 7-day JWT sessions |
| `DATABASE_URL` | No | Local JSON | PostgreSQL connection URI (uses `astrojit_store` table when set) |
| `NODE_ENV` | No | `development` | `production` serves `frontend/dist` directly from Express |

</details>

---

## 📁 Repository Structure

```text
astrojit/
├── backend/
│   ├── astroEngine.js          # Sidereal Panchangam, 12 Poruthams, Ashtakoota & Matchmaking engines
│   ├── db.js                   # Dual PostgreSQL + local JSON adapter & companyAdmins seeding
│   ├── geoCoordinates.js       # City/location lookup & timezone helpers
│   ├── server.js               # Express API routes, JWT auth & multi-admin RBAC enforcement
│   └── .env.example            # Environment variable template
├── frontend/
│   ├── public/                 # Transparent logos, Sri Yantra watermark & printable reference docs
│   └── src/
│       ├── components/         # Horoscope views, print layouts, matchmaking cards, night-sky & charts
│       ├── context/            # AuthContext, ThemeContext (lunar phase sky), ClientBirthContext
│       ├── pages/              # Login, Register, Client, Astrologer, Vendor, Company & Matrimony portals
│       ├── utils/              # Client-side Thirukanitha horoscope engine, predictions & print helper
│       ├── api.js              # Typed API client wrapper
│       └── i18n.jsx            # 6-language translation dictionary & context
├── dossier_algorithms/         # Thirukanitha algorithm specifications (HTML & PDF)
├── Dockerfile                  # Multi-stage production container build
└── package.json                # Root convenience scripts
```

---

<div align="center">
  <sub>Built by <strong>Astrojit Technologies (JIT)</strong> • Powered by React, Vite, Tailwind CSS &amp; Astronomy Engine</sub>
</div>
