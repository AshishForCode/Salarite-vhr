# Salarite Virtual HR + ATS Dashboard

A mini Virtual HR + Applicant Tracking System (ATS) dashboard built for **Salarite**. Employers assign hiring tasks to a Virtual HR, Virtual HR updates task progress and schedules candidate interviews (`Voice`, `Video`, or `Chat`), and Employers monitor everything in real time.

## Live Demo

- **Live App (Frontend)**: https://salarite-vhr-frontend.onrender.com
- **API & Swagger Docs (Backend)**: https://salarite-vhr-api.onrender.com/docs
- **Health Check**: https://salarite-vhr-api.onrender.com/health

> **Reviewer Quickstart**: Open https://salarite-vhr-frontend.onrender.com/login and use the one-click demo buttons (`employer@demo.com` / `hr@demo.com`, password `demo123`). If the free-tier Render backend is asleep, the first request may take ~30–45 seconds to wake up.

---

## Features

- **Role-Based Demo Login & Route Guards**: Separate workspaces for **Employer** (`/employer`) and **Virtual HR** (`/hr`, `/schedule`), plus a shared interview room (`/room/:id`) and a `404` page.
- **Employer Dashboard (`/employer`)**:
  - Live summary cards (`Total`, `Pending`, `In Progress`, `Completed`)
  - Task assignment form with validation and toast feedback
  - Live task table with status filter tabs, status badges, progress bars, priorities, and due dates
  - Live Activity Feed (`GET /activities`) and Upcoming Interviews panel
- **Virtual HR Dashboard (`/hr`)**:
  - Filtered view showing only tasks assigned to the logged-in HR
  - Status dropdown (`pending`, `in_progress`, `completed`), `0–100` progress slider + **Save**, and quick action buttons (`+25%`, `Mark Completed`)
  - **Optimistic UI updates** with automatic rollback and error toast on failure
  - Direct **Schedule Interview** button pre-linking `?task_id=`
- **Real-Time Sync**:
  - Instant updates over WebSockets (`/ws`) via a backend `ConnectionManager`
  - Automatic 5-second polling fallback and a `"Live"` / `"Polling (5s)"` status indicator
- **Interview Scheduling & Calling Placeholder (`/schedule` & `/room/:id`)**:
  - Schedule `Voice`, `Video`, or `Chat` interviews with auto-generated `/room/{id}` links
  - Simulated calling room per mode (Voice avatar + timer + mute, Video two-tile view + optional `meet.jit.si` iframe embed, Chat local message box)
  - **End Interview** button updates status to `completed` via `PATCH /interviews/{id}`

---

## Tech Stack

- **Backend**: Python, FastAPI, SQLAlchemy, Pydantic, Uvicorn (`uvicorn[standard]` for WebSockets)
- **Database**: SQLite (`salarite.db`, auto-created and seeded on startup)
- **Frontend**: React (Vite), `react-router-dom`, plain CSS (`src/App.css`, no UI library)
- **Real-Time**: Native WebSockets (`/ws`) + 5s polling fallback
- **Deployment Target**: Render (Free Tier Web Service + Static Site)

---

## Architecture Diagram

```text
+--------------------------+          +--------------------------+
|   Browser 1: Employer    |          |  Browser 2: Virtual HR   |
|  /employer, /room/:id    |          |  /hr, /schedule, /room   |
+------------+-------------+          +------------+-------------+
             |                                     |
             |  REST (fetch JSON) + WS (/ws)       |
             +------------------+------------------+
                                |
                                v
+----------------------------------------------------------------+
|                     FastAPI Backend (main.py)                  |
|                                                                |
|  - /login, /users, /health, /activities                        |
|  - routers/tasks.py      (GET, POST, PATCH /tasks)             |
|  - routers/interviews.py (GET, POST, PATCH /interviews)        |
|  - ws.py ConnectionManager -> broadcasts events to /ws clients |
+-------------------------------+--------------------------------+
                                |
                                v
+----------------------------------------------------------------+
|                    SQLite (salarite.db)                        |
|        Tables: users, tasks, interviews, activities            |
+----------------------------------------------------------------+
```

