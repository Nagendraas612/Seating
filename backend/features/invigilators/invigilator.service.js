// Invigilator allocator business rules (approved 17 Dec 2026).
// Needed = rooms used. Faculty book day+session. Random fill is
// coordinator-triggered with preview, prefers fewest duties, and never
// double-assigns. Rooms are shuffled; swap/replace are logged.
const repo = require("./invigilator.repository");
const { validateMinutes } = require("./invigilator.validation");

function fail(message, status = 400) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Fair pick: fewest duties first, random order inside equal counts.
function pickFairFaculty(poolFaculty, counts, needed) {
  const byDuties = new Map();
  for (const f of poolFaculty) {
    const duties = counts[f.faculty_id] || 0;
    if (!byDuties.has(duties)) byDuties.set(duties, []);
    byDuties.get(duties).push({ ...f, duties });
  }
  const ordered = [];
  for (const duties of [...byDuties.keys()].sort((a, b) => a - b)) {
    ordered.push(...shuffle(byDuties.get(duties)));
  }
  return ordered.slice(0, needed);
}

async function withTransaction(work) {
  const client = await repo.pool.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

async function openWindow(examId, minutes, neededOverride) {
  const mins = validateMinutes(minutes);
  return withTransaction(async (client) => {
    const rooms = await repo.getExamRooms(client, examId);
    if (!rooms.length) throw fail("This exam has no seating rooms yet. Generate seating first.");
    const needed = neededOverride ? Number(neededOverride) : rooms.length;
    if (!Number.isInteger(needed) || needed < 1) throw fail("Needed count must be a positive number.");
    const existing = await repo.getWindow(client, examId);
    if (existing && existing.status === "open") throw fail("Booking is already open for this exam.");
    const { rows } = await client.query(
      `INSERT INTO invigilator_booking_window (exam_id, needed_count, closes_at, status)
       VALUES ($1, $2, NOW() + ($3 || ' minutes')::interval, 'open')
       ON CONFLICT (exam_id) DO UPDATE
         SET needed_count = EXCLUDED.needed_count, opens_at = NOW(),
             closes_at = EXCLUDED.closes_at, status = 'open'
       RETURNING *`,
      [examId, needed, String(mins)]
    );
    return rows[0];
  });
}

async function windowState(examId) {
  const client = await repo.pool.connect();
  try {
    const window = await repo.getWindow(client, examId);
    const bookings = await repo.getBookings(client, examId);
    const duty = await repo.getDuty(client, examId);
    const rooms = await repo.getExamRooms(client, examId);
    const needed = window ? window.needed_count : rooms.length;
    return {
      window, bookings, duty, roomsUsed: rooms.length, needed,
      booked: bookings.length,
      remaining: Math.max(needed - bookings.length, 0),
      shortfall: Math.max(needed - duty.filter((d) => d.faculty_id).length, 0),
    };
  } finally {
    client.release();
  }
}

async function closeWindow(examId) {
  return withTransaction(async (client) => {
    const { rows } = await client.query(
      `UPDATE invigilator_booking_window SET status = 'closed', closes_at = NOW()
       WHERE exam_id = $1 AND status = 'open' RETURNING *`,
      [examId]
    );
    if (!rows[0]) throw fail("No open booking window for this exam.");
    return rows[0];
  });
}

async function examsOnSameDate(client, examId) {
  const { rows } = await client.query(
    `SELECT exam_id, session, exam_date FROM exam
     WHERE exam_date = (SELECT exam_date FROM exam WHERE exam_id = $1)`,
    [examId]
  );
  return rows;
}

// Faculty select preferred session. If that session is full, they are
// placed in the other session (provisional rule, pending faculty meeting).
async function book(examId, facultyId, preferredSession) {
  return withTransaction(async (client) => {
    const exams = await examsOnSameDate(client, examId);
    const anchor = exams.find((e) => e.exam_id === examId);
    const preferred = preferredSession || anchor.session;
    if (!["Morning", "Afternoon"].includes(preferred)) throw fail("Preferred session must be Morning or Afternoon.");
    const ordered = [
      ...exams.filter((e) => e.session === preferred),
      ...exams.filter((e) => e.session !== preferred),
    ];
    for (const exam of ordered) {
      const window = await repo.getWindow(client, exam.exam_id);
      if (!window || window.status !== "open" || new Date(window.closes_at) < new Date()) continue;
      const bookings = await repo.getBookings(client, exam.exam_id);
      if (bookings.some((b) => b.faculty_id === facultyId)) {
        return { booked: true, assignedSession: exam.session, preferredSession: preferred };
      }
      if (bookings.length >= window.needed_count) continue;
      await client.query(
        `INSERT INTO invigilator_booking (exam_id, faculty_id, status, preferred_session, assigned_session)
         VALUES ($1, $2, 'booked', $3, $4)
         ON CONFLICT (exam_id, faculty_id)
         DO UPDATE SET status = 'booked', booked_at = NOW(),
           preferred_session = EXCLUDED.preferred_session,
           assigned_session = EXCLUDED.assigned_session`,
        [exam.exam_id, facultyId, preferred, exam.session]
      );
      return { booked: true, assignedSession: exam.session, preferredSession: preferred };
    }
    throw fail("No open slot in either session for this date.");
  });
}

async function cancelBooking(examId, facultyId) {
  return withTransaction(async (client) => {
    const exams = await examsOnSameDate(client, examId);
    for (const exam of exams) {
      const window = await repo.getWindow(client, exam.exam_id);
      if (!window || window.status !== "open") continue;
      const { rowCount } = await client.query(
        `UPDATE invigilator_booking SET status = 'cancelled'
         WHERE exam_id = $1 AND faculty_id = $2 AND status = 'booked'`,
        [exam.exam_id, facultyId]
      );
      if (rowCount) return { cancelled: true, session: exam.session };
    }
    throw fail("No open booking found to cancel.");
  });
}

async function fillPreview(examId) {
  const client = await repo.pool.connect();
  try {
    const window = await repo.getWindow(client, examId);
    if (!window) throw fail("Open a booking window first.");
    const bookings = await repo.getBookings(client, examId);
    const remaining = Math.max(window.needed_count - bookings.length, 0);
    const bookedIds = new Set(bookings.map((b) => b.faculty_id));
    const faculty = await repo.listFaculty();
    const counts = await repo.dutyCounts(client);
    const candidates = pickFairFaculty(
      faculty.filter((f) => !bookedIds.has(f.faculty_id)), counts, Number.MAX_SAFE_INTEGER
    );
    const picks = candidates.slice(0, remaining);
    return { needed: window.needed_count, booked: bookings.length, remaining, picks, candidates, shortfall: remaining - picks.length };
  } finally {
    client.release();
  }
}

// Confirm fill + shuffle everyone into rooms in one transaction.
async function fillConfirmAndAssign(examId, facultyIds) {
  return withTransaction(async (client) => {
    const window = await repo.getWindow(client, examId);
    if (!window) throw fail("Open a booking window first.");
    if (window.status === "open") throw fail("Close the booking window before random fill.");
    const rooms = await repo.getExamRooms(client, examId);
    const bookings = await repo.getBookings(client, examId);
    const bookedIds = bookings.map((b) => b.faculty_id);
    const fillIds = (facultyIds || []).filter((id) => !bookedIds.includes(id));
    const people = shuffle([
      ...bookedIds.map((id) => ({ id, source: "booked" })),
      ...fillIds.map((id) => ({ id, source: "random_fill" })),
    ]);
    await client.query(`DELETE FROM invigilator_assignment WHERE exam_id = $1`, [examId]);
    for (let i = 0; i < rooms.length; i++) {
      const person = people[i] || null;
      await client.query(
        `INSERT INTO invigilator_assignment (exam_id, room_number, faculty_id, source, assigned_at)
         VALUES ($1, $2, $3::text, $4::text, CASE WHEN $3::text IS NULL THEN NULL ELSE NOW() END)`,
        [examId, rooms[i], person ? person.id : null, person ? person.source : null]
      );
      if (person && person.source === "random_fill") {
        await client.query(
          `INSERT INTO invigilator_change_log (exam_id, room_number, new_faculty_id, change_type)
           VALUES ($1, $2, $3, 'random_fill')`,
          [examId, rooms[i], person.id]
        );
      }
    }
    await client.query(
      `UPDATE invigilator_booking_window SET status = 'filled' WHERE exam_id = $1`,
      [examId]
    );
    return { assigned: Math.min(people.length, rooms.length), rooms: rooms.length, shortfall: Math.max(rooms.length - people.length, 0) };
  });
}

async function swap(examId, roomA, roomB, reason) {
  return withTransaction(async (client) => {
    const duty = await repo.getDuty(client, examId);
    const a = duty.find((d) => d.room_number === roomA);
    const b = duty.find((d) => d.room_number === roomB);
    if (!a || !b) throw fail("Both rooms must be in the duty list.");
    // Clear first so the one-room-per-faculty unique index is not violated mid-swap.
    await client.query(
      `UPDATE invigilator_assignment SET faculty_id = NULL WHERE exam_id = $1 AND room_number IN ($2, $3)`,
      [examId, roomA, roomB]
    );
    await client.query(
      `UPDATE invigilator_assignment SET faculty_id = $3, source = 'swap', assigned_at = NOW()
       WHERE exam_id = $1 AND room_number = $2`,
      [examId, roomA, b.faculty_id]
    );
    await client.query(
      `UPDATE invigilator_assignment SET faculty_id = $3, source = 'swap', assigned_at = NOW()
       WHERE exam_id = $1 AND room_number = $2`,
      [examId, roomB, a.faculty_id]
    );
    await client.query(
      `INSERT INTO invigilator_change_log (exam_id, room_number, old_faculty_id, new_faculty_id, change_type, reason)
       VALUES ($1, $2, $3, $4, 'swap', $5), ($1, $6, $4, $3, 'swap', $5)`,
      [examId, roomA, a.faculty_id, b.faculty_id, reason || null, roomB]
    );
    return { swapped: true };
  });
}

async function replace(examId, roomNumber, facultyId, reason) {
  return withTransaction(async (client) => {
    const duty = await repo.getDuty(client, examId);
    const target = duty.find((d) => d.room_number === roomNumber);
    if (!target) throw fail("Room is not in the duty list.");
    if (duty.some((d) => d.faculty_id === facultyId)) throw fail("That faculty already has a room in this session.");
    const type = target.faculty_id ? "replace" : "late_booking";
    await client.query(
      `UPDATE invigilator_assignment
       SET faculty_id = $3, source = $4, assigned_at = NOW()
       WHERE exam_id = $1 AND room_number = $2`,
      [examId, roomNumber, facultyId, type === "replace" ? "replacement" : "late_booking"]
    );
    await client.query(
      `INSERT INTO invigilator_change_log (exam_id, room_number, old_faculty_id, new_faculty_id, change_type, reason)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [examId, roomNumber, target.faculty_id, facultyId, type, reason || null]
    );
    return { replaced: true, type };
  });
}

module.exports = {
  pickFairFaculty, shuffle, openWindow, windowState, closeWindow,
  book, cancelBooking, fillPreview, fillConfirmAndAssign, swap, replace,
};
