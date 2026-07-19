# 🎓 EduAttend — College Attendance Management System

A full-stack, production-ready attendance management system with:
- **Period-wise attendance** (up to 8 periods/day)
- **Absent student report** with Reg. No + Periods
- **PDF daily report** download
- **Role-based access** (Admin + Staff/Class Incharge)
- **SQLite database** — zero config, no server needed

---

## 📁 Project Structure

```
attendance-system/
├── backend/                  ← Node.js + Express API
│   ├── db.js                 ← SQLite schema + seed data
│   ├── server.js             ← Express app entry
│   ├── middleware/
│   │   └── auth.js           ← JWT auth middleware
│   └── routes/
│       ├── auth.js           ← Login, staff management
│       ├── students.js       ← Student CRUD
│       ├── attendance.js     ← Mark + query attendance
│       ├── classes.js        ← Classes & subjects
│       └── reports.js        ← PDF generation
│
├── frontend/                 ← React + Vite SPA
│   ├── index.html
│   ├── vite.config.js
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── index.css
│       ├── components/
│       │   ├── Layout.jsx    ← Sidebar navigation
│       │   └── Toast.jsx     ← Notifications
│       ├── pages/
│       │   ├── Login.jsx
│       │   ├── Dashboard.jsx
│       │   ├── Attendance.jsx   ← Period-wise marking
│       │   ├── Students.jsx
│       │   ├── AbsentReport.jsx ← Absent + Reg. No + Periods
│       │   ├── Reports.jsx      ← Summary + PDF download
│       │   └── AdminPanel.jsx   ← Admin-only staff management
│       └── utils/
│           ├── api.js           ← Axios instance
│           └── AuthContext.jsx  ← Auth state
│
└── database/
    └── attendance.db         ← Auto-created on first run
```

---

## 🚀 Setup & Run

### Prerequisites
- Node.js 18+ ([nodejs.org](https://nodejs.org))
- VS Code (recommended)

### Step 1 — Install Backend
```bash
cd backend
npm install
```

### Step 2 — Install Frontend
```bash
cd ../frontend
npm install
```

### Step 3 — Run (open 2 terminals in VS Code)

**Terminal 1 — Backend:**
```bash
cd backend
npm run dev
# ✅ API running at http://localhost:5000
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
# ✅ App running at http://localhost:5173
```

Open **http://localhost:5173** in your browser.

---

## 🔐 Login Credentials

| Role  | Username   | Password  |
|-------|------------|-----------|
| Admin | `admin`    | `admin123`|
| Staff | `dr.kumar` | `staff123`|
| Staff | `prof.priya` | `staff123` |

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| **Period-wise Attendance** | Mark P/A/Late/OD per subject per period (1–8) |
| **Absent Report** | Lists absent students with Reg. No + Period numbers |
| **PDF Download** | Daily report with absent list, period details, color-coded |
| **Role-based Access** | Admin: full control. Staff: own class only |
| **Add Staff** | Admin adds staff (class incharges) with username + password |
| **Add Students** | Staff adds students to their class; Admin can edit/delete |
| **Dashboard** | Live stats — avg attendance, low attendance alerts |
| **Overwrite Protection** | Re-saving attendance warns and overwrites cleanly |

---

## 🔌 API Endpoints

```
POST   /api/auth/login          — Login
GET    /api/auth/me             — Get current user
GET    /api/auth/staff          — List all staff [admin]
POST   /api/auth/staff          — Add staff [admin]
DELETE /api/auth/staff/:id      — Remove staff [admin]

GET    /api/students            — List students
POST   /api/students            — Add student [staff+]
PUT    /api/students/:id        — Edit student [admin]
DELETE /api/students/:id        — Remove student [admin]

POST   /api/attendance          — Mark attendance (bulk)
GET    /api/attendance          — Query by date/subject/period
GET    /api/attendance/absent-report   — Absent list by Reg.No + period
GET    /api/attendance/daily-summary   — Daily summary per student
GET    /api/attendance/summary         — Overall % per subject

GET    /api/classes             — All classes
GET    /api/classes/:id/subjects — Subjects for a class

GET    /api/reports/daily-pdf   — Download PDF report
```

---

## 📦 Tech Stack

| Layer    | Technology |
|----------|-----------|
| Frontend | React 18, Vite, React Router |
| Backend  | Node.js, Express |
| Database | SQLite via `better-sqlite3` |
| Auth     | JWT (`jsonwebtoken`) |
| PDF      | `pdfkit` |
| Styling  | Pure CSS (no framework) |
