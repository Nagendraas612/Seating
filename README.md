# seat-allocation (team-seat-allocation)

Seating-arrangement module for the AI&ML department application. It generates exam seating for one, two, or three semesters together, produces notice-board / seating-layout / attendance-sheet PDFs, keeps allocation history, supports attendance marking with draft/finalized states, absent reports (complete, by course, by room), and room management.

This module has no login of its own. In the full department app, the one common portal login will show it only to the authorized staff member / examination coordinator. Student IDs use USN and faculty IDs use email, as per the shared-repo instructions.

## Tech stack

- Frontend: React + Vite (plain JavaScript/JSX), exported from `frontend/src/SeatingModule.jsx`
- Backend: Node.js + Express
- Database: PostgreSQL (Neon) through `DATABASE_URL`, plain `pg` driver, no ORM
- PDFs: PDFKit

## Port

- Backend / production module: **5000** (`http://localhost:5000`)
- Frontend development server: Vite default **5173**, proxying `/api` to port 5000

## Install and run

Create `backend/.env` locally (never commit it):

```env
DATABASE_URL=<department database connection string>
PORT=5000
```

Build the frontend, then start the backend:

```powershell
cd frontend
npm install
npm run build
cd ..\backend
npm install
npm start
```

Open `http://localhost:5000`.

For frontend development, keep the backend running and use Vite in another terminal:

```powershell
cd frontend
npm run dev
```

Check the database connection from `backend`:

```powershell
npm run test:db
```

Set `VITE_API_BASE` if the module is served from a different origin than the backend.

## Database tables

Common department tables read by this module:

- `student` — usn (PK), name, batch, semester, section, course_name, department, email_id (unique)
- `course` — course_id (PK, course code), course_name, semester, department, batch
- `faculty` — faculty_id (PK), faculty_name, faculty_email_id (unique), department, phone_number

Tables owned by this module:

- `room` — room_number (PK), number_of_benches, people_per_bench, is_enabled
- `exam` — exam_id (PK, system-generated), exam_name, exam_date, session, exam_status, created_by_faculty_id, created_at
- `exam_course_mapping` — exam_id, course_id, semester, exam_name
- `seating_allocation` — exam_id, room_number, bench_number, seat_position, student_usn, group_label
- `attendance` — exam_id, room_number, student_usn, attendance_status, record_status, marked_by_faculty_id, marked_at

Student and course records belong to the one common department database. This module reads them; it does not provide student-data or course-data management screens.

## Important

Until the common portal login wraps this module, anyone who can reach its URL can use it. Do not publicly deploy this raw module by itself. When it is integrated, the backend APIs must also be protected by the common login; hiding the module option alone is not security.

## Import real common data

Place `students.csv`, `faculty.csv`, and `courses.csv` in `backend/data-import/` (gitignored, never commit real data files), then from `backend`:

```powershell
npm run import:data -- --check
npm run import:data -- --replace
```

`--check` only validates the CSV files. `--replace` clears old test exams/allocations/attendance and synthetic student/course/faculty rows, then loads the CSV data in one transaction. Rooms are kept.
