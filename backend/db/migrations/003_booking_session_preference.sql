-- Faculty session preference (19 Dec 2026, provisional until faculty meeting).
ALTER TABLE invigilator_booking ADD COLUMN IF NOT EXISTS preferred_session TEXT
    CHECK (preferred_session IN ('Morning', 'Afternoon'));
ALTER TABLE invigilator_booking ADD COLUMN IF NOT EXISTS assigned_session TEXT
    CHECK (assigned_session IN ('Morning', 'Afternoon'));
