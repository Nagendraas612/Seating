// Student own-seat finder.
// Temporary USN lookup until portal login lands; then identity comes
// from the logged-in student and this lookup is removed.
const express = require("express");
const { pool } = require("../../config/postgres");

const router = express.Router();

router.get("/api/student-seat/:usn", async (req, res) => {
  const usn = String(req.params.usn || "").trim().toUpperCase();
  if (!usn) return res.status(400).json({ error: "Enter your USN." });
  try {
    const student = await pool.query(
      "SELECT usn, name, semester, section FROM student WHERE UPPER(usn) = $1",
      [usn]
    );
    if (!student.rows.length) {
      return res.status(404).json({ error: "USN not found. Check and try again." });
    }
    const seats = await pool.query(
      `SELECT e.exam_name, e.exam_date, e.session,
              sa.room_number, sa.bench_number, sa.seat_position,
              m.course_id, c.course_name
       FROM seating_allocation sa
       JOIN exam e ON e.exam_id = sa.exam_id
       LEFT JOIN exam_course_mapping m
         ON m.exam_id = e.exam_id AND m.semester = $2
       LEFT JOIN course c ON c.course_id = m.course_id
       WHERE UPPER(sa.student_usn) = $1
         AND e.exam_status = 'Published'
       ORDER BY e.exam_date DESC, e.session`,
      [usn, student.rows[0].semester]
    );
    res.json({ student: student.rows[0], seats: seats.rows });
  } catch (error) {
    console.error("Student seat lookup failed:", error.message);
    res.status(500).json({ error: "Could not load your seat. Try again." });
  }
});

module.exports = router;
