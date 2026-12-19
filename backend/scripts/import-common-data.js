// Import real common data (students, faculty, courses) into PostgreSQL.
//
// Usage:
//   node scripts/import-common-data.js --check     Validate CSV files only. No database changes.
//   node scripts/import-common-data.js --replace   Replace synthetic/test data with the CSV data.
//
// CSV files live in backend/data-import/ and are never committed to git:
//   students.csv  usn,name,email_id,semester,section,batch
//   faculty.csv   faculty_id,faculty_name,faculty_email_id,phone_number
//   courses.csv   course_id,course_name,semester,batch
//
// --replace clears old test exams/allocations/attendance first, because they
// reference synthetic students and courses. Rooms are kept.

const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname, "..", "data-import");

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(field.trim()); field = ""; }
    else if (ch === "\n") { row.push(field.trim()); rows.push(row); row = []; field = ""; }
    else if (ch !== "\r") field += ch;
  }
  if (field || row.length) { row.push(field.trim()); rows.push(row); }
  const [headers, ...data] = rows.filter((r) => r.some((v) => v !== ""));
  return data.map((r) => Object.fromEntries(headers.map((h, i) => [h, r[i] || ""])));
}

function loadCsv(name) {
  const file = path.join(DATA_DIR, name);
  if (!fs.existsSync(file)) throw new Error(`Missing file: backend/data-import/${name}`);
  return parseCsv(fs.readFileSync(file, "utf8"));
}

function checkRows(label, rows, required, uniqueFields) {
  if (!rows.length) throw new Error(`${label}: no rows found`);
  rows.forEach((row, index) => {
    for (const field of required) {
      if (!row[field]) throw new Error(`${label} row ${index + 2}: missing ${field}`);
    }
  });
  for (const field of uniqueFields) {
    const seen = new Set();
    for (const row of rows) {
      const value = row[field].toLowerCase();
      if (seen.has(value)) throw new Error(`${label}: duplicate ${field} ${row[field]}`);
      seen.add(value);
    }
  }
  console.log(`${label}: ${rows.length} rows OK`);
}

async function main() {
  const mode = process.argv[2];
  if (!["--check", "--replace"].includes(mode)) {
    console.log("Usage: node scripts/import-common-data.js --check | --replace");
    process.exit(1);
  }

  const students = loadCsv("students.csv");
  const faculty = loadCsv("faculty.csv");
  const courses = loadCsv("courses.csv");

  checkRows("students", students, ["usn", "name", "email_id", "semester", "section", "batch"], ["usn", "email_id"]);
  checkRows("faculty", faculty, ["faculty_id", "faculty_name", "faculty_email_id"], ["faculty_id", "faculty_email_id"]);
  checkRows("courses", courses, ["course_id", "course_name", "semester"], ["course_id"]);

  if (mode === "--check") {
    console.log("Check passed. No database changes made.");
    return;
  }

  require("dotenv").config();
  const { Pool } = require("pg");
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set in backend/.env");
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL.includes("localhost") ? false : { rejectUnauthorized: false },
  });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    await client.query("ALTER TABLE faculty ADD COLUMN IF NOT EXISTS phone_number TEXT");
    await client.query("ALTER TABLE course ADD COLUMN IF NOT EXISTS batch TEXT");

    // Old test exams reference synthetic students/courses, so clear them first.
    // Rooms stay. Order matters because of foreign keys.
    await client.query("DELETE FROM attendance");
    await client.query("DELETE FROM seating_allocation");
    await client.query("DELETE FROM exam_course_mapping");
    await client.query("DELETE FROM exam");
    await client.query("DELETE FROM student");
    await client.query("DELETE FROM course");
    await client.query("DELETE FROM faculty");

    for (const s of students) {
      await client.query(
        `INSERT INTO student (usn, name, batch, semester, section, course_name, department, email_id, uploaded_at)
         VALUES ($1,$2,$3,$4,$5,NULL,'AI&ML',$6,NOW())`,
        [s.usn.toUpperCase(), s.name, s.batch, s.semester, s.section, s.email_id.toLowerCase()]
      );
    }
    for (const f of faculty) {
      await client.query(
        `INSERT INTO faculty (faculty_id, faculty_name, faculty_email_id, department, phone_number)
         VALUES ($1,$2,$3,'AI&ML',$4)`,
        [f.faculty_id, f.faculty_name, f.faculty_email_id.toLowerCase(), f.phone_number || null]
      );
    }
    for (const c of courses) {
      await client.query(
        `INSERT INTO course (course_id, course_name, semester, department, batch)
         VALUES ($1,$2,$3,'AI&ML',$4)`,
        [c.course_id.toUpperCase(), c.course_name, c.semester, c.batch || null]
      );
    }

    const counts = await client.query(
      `SELECT (SELECT COUNT(*) FROM student) AS students,
              (SELECT COUNT(*) FROM faculty) AS faculty,
              (SELECT COUNT(*) FROM course) AS courses,
              (SELECT COUNT(*) FROM room) AS rooms`
    );
    await client.query("COMMIT");
    console.log("Import complete:", counts.rows[0]);
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Import failed:", err.message);
  process.exit(1);
});
