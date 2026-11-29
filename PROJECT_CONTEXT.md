# PROJECT_CONTEXT.md — Student Skill Exchange

> **Mandatory Context File**: Read this file before starting every session and update it after meaningful changes. Record actual implemented state, exact file paths, and verified test results only.

---

## A. Project overview

- **Project purpose**: Peer-to-peer campus skill exchange platform where students teach skills they know and learn skills they want without monetary payment. Hosted locally on the user's personal laptop acting as a mini server over Wi-Fi / LAN so multiple devices (laptops, phones, browsers) connect to one central backend and SQLite database.
- **Main features**:
  - Student registration, login, demo login, and profile management
  - Teaching skills & learning interests management (add, edit, remove)
  - Skill discovery with search, category/availability/level filtering, and match scoring
  - Peer exchange requests (send, receive, accept, reject, mark completed)
  - Real-time peer-to-peer messaging with persistent conversation history
  - Learning session scheduling (create, modify, update status, cancel)
  - Peer ratings and feedback with dynamic average rating calculation
  - Server & LAN network status monitor for live client-server demonstration
- **Technology stack**:
  - Frontend: React 19, React Router DOM 7, Vite 8, Lucide React, Socket.IO Client
  - Backend: Node.js (v24.13.1), Express, Socket.IO, built-in `node:sqlite` (`DatabaseSync`), Helmet, Dotenv
  - Database: SQLite (WAL mode, stored locally on host laptop)
- **Current implementation status**:
  - Baseline frontend complete on Git branch `cursor/improve-demo-login-and-matching` (commit `73ccffa`).
  - Partial untracked backend draft files (`server/db.js`, `server/index.js`, `server/passwords.js`, `server/store.js`, `server/validate.js`, `src/api.js`, `.env.example`) were found in workspace before full client-server implementation.
  - Full modular client-server implementation, SQLite normalized schema, HTTP-only cookie auth, Socket.IO real-time messaging/updates, LAN configuration, and frontend integration are currently in progress.

---

## B. Existing project history

- **What existed before implementation**:
  - Commit `c786416`: Initial commit
  - Commit `57994c0`: first review ppt
  - Commit `fb468a1`: frontend commmit
  - Commit `73ccffa`: Let the landing demo start a session and make match scores more realistic.
- **Existing frontend features**:
  - Landing page (`src/pages/Landing.jsx`) with hero, "How It Works", and demo user CTA
  - Auth pages (`src/pages/Login.jsx`, `src/pages/Register.jsx`)
  - Dashboard (`src/pages/Dashboard.jsx`) with stat cards, top 4 recommended peers, quick actions
  - Skill Discovery (`src/pages/DiscoverSkills.jsx`) with search and category/availability/level filters
  - Student Profile view (`src/pages/StudentProfile.jsx`) with match reasons, request & message actions
  - My Skills (`src/pages/MySkills.jsx`) with add/edit/remove modal for teach and learn skills
  - Exchange Requests (`src/pages/Requests.jsx`) with Received, Sent, Active, Completed tabs
  - Messages (`src/pages/Messages.jsx`) with conversation list and `ChatWindow`
  - Schedule (`src/pages/Schedule.jsx`) with session cards and schedule modal
  - Ratings (`src/pages/Ratings.jsx`) with star rating form and feedback list
  - Profile settings (`src/pages/Profile.jsx`)
  - Responsive layout (`src/components/AppLayout.jsx`, `Navbar.jsx`, `Sidebar.jsx`, `src/index.css`)
- **Previous uncommitted draft files**:
  - `server/db.js`, `server/index.js`, `server/passwords.js`, `server/store.js`, `server/validate.js`, `src/api.js`, `.env.example` (Express was not yet installed in `package.json`, `AppContext.jsx` was still using `localStorage` and mock arrays).

---

## C. Frontend architecture

- **Pages** (`src/pages/`): `Landing.jsx`, `Login.jsx`, `Register.jsx`, `Dashboard.jsx`, `DiscoverSkills.jsx`, `StudentProfile.jsx`, `MySkills.jsx`, `Requests.jsx`, `Messages.jsx`, `Schedule.jsx`, `Ratings.jsx`, `Profile.jsx`
- **Components** (`src/components/`): `AppLayout.jsx`, `Navbar.jsx`, `Sidebar.jsx`, `ChatWindow.jsx`, `Modal.jsx`, `RatingStars.jsx`, `RequestCard.jsx`, `SearchBar.jsx`, `SkillBadge.jsx`, `StatCard.jsx`, `StudentCard.jsx`
- **Routing**: `BrowserRouter` in `src/App.jsx` with public routes (`/`, `/login`, `/register`) and protected routes under `AppLayout`.
- **State management**: `src/context/AppContext.jsx` (migrating from `localStorage` in `src/utils/storage.js` to backend REST API + Socket.IO).

---

## D. Backend architecture

*(To be updated as modular `server/` architecture is implemented and verified.)*

---

## E. Database architecture

*(To be updated as SQLite normalized schema, initialization, and backup scripts are implemented and verified.)*

---

## F. Network architecture

- **Host machine**: Personal laptop running Windows, Node.js v24.13.1
- **Listening address**: `0.0.0.0` (accepts localhost and Wi-Fi / LAN connections)
- **Port**: Configurable via `PORT` environment variable (default `3000` for unified production server; `5173` Vite dev proxy -> `3000` API in dev mode)
- **Client-server communication**: Relative `/api/*` and `/socket.io` paths on same origin so LAN devices never hit their own `localhost`.

---

## G. Implementation history

- **2026-11-28 (Session start)**:
  - Inspected workspace, Git history (`73ccffa` on `cursor/improve-demo-login-and-matching`), `package.json`, all `src/` pages/components/utils/data, and existing untracked `server/` draft files.
  - Created `PROJECT_CONTEXT.md`.
  - Started installing backend dependencies (`express`, `socket.io`, `socket.io-client`, `helmet`, `dotenv`).

---

## H. Current status

- **Completed and tested**:
  - Existing React + Vite frontend UI and routing (from commit `73ccffa`).
- **Partially implemented**:
  - Backend implementation and frontend API integration in progress.
- **Not implemented**:
  - Modular backend (`config/`, `controllers/`, `routes/`, `middleware/`, `services/`, `database/`, `sockets/`, `utils/`)
  - Normalized SQLite schema with all 10+ required tables
  - HTTP-only cookie authentication & authorization
  - Socket.IO real-time messaging and state sync
  - Server/network monitor UI
  - Unified dev/prod startup & backup scripts
- **Known issues**:
  - None recorded yet.

---

## I. Commands and deployment

*(To be updated once scripts are finalized and tested.)*

---

## J. Next steps

1. Finish installing backend packages (`express`, `socket.io`, `socket.io-client`, `helmet`, `dotenv`).
2. Design and implement normalized SQLite database (`server/database/`) with safe seed migration and backup script.
3. Implement modular Express backend (`config/`, `middleware/`, `utils/`, `services/`, `controllers/`, `routes/`, `app.js`, `server.js`) with HTTP-only cookie auth and Socket.IO.
4. Update `vite.config.js` and `package.json` scripts for single-command dev and production startup.
5. Connect all frontend modules in `src/` to backend APIs and Socket.IO, plus add the Server & Network Status page.
6. Run comprehensive local, multi-client, persistence, and production tests, then update `PROJECT_CONTEXT.md`.
