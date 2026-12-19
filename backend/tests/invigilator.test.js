const test = require("node:test");
const assert = require("node:assert");
const { pickFairFaculty } = require("../features/invigilators/invigilator.service");

const faculty = [
  { faculty_id: "A" }, { faculty_id: "B" }, { faculty_id: "C" }, { faculty_id: "D" },
];

test("fair pick prefers fewest duties", () => {
  const picks = pickFairFaculty(faculty, { A: 3, B: 0, C: 1, D: 0 }, 2);
  assert.deepStrictEqual(picks.map((p) => p.faculty_id).sort(), ["B", "D"]);
});

test("shortfall returns only available faculty, never duplicates", () => {
  const picks = pickFairFaculty(faculty.slice(0, 2), {}, 5);
  assert.strictEqual(picks.length, 2);
  assert.strictEqual(new Set(picks.map((p) => p.faculty_id)).size, 2);
});
