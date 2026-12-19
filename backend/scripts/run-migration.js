// Run one migration file: node scripts/run-migration.js db/migrations/002_invigilator_tables.sql
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { pool } = require("../config/postgres");

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error("Give the migration file path.");
  const sql = fs.readFileSync(path.join(__dirname, "..", file), "utf8");
  await pool.query(sql);
  console.log("Migration done:", file);
  await pool.end();
}

main().catch((err) => {
  console.error("Migration failed:", err.message);
  process.exit(1);
});