---

## Folder Structure

```text
salarite-vhr/
├── .gitignore
├── README.md
├── backend/
│   ├── database.py
│   ├── main.py
│   ├── models.py
│   ├── requirements.txt
│   ├── schemas.py
│   ├── ws.py
│   └── routers/
│       ├── __init__.py
│       ├── interviews.py
│       └── tasks.py
└── frontend/
    ├── .env
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.css
        ├── App.jsx
        ├── api.js
        ├── main.jsx
        ├── utils.js
        ├── hooks/
        │   └── useLiveSync.js
        ├── components/
        │   ├── ActivityFeed.jsx
        │   ├── EmptyState.jsx
        │   ├── Navbar.jsx
        │   ├── ProgressBar.jsx
        │   ├── ProtectedRoute.jsx
        │   ├── StatusBadge.jsx
        │   ├── TaskForm.jsx
        │   ├── TaskList.jsx
        │   └── Toast.jsx
        └── pages/
            ├── EmployerDashboard.jsx
            ├── HrDashboard.jsx
            ├── InterviewRoomPage.jsx
            ├── LoginPage.jsx
            ├── NotFoundPage.jsx
            └── SchedulePage.jsx
```

---

## Local Setup

### 1. Backend (FastAPI + SQLite)

**Windows (PowerShell):**
```powershell
cd salarite-vhr\backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload
```

**macOS / Linux:**
```bash
cd salarite-vhr/backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```

The backend runs at `http://localhost:8000` (Swagger docs at `http://localhost:8000/docs`). On startup, it automatically creates `salarite.db` and seeds the demo accounts, 3 sample tasks, and 2 sample interviews.

### 2. Frontend (React + Vite)

In a second terminal:

```powershell
cd salarite-vhr\frontend
npm install
npm run dev
```

Confirm `salarite-vhr/frontend/.env` contains:
```env
VITE_API_URL=http://localhost:8000
```

Open `http://localhost:5173`.

---

## Environment Variables

| Service | Variable | Default | Purpose |
| --- | --- | --- | --- |
| Backend | `FRONTEND_URL` | `http://localhost:5173,http://127.0.0.1:5173` | Allowed CORS origin(s), comma-separated |
| Backend | `DATABASE_URL` | `sqlite:///./salarite.db` | SQLAlchemy database connection URL |
| Frontend | `VITE_API_URL` | `http://localhost:8000` | Base URL for REST calls and derived `ws://`/`wss://` URL |
| Frontend | `VITE_JITSI_URL` | `https://meet.jit.si` | Optional base URL for the video room Jitsi iframe |

---

## Demo Credentials

| Role | Email | Password |
| --- | --- | --- |
| Employer | `employer@demo.com` | `demo123` |
| Virtual HR | `hr@demo.com` | `demo123` |

*(The `/login` page also provides one-click **Use Employer Demo** and **Use Virtual HR Demo** buttons.)*

---

## How to Test the Workflow in 2 Minutes

1. **Open two browser windows** (for example, a normal window and an Incognito/Private window) at `http://localhost:5173/login`.
2. **Window 1 (Employer)**: Click **Use Employer Demo** -> **Sign In**. You land on `/employer` with the green **Live** indicator active.
3. **Window 2 (Virtual HR)**: Click **Use Virtual HR Demo** -> **Sign In**. You land on `/hr`.
4. **Assign a task**: In **Window 1 (Employer)**, create a task (e.g., `"Shortlist 10 QA engineers"`, priority `high`) and click **Assign Task**. Watch it appear automatically in **Window 2 (Virtual HR)**.
5. **Update progress live**: In **Window 2 (Virtual HR)**, move the slider or click **+25%** / **Mark Completed**. Watch **Window 1 (Employer)** immediately update the progress bar, summary cards, and **Live Activity Feed** without refreshing.
6. **Schedule & complete an interview**: In **Window 2 (Virtual HR)**, click **Schedule Interview** on a task, pick `Video` (or `Voice` / `Chat`), date/time, and submit. Click **Open Room** (or **Join**), test the room controls, and click **End Interview** — verify the status becomes `completed` and updates on the Employer dashboard.

