# AIML Seat Allotment — Raw Seating Module

This is the seating-arrangement module for the AI&ML department application.

It does **not** have its own login. In the full department app, the common login and role system will show this module only to the authorized staff member / examination coordinator.

## Stack

- Frontend: React + Vite (plain JavaScript/JSX)
- Backend: Node.js + Express
- Database: PostgreSQL through `DATABASE_URL`

The React module is exported from `frontend/src/SeatingModule.jsx`, so it can later be placed inside the common department app and login shell. Set `VITE_API_BASE` if the module is served from a different origin than the backend.

## What this module does

- Dashboard with room and allocation counts
- New seating arrangement for one, two, or three semesters
- Notice-board, seating-layout, and attendance-sheet PDFs
- Allocation history
- Attendance marking with draft/finalized states
- Absent reports for the complete exam, by course, and by room
- Room management: add, edit, enable/disable, and delete rooms

## Common database

Student and course records belong to the one common department database. This module reads them; it does not provide student-data or course-data management screens. Another shared insertion method will be decided later.

## Run locally

Create `backend/.env` with the department database connection string:

```env
DATABASE_URL=<connection string>
PORT=5000
```

Install and build the React frontend:

```powershell
cd frontend
npm install
npm run build
cd ..\backend
npm install
npm start
```

Open:

```text
http://localhost:5000
```

For frontend development, keep the backend running and use Vite in another terminal:

```powershell
cd frontend
npm run dev
```

Vite proxies `/api` requests to the Express backend on port 5000.

Check the database connection from `backend` with:

```powershell
npm run test:db
```

## Important

Until the common login wraps this module, anyone who can reach its URL can use it. Do not publicly deploy this raw module by itself. When it is integrated, the backend APIs must also be protected by the common login; hiding the module option alone is not security.
