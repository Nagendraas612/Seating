// Attendance save route.

const express = require("express");
const { pool } = require("../config/postgres");
const { isUUID } = require("../utils/allocationLoader");
const router = express.Router();

// ============================================================
// ATTENDANCE SAVE ROUTE
// ============================================================

// POST save attendance for a specific room in an allocation
router.post("/api/attendance/save", async (req, res) => {
  try {
    const { allocationId, roomNo, students, status } = req.body;

    if (!allocationId || !roomNo || !students) {
      return res.status(400).json({ error: "allocationId, roomNo, and students are required." });
    }

    const validStatus = ["draft", "saved", "finalized"].includes(status) ? status : "draft";
    // PG stores 'Draft'/'Saved'/'Finalized'; the API speaks lowercase.
    const pgStatus = validStatus[0].toUpperCase() + validStatus.slice(1);

    if (!isUUID(allocationId)) {
      return res.status(404).json({ error: "Allocation not found." });
    }
    const { rows: exams } = await pool.query(
      "SELECT 1 FROM exam WHERE exam_id = $1",
      [allocationId]
    );
    if (exams.length === 0) {
      return res.status(404).json({ error: "Allocation not found." });
    }

    // Block changes to finalized attendance
    const { rows: finalRows } = await pool.query(
      `SELECT 1 FROM attendance
       WHERE exam_id = $1 AND room_number = $2 AND record_status = 'Finalized' LIMIT 1`,
      [allocationId, roomNo]
    );
    if (finalRows.length > 0) {
      return res.status(403).json({ error: "This room's attendance has been finalized and cannot be changed." });
    }

    // Replace this room's marks in one transaction: delete the old rows,
    // insert the new set. (Names/semesters are not stored here — they
    // come from the student table when the marks are read.)
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        "DELETE FROM attendance WHERE exam_id = $1 AND room_number = $2",
        [allocationId, roomNo]
      );
      for (const s of students) {
        if (!s.usn) continue;
        await client.query(
          `INSERT INTO attendance (exam_id, room_number, student_usn, attendance_status, record_status, marked_at)
           VALUES ($1, $2, $3, $4, $5, NOW())
           ON CONFLICT (exam_id, student_usn) DO UPDATE SET
             room_number = EXCLUDED.room_number,
             attendance_status = EXCLUDED.attendance_status,
             record_status = EXCLUDED.record_status,
             marked_at = NOW()`,
          [allocationId, roomNo, s.usn, s.present !== false ? "Present" : "Absent", pgStatus]
        );
      }
      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }

    const messages = {
      draft: "Attendance saved as draft.",
      saved: "Attendance saved successfully.",
      finalized: "Attendance finalized. No further changes allowed.",
    };
    res.json({ message: messages[validStatus], status: validStatus });
  } catch (err) {
    console.error("Save attendance error:", err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
