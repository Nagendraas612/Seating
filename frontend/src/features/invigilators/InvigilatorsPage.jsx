import { useCallback, useEffect, useState } from "react";
import { useDialog } from "../../components/Dialog.jsx";
import { invigilatorApi } from "./invigilatorApi.js";

// Coordinator screen. Faculty selector is temporary until common login
// supplies the logged-in faculty identity.
export default function InvigilatorsPage({ active, openPdfPreview }) {
  const { showAlert } = useDialog();
  const [exams, setExams] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [examId, setExamId] = useState("");
  const [state, setState] = useState(null);
  const [minutes, setMinutes] = useState(30);
  const [neededOverride, setNeededOverride] = useState("");
  const [facultyId, setFacultyId] = useState("");
  const [preferredSession, setPreferredSession] = useState("Morning");
  const [preview, setPreview] = useState(null);
  const [selectedFill, setSelectedFill] = useState([]);
  const [action, setAction] = useState(null);
  const [swapA, setSwapA] = useState("");
  const [swapB, setSwapB] = useState("");
  const [replaceRoom, setReplaceRoom] = useState("");
  const [replaceFaculty, setReplaceFaculty] = useState("");
  const [now, setNow] = useState(Date.now());

  const loadState = useCallback(async (id) => {
    if (!id) return;
    setState(await invigilatorApi.state(id));
  }, []);

  useEffect(() => {
    if (!active) return;
    (async () => {
      try {
        const [examRows, facultyRows] = await Promise.all([invigilatorApi.exams(), invigilatorApi.faculty()]);
        setExams(examRows);
        setFaculty(facultyRows);
        if (examRows.length && !examId) {
          setExamId(examRows[0].exam_id);
          await loadState(examRows[0].exam_id);
        }
      } catch (err) {
        await showAlert(err.message, { type: "error", title: "Invigilators" });
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  async function act(work) {
    try {
      await work();
      setPreview(null);
      await loadState(examId);
    } catch (err) {
      await showAlert(err.message, { type: "error", title: "Invigilators" });
    }
  }

  const win = state?.window;
  const secondsLeft = win && win.status === "open"
    ? Math.max(Math.floor((new Date(win.closes_at).getTime() - now) / 1000), 0)
    : null;
  const assignedIds = new Set((state?.duty || []).map((d) => d.faculty_id).filter(Boolean));
  const unassignedFaculty = faculty.filter((f) => !assignedIds.has(f.faculty_id));

  return (
    <div className={`page-content ${active ? "active" : ""}`}>
      <div className="page-header">
        <h2>Invigilator Allocator</h2>
        <p>Open booking, fill remaining slots fairly, assign one invigilator per room</p>
      </div>

      <div className="form-card" style={{ marginBottom: "1.5rem" }}>
        <h3 className="section-title">Exam Session</h3>
        <div className="form-row">
          <div className="form-group">
            <label>Exam</label>
            <select value={examId} onChange={async (e) => { setExamId(e.target.value); setPreview(null); await loadState(e.target.value); }}>
              {exams.map((e) => (
                <option key={e.exam_id} value={e.exam_id}>
                  {e.exam_name} | {String(e.exam_date).slice(0, 10)} | {e.session} | {e.rooms_used} rooms
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Booking window</label>
            <select value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
              <option value={30}>30 minutes</option>
              <option value={60}>60 minutes</option>
            </select>
          </div>
          <div className="form-group">
            <label>Needed override (optional)</label>
            <input type="number" min="1" placeholder={state ? String(state.roomsUsed) : ""} value={neededOverride} onChange={(e) => setNeededOverride(e.target.value)} />
          </div>
          <div className="form-group" style={{ justifyContent: "flex-end", alignItems: "flex-end" }}>
            <button className="btn-primary" onClick={() => act(() => invigilatorApi.open(examId, minutes, neededOverride ? Number(neededOverride) : undefined))}>
              Open Booking
            </button>
          </div>
        </div>
        {state && (
          <p>
            Rooms used: <strong>{state.roomsUsed}</strong> | Needed: <strong>{state.needed}</strong> |
            Booked: <strong>{state.booked}</strong> | Remaining: <strong>{state.remaining}</strong>
            {win ? <> | Status: <strong>{win.status}</strong></> : " | No window opened yet"}
            {secondsLeft !== null && <> | Closes in <strong>{Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}</strong></>}
          </p>
        )}
        {win?.status === "open" && (
          <button className="btn-outline" onClick={() => act(() => invigilatorApi.close(examId))}>Close Booking Window</button>
        )}
      </div>

      <div className="form-card" style={{ marginBottom: "1.5rem" }}>
        <h3 className="section-title">Faculty Booking (temporary selector until common login)</h3>
        <div className="form-row">
          <div className="form-group">
            <label>Faculty</label>
            <select value={facultyId} onChange={(e) => setFacultyId(e.target.value)}>
              <option value="">Select faculty</option>
              {faculty.map((f) => <option key={f.faculty_id} value={f.faculty_id}>{f.faculty_name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Preferred session</label>
            <select value={preferredSession} onChange={(e) => setPreferredSession(e.target.value)}>
              <option value="Morning">Morning</option>
              <option value="Afternoon">Afternoon</option>
            </select>
          </div>
          <div className="form-group" style={{ justifyContent: "flex-end", alignItems: "flex-end", flexDirection: "row", gap: "8px" }}>
            <button className="btn-primary" onClick={() => act(() => invigilatorApi.book(examId, facultyId, preferredSession))}>Book Slot</button>
            <button className="btn-outline" onClick={() => act(() => invigilatorApi.cancel(examId, facultyId))}>Cancel Booking</button>
          </div>
        </div>
        {state?.bookings?.length > 0 && (
          <p>Booked: {state.bookings.map((b) => `${b.faculty_name} (${b.preferred_session || "-"} -> ${b.assigned_session || "-"})`).join(", ")}</p>
        )}
      </div>

      <div className="form-card" style={{ marginBottom: "1.5rem" }}>
        <h3 className="section-title">Random Fill + Room Assignment</h3>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button className="btn-outline" onClick={async () => {
            try { const data = await invigilatorApi.preview(examId); setPreview(data); setSelectedFill(data.picks.map((p) => p.faculty_id)); }
            catch (err) { await showAlert(err.message, { type: "error", title: "Invigilators" }); }
          }}>Preview Random Fill</button>
          {preview && (
            <button className="btn-primary" onClick={() => act(() => invigilatorApi.confirm(examId, selectedFill))}>
              Confirm Fill + Assign Rooms
            </button>
          )}
          {state?.duty?.length > 0 && (
            <button className="btn-outline" onClick={() => openPdfPreview(`/api/invigilators/duty/${examId}/pdf`, "Invigilator Duty List")}>
              Duty List PDF
            </button>
          )}
        </div>
        {preview && (
          <div>
            <p>Remaining slots: {preview.remaining}. Select {preview.remaining} faculty (least duties first, fair picks pre-selected):</p>
            <ul style={{ listStyle: "none", paddingLeft: 0, maxHeight: "260px", overflowY: "auto" }}>
              {(preview.candidates || preview.picks).map((p) => (
                <li key={p.faculty_id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={selectedFill.includes(p.faculty_id)}
                      onChange={(e) => setSelectedFill(e.target.checked
                        ? [...selectedFill, p.faculty_id]
                        : selectedFill.filter((id) => id !== p.faculty_id))}
                    />{" "}
                    {p.faculty_name} — {p.duties} duties so far
                  </label>
                </li>
              ))}
            </ul>
            <p>Selected: {selectedFill.length} / {preview.remaining}</p>
            {preview.shortfall > 0 && <p><strong>Shortfall: {preview.shortfall} room(s) will stay unassigned.</strong></p>}
          </div>
        )}
      </div>

      {state?.duty?.length > 0 && (
        <>
          <div className="table-card" style={{ marginBottom: "1.5rem" }}>
            <table className="data-table">
              <thead><tr><th>Room</th><th>Invigilator</th><th>Phone</th><th>Source</th><th>Actions</th></tr></thead>
              <tbody>
                {state.duty.map((d) => (
                  <tr key={d.room_number}>
                    <td><strong>{d.room_number}</strong></td>
                    <td>{d.faculty_name || "UNASSIGNED"}</td>
                    <td>{d.phone_number || "-"}</td>
                    <td>{d.source || "-"}</td>
                    <td>
                      <button className="btn-secondary" onClick={() => { setAction({ type: "swap", room: d.room_number, facultyName: d.faculty_name || "Unassigned" }); setSwapB(""); }}>Swap</button>{" "}
                      <button className="btn-secondary" onClick={() => { setAction({ type: "replace", room: d.room_number, facultyName: d.faculty_name || "Unassigned" }); setReplaceFaculty(""); }}>Replace</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {state.shortfall > 0 && <p><strong>Warning: {state.shortfall} room(s) unassigned.</strong></p>}

          {action && (
            <div className="form-card">
              <h3 className="section-title">{action.type === "swap" ? "Swap Invigilator" : "Replace Invigilator"}</h3>
              <p><strong>{action.room}</strong> — current: <strong>{action.facultyName}</strong></p>
              {action.type === "swap" ? (
                <div className="form-row">
                  <div className="form-group"><label>Swap with room</label>
                    <select value={swapB} onChange={(e) => setSwapB(e.target.value)}>
                      <option value="">Select room</option>
                      {state.duty.filter((d) => d.room_number !== action.room).map((d) => (
                        <option key={d.room_number} value={d.room_number}>{d.room_number} — {d.faculty_name || "Unassigned"}</option>
                      ))}
                    </select></div>
                  <div className="form-group" style={{ justifyContent: "flex-end", alignItems: "flex-end", flexDirection: "row", gap: "8px" }}>
                    <button className="btn-secondary" onClick={() => setAction(null)}>Cancel</button>
                    <button className="btn-primary" disabled={!swapB} onClick={() => act(async () => { await invigilatorApi.swap(examId, action.room, swapB); setAction(null); })}>Confirm Swap</button>
                  </div>
                </div>
              ) : (
                <div className="form-row">
                  <div className="form-group"><label>New faculty (unassigned)</label>
                    <select value={replaceFaculty} onChange={(e) => setReplaceFaculty(e.target.value)}>
                      <option value="">Select faculty</option>
                      {unassignedFaculty.map((f) => <option key={f.faculty_id} value={f.faculty_id}>{f.faculty_name}</option>)}
                    </select></div>
                  <div className="form-group" style={{ justifyContent: "flex-end", alignItems: "flex-end", flexDirection: "row", gap: "8px" }}>
                    <button className="btn-secondary" onClick={() => setAction(null)}>Cancel</button>
                    <button className="btn-primary" disabled={!replaceFaculty} onClick={() => act(async () => { await invigilatorApi.replace(examId, action.room, replaceFaculty); setAction(null); })}>Confirm Replace</button>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
