-- Invigilator allocator tables (19 Dec 2026). Safe to run more than once.

CREATE TABLE IF NOT EXISTS invigilator_booking_window (
    window_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    exam_id UUID NOT NULL UNIQUE REFERENCES exam (exam_id),
    needed_count INTEGER NOT NULL CHECK (needed_count > 0),
    opens_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    closes_at TIMESTAMPTZ NOT NULL,
    status TEXT NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'closed', 'filled', 'published')),
    created_by_faculty_id TEXT REFERENCES faculty (faculty_id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS invigilator_booking (
    exam_id UUID NOT NULL REFERENCES exam (exam_id),
    faculty_id TEXT NOT NULL REFERENCES faculty (faculty_id),
    booked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    status TEXT NOT NULL DEFAULT 'booked'
        CHECK (status IN ('booked', 'cancelled')),
    PRIMARY KEY (exam_id, faculty_id)
);

CREATE TABLE IF NOT EXISTS invigilator_assignment (
    exam_id UUID NOT NULL REFERENCES exam (exam_id),
    room_number TEXT NOT NULL REFERENCES room (room_number),
    faculty_id TEXT REFERENCES faculty (faculty_id),
    source TEXT CHECK (source IN ('booked', 'random_fill', 'late_booking', 'swap', 'replacement')),
    assigned_at TIMESTAMPTZ,
    PRIMARY KEY (exam_id, room_number)
);

-- One faculty, one room per exam session. Enforced by the database.
CREATE UNIQUE INDEX IF NOT EXISTS idx_invigilator_one_room_per_faculty
    ON invigilator_assignment (exam_id, faculty_id)
    WHERE faculty_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS invigilator_change_log (
    change_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    exam_id UUID NOT NULL REFERENCES exam (exam_id),
    room_number TEXT,
    old_faculty_id TEXT,
    new_faculty_id TEXT,
    change_type TEXT NOT NULL
        CHECK (change_type IN ('swap', 'replace', 'late_booking', 'random_fill')),
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
