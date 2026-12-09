import { useEffect, useState } from "react";
import { apiJson, jsonOptions } from "../api.js";
import { useDialog } from "../components/Dialog.jsx";
import { SkeletonCards } from "../components/Skeleton.jsx";
import Icon from "../icons.jsx";

function StatusBadge({ status }) {
  if (status === "finalized") return <span className="att-status-badge finalized"><Icon name="lock" /> Finalized</span>;
  if (status === "saved") return <span className="att-status-badge saved"><Icon name="check" /> Saved</span>;
  if (status === "draft") return <span className="att-status-badge draft"><Icon name="save" /> Draft</span>;
  return <span className="att-status-badge new">— Not marked</span>;
}

export default function Attendance({ active }) {
  const { showAlert, showConfirm } = useDialog();
  const [step, setStep] = useState("exams");
  const [history, setHistory] = useState([]);
  const [loadingExams, setLoadingExams] = useState(true);
  const [exam, setExam] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [roomStatuses, setRoomStatuses] = useState({});
  const [roomNo, setRoomNo] = useState(null);
  const [students, setStudents] = useState([]);
  const [roomStatus, setRoomStatus] = useState("new");
  const [loadingRoom, setLoadingRoom] = useState(false);
  const [roomError, setRoomError] = useState("");

  useEffect(() => {
    if (!active) return;
    setStep("exams");
    setLoadingExams(true);
    apiJson("/api/history")
      .then(setHistory)
      .catch((err) => console.error("Attendance page load error:", err))
      .finally(() => setLoadingExams(false));
  }, [active]);

  async function selectExam(selected) {
    setExam(selected);
    setStep("rooms");
    try {
      const data = await apiJson(`/api/history/${selected.exam_id}`);
      setRooms(data.attendanceByRoom || []);
      const statuses = {};
      for (const room of data.attendance || []) statuses[room.roomNo] = room.status || "draft";
      setRoomStatuses(statuses);
    } catch (err) {
      await showAlert("Error loading exam: " + err.message, { type: "error", title: "Error" });
    }
  }

  async function selectRoom(selectedRoomNo) {
    setRoomNo(selectedRoomNo);
    setStep("mark");
    setStudents([]);
    setRoomError("");
    setLoadingRoom(true);
    try {
      const data = await apiJson(`/api/history/${exam.exam_id}`);
      const room = data.attendanceByRoom.find((r) => r.roomNo === selectedRoomNo);
      if (!room) {
        setRoomError("Room not found.");
        return;
      }
      const savedRoom = (data.attendance || []).find((a) => a.roomNo === selectedRoomNo);
      setRoomStatus(savedRoom ? savedRoom.status || "draft" : "new");
      setStudents(room.students.map((student) => {
        const saved = savedRoom?.students.find((s) => s.usn === student.usn);
        return { ...student, present: saved ? saved.present : true };
      }));
    } catch (err) {
      await showAlert("Error loading room: " + err.message, { type: "error", title: "Error" });
    } finally {
      setLoadingRoom(false);
    }
  }

  async function saveAttendance(status) {
    try {
      const data = await apiJson("/api/attendance/save", jsonOptions("POST", {
        allocationId: exam.exam_id,
        roomNo,
        status: status || "draft",
        students: students.map((s) => ({ usn: s.usn, name: s.name, semester: s.semester, present: s.present })),
      }));
      setRoomStatuses((current) => ({ ...current, [roomNo]: status || "draft" }));
      setStep("rooms");
      showAlert(data.message, { type: "success", title: "Saved" });
    } catch (err) {
      await showAlert("Error: " + err.message, { type: "error", title: "Error" });
    }
  }

  async function finalizeAttendance() {
    const confirmed = await showConfirm("Once finalized, it CANNOT be changed.", {
      title: "Finalize Attendance",
      icon: "🔒",
      confirmLabel: "Finalize",
      danger: true,
    });
    if (confirmed) saveAttendance("finalized");
  }

  const semGroups = {};
  for (const student of students) {
    const sem = student.semester || "Unknown";
    if (!semGroups[sem]) semGroups[sem] = [];
    semGroups[sem].push(student);
  }

  return (
    <div className={`page-content ${active ? "active" : ""}`}>
      <div className="page-header">
        <h2>Attendance</h2>
        <p>Mark and save attendance for past allocations</p>
      </div>

      {step === "exams" && (
        <div>
          <h3 className="section-title">Select Exam</h3>
          <div className="history-grid">
            {loadingExams ? (
              <SkeletonCards />
            ) : history.length === 0 ? (
              <p className="empty-state">No allocations found. Create one first.</p>
            ) : (
              history.map((h) => {
                const courseInfo = h.courses?.length
                  ? h.courses.map((c) => `${c.courseName} (${c.courseCode})`).join(", ")
                  : "";
                const studentCount = h.summary ? h.summary.reduce((s, r) => s + r.studentCount, 0) : 0;
                return (
                  <div className="history-card" key={h.exam_id} onClick={() => selectExam(h)} style={{ cursor: "pointer" }}>
                    <h4>{h.examName}</h4>
                    <div className="meta"><Icon name="calendar" /> {h.date} &nbsp;·&nbsp; {h.session}</div>
                    <div className="meta"><Icon name="clock" /> {new Date(h.createdAt).toLocaleString()}</div>
                    {courseInfo && <div className="meta"><Icon name="book" /> {courseInfo}</div>}
                    <div className="rooms-count">
                      <Icon name="building" /> {h.summary ? h.summary.length : 0} room(s) &nbsp;|&nbsp; {studentCount} students
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {step === "rooms" && exam && (
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "1rem" }}>
            <button className="btn-outline" onClick={() => setStep("exams")}>← Back</button>
            <h3 className="section-title" style={{ margin: 0, border: "none", padding: 0 }}>
              {exam.examName} — {exam.date} ({exam.session})
            </h3>
          </div>
          <div className="att-rooms-grid">
            {rooms.length === 0 ? (
              <p className="empty-state">No rooms found.</p>
            ) : (
              rooms.map((room) => (
                <div className="att-room-card" key={room.roomNo} onClick={() => selectRoom(room.roomNo)}>
                  <div className="att-room-icon"><Icon name="building" size={22} /></div>
                  <div className="att-room-name">{room.roomNo}</div>
                  <div className="att-room-count">{room.students.length} students</div>
                  <StatusBadge status={roomStatuses[room.roomNo]} />
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {step === "mark" && (
        <div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px", marginBottom: "1rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <button className="btn-outline" onClick={() => setStep("rooms")}>← Back</button>
              <h3 className="section-title" style={{ margin: 0, border: "none", padding: 0 }}>Room: {roomNo}</h3>
            </div>
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                className="btn-outline"
                style={{ padding: "6px 14px", fontSize: "13px" }}
                disabled={roomStatus === "finalized"}
                onClick={() => setStudents((current) => current.map((s) => ({ ...s, present: true })))}
              >
                <Icon name="check" size={13} strokeWidth={2.5} /> All Present
              </button>
              <button
                className="btn-outline"
                style={{ padding: "6px 14px", fontSize: "13px", color: "var(--danger)", borderColor: "var(--danger)" }}
                disabled={roomStatus === "finalized"}
                onClick={() => setStudents((current) => current.map((s) => ({ ...s, present: false })))}
              >
                ✕ All Absent
              </button>
            </div>
          </div>

          <div className="form-card">
            {loadingRoom ? (
              <div style={{ padding: "20px" }}>
                {Array.from({ length: 6 }, (_, i) => (
                  <div key={i} style={{ display: "flex", gap: "12px", alignItems: "center", padding: "12px 0", borderBottom: "1px solid var(--border)" }}>
                    <div className="skeleton-table-cell" style={{ width: "32px", height: "16px", borderRadius: "4px", flexShrink: 0 }}></div>
                    <div className="skeleton-table-cell" style={{ width: "120px", height: "16px", borderRadius: "4px", flexShrink: 0 }}></div>
                    <div className="skeleton-table-cell" style={{ flex: 1, height: "16px", borderRadius: "4px" }}></div>
                    <div className="skeleton-table-cell" style={{ width: "40px", height: "28px", borderRadius: "6px", flexShrink: 0 }}></div>
                  </div>
                ))}
              </div>
            ) : roomError ? (
              <p className="empty-state">{roomError}</p>
            ) : (
              Object.keys(semGroups).sort().map((sem) => {
                const group = semGroups[sem];
                const presentCount = group.filter((s) => s.present).length;
                return (
                  <div className="attendance-sem-section" key={sem}>
                    <div className="attendance-sem-label">Semester {sem} — {presentCount}/{group.length} Present</div>
                    <table className="data-table">
                      <thead><tr><th>S.No</th><th>USN</th><th>Name</th><th>Status</th></tr></thead>
                      <tbody>
                        {group.map((student, idx) => (
                          <tr className={student.present ? "" : "absent-row"} key={student.usn}>
                            <td>{idx + 1}</td>
                            <td className="usn-code">{student.usn}</td>
                            <td>{student.name}</td>
                            <td>
                              <label className="att-toggle">
                                <input
                                  type="checkbox"
                                  checked={student.present}
                                  disabled={roomStatus === "finalized"}
                                  onChange={(e) => setStudents((current) => current.map((s) => s.usn === student.usn ? { ...s, present: e.target.checked } : s))}
                                />
                                <span className={`att-toggle-label ${student.present ? "present" : "absent"}`}>
                                  {student.present ? "P" : "A"}
                                </span>
                              </label>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })
            )}
          </div>

          {!loadingRoom && !roomError && roomStatus !== "finalized" && (
            <div style={{ marginTop: "1rem", display: "flex", gap: "12px", flexWrap: "wrap" }}>
              <button className="btn-outline" onClick={() => saveAttendance("draft")}>
                <Icon name="save" /> Save as Draft
              </button>
              <button className="btn-danger-solid" onClick={finalizeAttendance}>
                <Icon name="lock" /> Finalize
              </button>
            </div>
          )}
          {!loadingRoom && roomStatus === "finalized" && (
            <div style={{ marginTop: "1rem", padding: "12px 20px", background: "var(--success-light)", color: "var(--success)", borderRadius: "8px", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: "8px" }}>
              <Icon name="lock" /> Finalized — No further changes allowed
            </div>
          )}
        </div>
      )}
    </div>
  );
}
