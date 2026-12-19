import { useState } from "react";
import { apiJson } from "../../api.js";

export default function StudentSeatPage({ active }) {
  const [usn, setUsn] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!active) return null;

  async function search() {
    setError("");
    setResult(null);
    setLoading(true);
    try {
      setResult(await apiJson(`/api/student-seat/${encodeURIComponent(usn.trim())}`));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="form-card" style={{ marginBottom: "1.5rem" }}>
        <h3 className="section-title">Find My Seat</h3>
        <div className="form-row">
          <div className="form-group">
            <label>Your USN</label>
            <input
              value={usn}
              onChange={(e) => setUsn(e.target.value.toUpperCase())}
              onKeyDown={(e) => e.key === "Enter" && usn.trim() && search()}
              placeholder="e.g. 4VV24CI113"
            />
          </div>
          <div className="form-group" style={{ justifyContent: "flex-end", alignItems: "flex-end" }}>
            <button className="btn-primary" disabled={!usn.trim() || loading} onClick={search}>
              {loading ? "Searching..." : "Find Seat"}
            </button>
          </div>
        </div>
        {error && <p><strong>{error}</strong></p>}
      </div>

      {result && (
        <>
          <p><strong>{result.student.name}</strong> — {result.student.usn}, Semester {result.student.semester}, Section {result.student.section}</p>
          {result.seats.length === 0 ? (
            <p>No published exam seat found for this USN yet.</p>
          ) : (
            <div className="table-card">
              <table className="data-table">
                <thead>
                  <tr><th>Exam</th><th>Date</th><th>Session</th><th>Course</th><th>Room</th><th>Bench</th><th>Seat</th></tr>
                </thead>
                <tbody>
                  {result.seats.map((s, i) => (
                    <tr key={i}>
                      <td>{s.exam_name}</td>
                      <td>{String(s.exam_date).slice(0, 10)}</td>
                      <td>{s.session}</td>
                      <td>{s.course_name ? `${s.course_name} (${s.course_id})` : "-"}</td>
                      <td><strong>{s.room_number}</strong></td>
                      <td>{s.bench_number}</td>
                      <td>{s.seat_position}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
