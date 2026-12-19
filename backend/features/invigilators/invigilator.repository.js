// SQL only for the invigilator allocator. Business rules live in the service.
const { pool } = require("../../config/postgres");

async function listExams() {
  const { rows } = await pool.query(
    `SELECT e.exam_id, e.exam_name, e.exam_date, e.session, e.exam_status,
            COUNT(DISTINCT sa.room_number)::int AS rooms_used
     FROM exam e
     LEFT JOIN seating_allocation sa ON sa.exam_id = e.exam_id
     GROUP BY e.exam_id
     ORDER BY e.exam_date DESC, e.created_at DESC`
  );
  return rows;
}

async function listFaculty() {
  const { rows } = await pool.query(
    `SELECT faculty_id, faculty_name, faculty_email_id, phone_number
     FROM faculty ORDER BY faculty_name`
  );
  return rows;
}

async function getExamRooms(client, examId) {
  const { rows } = await client.query(
    `SELECT DISTINCT room_number FROM seating_allocation
     WHERE exam_id = $1 ORDER BY room_number`,
    [examId]
  );
  return rows.map((r) => r.room_number);
}

async function getWindow(client, examId) {
  const { rows } = await client.query(
    `SELECT * FROM invigilator_booking_window WHERE exam_id = $1`,
    [examId]
  );
  return rows[0] || null;
}

async function getBookings(client, examId) {
  const { rows } = await client.query(
    `SELECT b.faculty_id, f.faculty_name, b.booked_at, b.status, b.preferred_session, b.assigned_session
     FROM invigilator_booking b
     JOIN faculty f ON f.faculty_id = b.faculty_id
     WHERE b.exam_id = $1 AND b.status = 'booked'
     ORDER BY b.booked_at`,
    [examId]
  );
  return rows;
}

async function getDuty(client, examId) {
  const { rows } = await client.query(
    `SELECT a.room_number, a.faculty_id, f.faculty_name, f.phone_number,
            a.source, a.assigned_at
     FROM invigilator_assignment a
     LEFT JOIN faculty f ON f.faculty_id = a.faculty_id
     WHERE a.exam_id = $1
     ORDER BY a.room_number`,
    [examId]
  );
  return rows;
}

async function dutyCounts(client) {
  const { rows } = await client.query(
    `SELECT faculty_id, COUNT(*)::int AS duties
     FROM invigilator_assignment WHERE faculty_id IS NOT NULL
     GROUP BY faculty_id`
  );
  return Object.fromEntries(rows.map((r) => [r.faculty_id, r.duties]));
}

module.exports = { pool, listExams, listFaculty, getExamRooms, getWindow, getBookings, getDuty, dutyCounts };
