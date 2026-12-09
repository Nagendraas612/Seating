import { useEffect, useState } from "react";
import { apiJson } from "../api.js";
import { useDialog } from "../components/Dialog.jsx";
import { SkeletonCards } from "../components/Skeleton.jsx";
import Icon from "../icons.jsx";

function absentCounts(data) {
  const attendance = data.attendance || [];
  const courses = data.courses || [];
  let total = 0;
  const byRoom = attendance.map((room) => {
    const absent = room.students.filter((s) => !s.present).length;
    total += absent;
    return { roomNo: room.roomNo, absent };
  });
  const byCourse = courses.map((course) => ({
    course,
    absent: attendance.reduce(
      (count, room) => count + room.students.filter((s) => s.semester === course.semester && !s.present).length,
      0
    ),
  }));
  return { total, byRoom, byCourse };
}

function AbsentTable({ students, showRoom = false }) {
  if (!students.length) {
    return <p style={{ padding: "0.5rem", color: "var(--success)", fontSize: "0.9rem" }}>All students present ✓</p>;
  }
  return (
    <div className="rpt-absent-list">
      <table className="data-table">
        <thead><tr><th>S.No</th><th>USN</th><th>Name</th>{showRoom && <th>Room</th>}</tr></thead>
        <tbody>
          {students.map((student, i) => (
            <tr key={student.usn}>
              <td>{i + 1}</td>
              <td className="usn-code">{student.usn}</td>
              <td>{student.name}</td>
              {showRoom && <td>{student.roomNo}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CourseWise({ data }) {
  const attendance = data.attendance || [];
  const courses = data.courses || [];

  if (!courses.length) {
    const semGroups = {};
    for (const room of attendance) {
      for (const student of room.students) {
        const sem = student.semester || "Unknown";
        if (!semGroups[sem]) semGroups[sem] = { present: [], absent: [] };
        semGroups[sem][student.present ? "present" : "absent"].push({ ...student, roomNo: room.roomNo });
      }
    }
    return Object.keys(semGroups).sort().map((sem) => {
      const group = semGroups[sem];
      return (
        <div className="rpt-course-card" key={sem}>
          <div className="rpt-course-header">
            <div><strong>Semester {sem}</strong></div>
            <div className="rpt-stats">
              <span className="rpt-stat present">✓ {group.present.length} Present</span>
              <span className="rpt-stat absent">✗ {group.absent.length} Absent</span>
              <span className="rpt-stat total">Total: {group.present.length + group.absent.length}</span>
            </div>
          </div>
          <AbsentTable students={group.absent} showRoom />
        </div>
      );
    });
  }

  return courses.map((course, index) => {
    const students = attendance.flatMap((room) =>
      room.students.filter((s) => s.semester === course.semester).map((s) => ({ ...s, roomNo: room.roomNo }))
    );
    const present = students.filter((s) => s.present);
    const absent = students.filter((s) => !s.present);
    return (
      <div className="rpt-course-card" key={`${course.courseCode}-${index}`}>
        <div className="rpt-course-header">
          <div>
            <strong>{course.courseName}</strong> ({course.courseCode})
            <span style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}> — Sem {course.semester}</span>
          </div>
          <div className="rpt-stats">
            <span className="rpt-stat present">✓ {present.length} Present</span>
            <span className="rpt-stat absent">✗ {absent.length} Absent</span>
            <span className="rpt-stat total">Total: {students.length}</span>
          </div>
        </div>
        <AbsentTable students={absent} showRoom />
      </div>
    );
  });
}

function RoomWise({ data }) {
  const attendance = data.attendance || [];
  if (!attendance.length) return <p className="empty-state">No attendance data.</p>;
  return attendance.map((room) => {
    const present = room.students.filter((s) => s.present);
    const absent = room.students.filter((s) => !s.present);
    const absentBySem = {};
    for (const student of absent) {
      const sem = student.semester || "Unknown";
      if (!absentBySem[sem]) absentBySem[sem] = [];
      absentBySem[sem].push(student);
    }
    return (
      <div className="rpt-course-card" key={room.roomNo}>
        <div className="rpt-course-header">
          <div><strong>Room: {room.roomNo}</strong></div>
          <div className="rpt-stats">
            <span className="rpt-stat present">✓ {present.length}</span>
            <span className="rpt-stat absent">✗ {absent.length}</span>
            <span className="rpt-stat total">Total: {room.students.length}</span>
          </div>
        </div>
        {absent.length ? (
          Object.keys(absentBySem).sort().map((sem) => (
            <div style={{ marginTop: "0.5rem" }} key={sem}>
              <div className="attendance-sem-label">Sem {sem} — {absentBySem[sem].length} absent</div>
              <table className="data-table">
                <thead><tr><th>S.No</th><th>USN</th><th>Name</th></tr></thead>
                <tbody>
                  {absentBySem[sem].map((student, i) => (
                    <tr key={student.usn}><td>{i + 1}</td><td className="usn-code">{student.usn}</td><td>{student.name}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))
        ) : (
          <p style={{ padding: "0.5rem", color: "var(--success)", fontSize: "0.9rem" }}>All present ✓</p>
        )}
      </div>
    );
  });
}

export default function Reports({ active, openPdfPreview }) {
  const { showAlert } = useDialog();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("course");

  useEffect(() => {
    if (!active) return;
    setSelectedId(null);
    setData(null);
    setLoading(true);
    apiJson("/api/history")
      .then(setHistory)
      .catch((err) => console.error("Reports page load error:", err))
      .finally(() => setLoading(false));
  }, [active]);

  async function selectExam(id) {
    try {
      const report = await apiJson(`/api/history/${id}`);
      setSelectedId(id);
      setData(report);
      setTab("course");
    } catch (err) {
      await showAlert("Error loading report: " + err.message, { type: "error", title: "Error" });
    }
  }

  const hasAttendance = Boolean(data?.attendance?.length);
  const counts = data && hasAttendance ? absentCounts(data) : null;

  return (
    <div className={`page-content ${active ? "active" : ""}`}>
      <div className="page-header">
        <h2>Attendance Reports</h2>
        <p>View course-wise and room-wise attendance reports</p>
      </div>

      {!data ? (
        <div>
          <h3 className="section-title">Select Exam</h3>
          <div className="history-grid">
            {loading ? (
              <SkeletonCards />
            ) : history.length === 0 ? (
              <p className="empty-state">No allocations found.</p>
            ) : (
              history.map((h) => {
                const courseInfo = h.courses?.length
                  ? h.courses.map((c) => `${c.courseName} (${c.courseCode})`).join(", ")
                  : "";
                const studentCount = h.summary ? h.summary.reduce((s, r) => s + r.studentCount, 0) : 0;
                return (
                  <div className="history-card" key={h.exam_id} onClick={() => selectExam(h.exam_id)} style={{ cursor: "pointer" }}>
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
      ) : (
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "1rem" }}>
            <button className="btn-outline" onClick={() => { setData(null); setSelectedId(null); }}>← Back</button>
            <h3 className="section-title" style={{ margin: 0, border: "none", padding: 0 }}>
              {data.examName} — {data.date} ({data.session})
            </h3>
          </div>

          <div className="output-tabs" style={{ marginBottom: "1rem" }}>
            <button className={`tab-btn ${tab === "course" ? "active" : ""}`} onClick={() => setTab("course")}>Course-wise</button>
            <button className={`tab-btn ${tab === "room" ? "active" : ""}`} onClick={() => setTab("room")}>Room-wise</button>
          </div>

          {counts && (
            <div className="rpt-dl-panel">
              <div className="rpt-dl-title">Download absent reports</div>
              <div className="rpt-dl-group">
                <div className="rpt-dl-label">Complete — all rooms, all courses</div>
                <div className="rpt-dl-buttons">
                  <button
                    className="btn-primary"
                    disabled={counts.total === 0}
                    onClick={() => openPdfPreview(`/api/pdf/absent-report/${selectedId}`, "Complete Absent Report")}
                  >
                    <Icon name="file" /> Complete absent report — {counts.total} absent
                  </button>
                </div>
              </div>
              {counts.byCourse.length > 0 && (
                <div className="rpt-dl-group">
                  <div className="rpt-dl-label">By course</div>
                  <div className="rpt-dl-buttons">
                    {counts.byCourse.map((entry, idx) => {
                      const label = `${entry.course.courseName} (Sem ${entry.course.semester})`;
                      return (
                        <button
                          className="btn-outline"
                          key={`${entry.course.courseCode}-${idx}`}
                          disabled={entry.absent === 0}
                          onClick={() => openPdfPreview(`/api/pdf/absent-report/${selectedId}/course/${idx}`, `${label} — Absent Report`)}
                        >
                          <Icon name="file" /> {label} — {entry.absent} absent
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              <div className="rpt-dl-group">
                <div className="rpt-dl-label">By room</div>
                <div className="rpt-dl-buttons">
                  {counts.byRoom.map((room) => (
                    <button
                      className="btn-outline"
                      key={room.roomNo}
                      disabled={room.absent === 0}
                      onClick={() => openPdfPreview(`/api/pdf/absent-report/${selectedId}/room/${encodeURIComponent(room.roomNo)}`, `Room ${room.roomNo} — Absent Report`)}
                    >
                      <Icon name="file" /> Room {room.roomNo} — {room.absent} absent
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {!hasAttendance ? (
            <p className="empty-state">
              {tab === "course"
                ? "No attendance has been marked for this exam yet. Go to Attendance page to mark it first."
                : "No attendance data available."}
            </p>
          ) : tab === "course" ? (
            <CourseWise data={data} />
          ) : (
            <RoomWise data={data} />
          )}
        </div>
      )}
    </div>
  );
}
