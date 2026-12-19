-- Common-data columns added for the real Excel import (19 Dec 2026).
-- Safe to run more than once.

ALTER TABLE faculty ADD COLUMN IF NOT EXISTS phone_number TEXT;
ALTER TABLE course ADD COLUMN IF NOT EXISTS batch TEXT;
