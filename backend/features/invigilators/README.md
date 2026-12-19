# Invigilator Allocator

Flow: coordinator opens 30/60-minute booking for an exam session, faculty book
day+session, coordinator closes, previews fair random fill (fewest duties
first), confirms, and everyone is shuffled into rooms. Swap/replace are logged
in invigilator_change_log. One faculty gets at most one room per session,
enforced by a database unique index.

Files: routes = HTTP, service = rules, repository = SQL, validation, pdf.
Tables: backend/db/migrations/002_invigilator_tables.sql
Run migration: npm run migrate -- db/migrations/002_invigilator_tables.sql
Tests: npm test

Until common login exists, the page selects faculty from the faculty table.
Later, replace the selector with logged-in identity; tables/rules stay.