---

## API Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/health` | Health check (`{"status": "ok"}`) |
| `POST` | `/login` | Demo login with email & password |
| `GET` | `/users` | List users (optional `?role=hr` or `?role=employer`) |
| `GET` | `/tasks` | List tasks (optional `?status=` and `?priority=`) |
| `POST` | `/tasks` | Create & assign a task, log activity, broadcast `task_created` |
| `PATCH` | `/tasks/{task_id}` | Update task `status`/`progress`, log activity, broadcast `task_updated` |
| `GET` | `/interviews` | List interviews soonest first (optional `?status=`) |
| `GET` | `/interviews/{interview_id}` | Fetch a single interview (used by `/room/:id`) |
| `POST` | `/interviews` | Schedule interview, generate `/room/{id}`, log activity, broadcast `interview_scheduled` |
| `PATCH` | `/interviews/{interview_id}` | Mark interview `completed` or `cancelled`, broadcast `interview_updated` |
| `GET` | `/activities` | Latest 20 activity log entries (newest first) |
| `WS` | `/ws` | WebSocket endpoint for live dashboard notifications |

---

## Deployment Notes (Render Free Tier)

Deploy as two Render services from the same Git repository:

### 1. Backend Web Service
- **Root Directory**: `backend`
- **Environment**: `Python 3`
- **Build Command**: `pip install -r requirements.txt`
- **Start Command**: `uvicorn main:app --host 0.0.0.0 --port $PORT`
- **Environment Variables**:
  - `PYTHON_VERSION` = `3.12.8`
  - `FRONTEND_URL` = `https://salarite-vhr-frontend.onrender.com` (or `*` during initial testing)

### 2. Frontend Static Site
- **Root Directory**: `frontend`
- **Build Command**: `npm install && npm run build`
- **Publish Directory**: `dist`
- **Environment Variables**:
  - `VITE_API_URL` = `https://salarite-vhr-api.onrender.com`
- **Redirects / Rewrites** (required for React Router deep links like `/employer` or `/room/1`):
  - Source: `/*` -> Destination: `/index.html` -> Action: `Rewrite`

### Post-Deploy Checklist
1. Open https://salarite-vhr-api.onrender.com/health and confirm `{"status": "ok"}`.
2. Open https://salarite-vhr-frontend.onrender.com, sign in as Employer, and check DevTools -> Network to confirm API calls succeed with no CORS errors and `/ws` connects over `wss://`.
3. Refresh the browser directly on `/employer` to verify the Render SPA rewrite rule works.
4. Test the 2-browser live flow (note: Render free-tier services may take ~30–50 seconds to wake up after inactivity).

---

## Assumptions & Limitations

- **Demo Authentication**: Passwords are stored in plain text and the active user is stored in `localStorage` for prototype simplicity—not suitable for production security.
- **Ephemeral SQLite on Render Free Tier**: Render's free web service filesystem resets on deploys or restarts, so `salarite.db` re-initializes with demo seed data on cold restarts.
- **Calling Placeholder**: Voice, Video, and Chat rooms simulate call controls in the browser (with an optional public `meet.jit.si` embed for Video) rather than running a dedicated media server.
- **Single-Instance WebSockets**: `ConnectionManager` stores active sockets in Python process memory, assuming a single backend worker/instance.

---

## Future Improvements

- **Real Authentication**: Password hashing (`bcrypt`/`argon2`), JWT access/refresh tokens, and server-side role authorization on every endpoint.
- **Managed PostgreSQL**: Switch `DATABASE_URL` to Render PostgreSQL with Alembic migrations for persistent production data.
- **Real WebRTC Calling**: Integrate LiveKit, Daily, or Twilio Programmable Voice/Video + persisted chat transcripts.
- **Notifications & Calendar Invites**: Send email/SMS reminders (Resend/SendGrid) with `.ics` calendar attachments when interviews are scheduled.
