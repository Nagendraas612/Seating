# AIML Seat Allotment — Raw Seating Module

This is the seating-arrangement module for the AI&ML department application.

It does **not** have its own login. In the full department app, the common login and role system will show this module only to the authorized staff member / examination coordinator.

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

The module uses PostgreSQL through `DATABASE_URL`.

## Run locally

Create `backend/.env` with the department database connection string:

```env
DATABASE_URL=postgresql://...
PORT=5000
```

Then run:

```powershell
cd backend
npm install
npm start
```

Open:

```text
http://localhost:5000
```

Check the database connection with:

```powershell
npm run test:db
```

## Important

Until the common login wraps this module, anyone who can reach its URL can use it. Do not publicly deploy this raw module by itself.
