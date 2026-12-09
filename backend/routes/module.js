// Raw seating-module routes: room management + course lookup.
//
// Student and course records live in the common department database and are
// inserted through that shared system, not from this module. This file only
// reads courses for the arrangement form; rooms remain managed here.

const express = require("express");
const { pool } = require("../config/postgres");
const router = express.Router();

// Postgres columns are snake_case; API answers stay camelCase.
function toRoomApi(row) {
  return {
    room_number: row.room_number,
    roomNo: row.room_number,
    benches: row.number_of_benches,
    enabled: row.is_enabled,
  };
}

function toCourseApi(row) {
  return {
    course_id: row.course_id,
    semester: row.semester,
    courseName: row.course_name,
    courseCode: row.course_id,
  };
}

// GET all rooms
router.get("/api/rooms", async (req, res) => {
  try {
    const { rows } = await pool.query(
      "SELECT room_number, number_of_benches, is_enabled FROM room ORDER BY room_number"
    );
    res.json(rows.map(toRoomApi));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST add a new room
router.post("/api/rooms", async (req, res) => {
  try {
    const { roomNo, benches, enabled } = req.body;
    if (!roomNo || benches === undefined || benches === null || benches === "") {
      return res.status(400).json({ error: "roomNo and benches are required." });
    }
    const { rows } = await pool.query(
      "INSERT INTO room (room_number, number_of_benches, is_enabled) VALUES ($1, $2, $3) RETURNING room_number, number_of_benches, is_enabled",
      [roomNo.trim(), Number(benches), enabled === undefined ? true : enabled]
    );
    res.json({ message: "Room added", room: toRoomApi(rows[0]) });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(400).json({ error: "A room with this number already exists." });
    }
    res.status(400).json({ error: err.message });
  }
});

// PUT update a room — :id is the room number, which can itself change.
router.put("/api/rooms/:id", async (req, res) => {
  try {
    const { roomNo, benches, enabled } = req.body;
    if (!roomNo || benches === undefined || benches === null || benches === "") {
      return res.status(400).json({ error: "roomNo and benches are required." });
    }
    const { rows } = await pool.query(
      "UPDATE room SET room_number = $1, number_of_benches = $2, is_enabled = $3 WHERE room_number = $4 RETURNING room_number, number_of_benches, is_enabled",
      [roomNo.trim(), Number(benches), enabled, req.params.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: "Room not found." });
    }
    res.json({ message: "Room updated", room: toRoomApi(rows[0]) });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(400).json({ error: "A room with this number already exists." });
    }
    res.status(400).json({ error: err.message });
  }
});

// DELETE a room — :id is the room number.
router.delete("/api/rooms/:id", async (req, res) => {
  try {
    await pool.query("DELETE FROM room WHERE room_number = $1", [req.params.id]);
    res.json({ message: "Room deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET courses for a semester from the common database (read-only here).
router.get("/api/courses/:semester", async (req, res) => {
  try {
    const { rows } = await pool.query(
      "SELECT course_id, course_name, semester FROM course WHERE semester = $1 ORDER BY course_name",
      [req.params.semester]
    );
    res.json(rows.map(toCourseApi));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
