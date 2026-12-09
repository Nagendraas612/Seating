import { useEffect, useRef, useState } from "react";
import { apiJson, jsonOptions } from "../api.js";
import { useDialog } from "../components/Dialog.jsx";
import Icon from "../icons.jsx";

const SEMESTERS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
let nextEntryId = 2;

function blankEntry(id) {
  return {
    id,
    examName: "",
    semester: "",
    courseName: "",
    courseCode: "",
    selectedCourseId: "",
    courses: [],
    loadingCourses: false,
    courseMessage: "",
  };
}

function Seat({ student }) {
  if (!student) return <div className="seat-empty">—</div>;
  return (
    <div className="seat-cell">
      <div className={student.semester === "IV" ? "seat-a" : "seat-b"}>{student.usn}</div>
      <div>{student.name}</div>
      <div className="usn-code">({student.semester})</div>
    </div>
  );
}

function groupBy(items, keyFn) {
  const groups = {};
  for (const item of items) {
    const key = keyFn(item);
    if (!groups[key]) groups[key] = [];
    groups[key].push(item);
  }
  return groups;
}

export default function NewArrangement({
  active,
  output,
  outputVisible,
  setOutput,
  setOutputVisible,
  editingAllocationId,
  setEditingAllocationId,
  openPdfPreview,
}) {
  const { showAlert } = useDialog();
  const [examName, setExamName] = useState("");
  const [date, setDate] = useState("");
  const [session, setSession] = useState("");
  const [entries, setEntries] = useState([blankEntry(1)]);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState("notice");
  const formRef = useRef(null);
  const outputRef = useRef(null);
  const outputVersion = output?.version;

  useEffect(() => {
    if (output && outputVisible) {
      setTab("notice");
      requestAnimationFrame(() => outputRef.current?.scrollIntoView({ behavior: "smooth" }));
    }
  }, [outputVersion, outputVisible]);

  function updateEntry(id, patch) {
    setEntries((current) => current.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)));
  }

  async function changeSemester(entry, semester) {
    updateEntry(entry.id, {
      semester,
      courseName: "",
      courseCode: "",
      selectedCourseId: "",
      courses: [],
      loadingCourses: Boolean(semester),
      courseMessage: "",
    });
    if (!semester) return;
    try {
      const courses = await apiJson(`/api/courses/${semester}`);
      updateEntry(entry.id, {
        courses,
        loadingCourses: false,
        courseMessage: courses.length ? "" : "No courses found for this semester",
      });
    } catch {
      updateEntry(entry.id, { courses: [], loadingCourses: false, courseMessage: "Error loading courses" });
    }
  }

  function changeCourse(entry, courseId) {
    const course = entry.courses.find((c) => c.course_id === courseId);
    updateEntry(entry.id, {
      selectedCourseId: courseId,
      courseName: course?.courseName || "",
      courseCode: course?.courseCode || "",
    });
  }

  async function submitAllocation(event) {
    event.preventDefault();
    if (entries.length === 0) {
      await showAlert("Please add at least one course entry.", { type: "warning", title: "Missing Fields" });
      return;
    }
    for (const [index, entry] of entries.entries()) {
      if (index > 0 && !entry.examName.trim()) {
        await showAlert("Please enter an exam name for each added course entry.", {
          type: "warning",
          title: "Missing Fields",
        });
        return;
      }
      if (!entry.semester) {
        await showAlert("Please select a semester for each course entry.", {
          type: "warning",
          title: "Missing Fields",
        });
        return;
      }
      if (!entry.courseName) {
        await showAlert("Please select a course from the dropdown for each entry.", {
          type: "warning",
          title: "Missing Fields",
        });
        return;
      }
    }

    setLoading(true);
    setOutputVisible(false);
    try {
      const data = await apiJson("/api/allocate", jsonOptions("POST", {
        examName: examName.trim(),
        date,
        session,
        courses: entries.map((entry, index) => ({
          examName: index === 0 ? examName.trim() : entry.examName.trim(),
          courseName: entry.courseName.trim(),
          courseCode: entry.courseCode.trim(),
          semester: entry.semester,
        })),
        ...(editingAllocationId ? { replaceId: editingAllocationId } : {}),
      }));
      setEditingAllocationId(null);
      setOutput({
        data,
        allocationId: data.allocationId,
        examName: examName.trim(),
        date,
        session,
        version: Date.now(),
      });
      setOutputVisible(true);
    } catch (err) {
      await showAlert("Allocation failed: " + err.message, { type: "error", title: "Allocation Failed" });
    } finally {
      setLoading(false);
    }
  }

  function editCurrentAllocation() {
    if (!output?.allocationId) return;
    setEditingAllocationId(output.allocationId);
    setOutputVisible(false);
    formRef.current?.scrollIntoView({ behavior: "smooth" });
  }

  const data = output?.data;

  return (
    <div className={`page-content ${active ? "active" : ""}`}>
      <div className="page-header">
        <h2>New Seating Arrangement</h2>
        <p>Select semester and course — student data is loaded automatically from the database</p>
      </div>

      <form ref={formRef} className="form-card" onSubmit={submitAllocation}>
        <div className="form-section">
          <h3 className="section-title">① Exam Details</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Exam Name</label>
              <input type="text" placeholder="e.g. CIE-II/I" required value={examName} onChange={(e) => setExamName(e.target.value)} />
            </div>
            <div className="form-group">
              <label>Date</label>
              <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="form-group">
              <label>Session</label>
              <select required value={session} onChange={(e) => setSession(e.target.value)}>
                <option value="">Select...</option>
                <option value="Morning">Morning</option>
                <option value="Afternoon">Afternoon</option>
              </select>
            </div>
          </div>
        </div>

        <div className="form-section">
          <h3 className="section-title">② Course Details</h3>
          <div>
            {entries.map((entry, index) => (
              <div className="course-entry" key={entry.id}>
                {index > 0 && (
                  <>
                    <div className="course-entry-header">
                      <span>Course {index + 1}</span>
                      <button
                        type="button"
                        className="btn-remove-course"
                        onClick={() => setEntries((current) => current.filter((item) => item.id !== entry.id))}
                      >
                        ✕
                      </button>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Exam Name</label>
                        <input
                          type="text"
                          placeholder="e.g. CIE-III"
                          value={entry.examName}
                          onChange={(e) => updateEntry(entry.id, { examName: e.target.value })}
                        />
                      </div>
                    </div>
                  </>
                )}
                <div className="form-row">
                  <div className="form-group">
                    <label>Semester</label>
                    <select className="course-semester" value={entry.semester} onChange={(e) => changeSemester(entry, e.target.value)}>
                      <option value="">Select Semester...</option>
                      {SEMESTERS.map((sem) => <option value={sem} key={sem}>{sem}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Course</label>
                    <select
                      className="course-select"
                      disabled={!entry.semester || entry.loadingCourses || entry.courses.length === 0}
                      value={entry.selectedCourseId}
                      onChange={(e) => changeCourse(entry, e.target.value)}
                    >
                      <option value="">
                        {!entry.semester
                          ? "Select semester first..."
                          : entry.loadingCourses
                            ? "Loading..."
                            : entry.courseMessage || "Select course..."}
                      </option>
                      {entry.courses.map((course) => (
                        <option value={course.course_id} key={course.course_id}>
                          {course.courseName} ({course.courseCode})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <button type="button" className="btn-add-course" onClick={() => setEntries((current) => [...current, blankEntry(nextEntryId++)])}>
            + Add Another Course
          </button>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn-primary" disabled={loading}>
            {editingAllocationId ? (
              <><Icon name="refresh" /> Re-generate Seating Arrangement</>
            ) : (
              <><Icon name="target" size={16} style={{ verticalAlign: "-3px", marginRight: "6px" }} /> Generate Seating Arrangement</>
            )}
          </button>
        </div>
      </form>

      {loading && (
        <div className="loading">
          <div className="skeleton-container">
            <div className="skeleton-header"></div>
            <div className="skeleton-row"></div>
            <div className="skeleton-row short"></div>
            <div className="skeleton-row"></div>
            <div className="skeleton-row short"></div>
            <div className="skeleton-row"></div>
            <div className="skeleton-table">
              {Array.from({ length: 6 }, (_, i) => <div className="skeleton-cell" key={i}></div>)}
            </div>
          </div>
          <p className="loading-text">Allocating seats... please wait</p>
        </div>
      )}

      {output && outputVisible && data && (
        <div ref={outputRef} className="output-section">
          <div className="page-header" style={{ marginTop: "2rem" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
              <div>
                <h2>Output Preview</h2>
                <p>{output.examName} · {output.date} · {output.session}</p>
              </div>
              <button className="btn-outline" onClick={editCurrentAllocation}>
                <Icon name="pen" /> Edit / Re-generate
              </button>
            </div>
          </div>

          {data.unseatedTotal > 0 && (
            <div className="unseated-banner">
              <div className="unseated-title">
                Warning — {data.unseatedTotal} student{data.unseatedTotal === 1 ? "" : "s"} could not be seated, the rooms ran out.
              </div>
              {(data.unseated || []).map((group) => (
                <div key={group.semester}>
                  <strong>Sem {group.semester} — {group.students.length} unseated:</strong>{" "}
                  <span className="usn-code">{group.students.map((s) => s.usn).join(", ")}</span>
                </div>
              ))}
              <div className="unseated-hint">Add more rooms (or enable more) and re-generate to seat them.</div>
            </div>
          )}

          <div className="pdf-actions">
            <button className="btn-pdf" onClick={() => openPdfPreview(`/api/pdf/notice/${output.allocationId}`, "Notice Board PDF")}>
              <Icon name="fileText" /> Notice Board PDF
            </button>
            <button className="btn-pdf" onClick={() => openPdfPreview(`/api/pdf/seating/${output.allocationId}`, "Seating Layout PDF")}>
              <Icon name="building" /> Seating Layout PDF
            </button>
            <button className="btn-pdf" onClick={() => openPdfPreview(`/api/pdf/attendance/${output.allocationId}`, "Attendance Sheet PDF")}>
              <Icon name="clipboard" /> Attendance Sheet PDF
            </button>
          </div>

          <div className="output-tabs">
            <button className={`tab-btn ${tab === "notice" ? "active" : ""}`} onClick={() => setTab("notice")}>Notice Board</button>
            <button className={`tab-btn ${tab === "seating" ? "active" : ""}`} onClick={() => setTab("seating")}>Seating Layout</button>
            <button className={`tab-btn ${tab === "attendance" ? "active" : ""}`} onClick={() => setTab("attendance")}>Attendance</button>
          </div>

          <div className={`tab-content ${tab === "notice" ? "active" : ""}`}>
            {!data.summary?.length ? (
              <p className="empty-state">No data.</p>
            ) : (
              <div className="table-card">
                <table className="data-table">
                  <thead><tr><th>Room No</th><th>Semesters</th><th>USN Ranges</th><th>Student Count</th></tr></thead>
                  <tbody>
                    {data.summary.map((room) => (
                      <tr key={room.roomNo}>
                        <td><strong>{room.roomNo}</strong></td>
                        <td>{room.semesters.join(", ")}</td>
                        <td>{room.usnRanges.map((range, i) => <span key={i}>{range}{i < room.usnRanges.length - 1 && <br />}</span>)}</td>
                        <td><strong>{room.studentCount}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className={`tab-content ${tab === "seating" ? "active" : ""}`}>
            {(data.rooms || []).map((room) => {
              const groupedRows = groupBy(room.seating, (bench) => bench.row || 1);
              return (
                <div className="room-block" key={room.roomNo}>
                  <div className="room-block-header"><Icon name="building" /> Room {room.roomNo}</div>
                  <div className="room-layout">
                    {Object.keys(groupedRows).map((rowNum) => (
                      <div className="room-row" key={rowNum}>
                        <div className="row-title">ROW-{rowNum}</div>
                        <table className="data-table seating-table">
                          <thead><tr><th>Bench</th><th>LEFT</th><th>MIDDLE</th><th>RIGHT</th></tr></thead>
                          <tbody>
                            {groupedRows[rowNum].map((bench) => (
                              <tr key={bench.bench}>
                                <td>Bench-{bench.bench}</td>
                                <td><Seat student={bench.left} /></td>
                                <td><Seat student={bench.middle} /></td>
                                <td><Seat student={bench.right} /></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className={`tab-content ${tab === "attendance" ? "active" : ""}`}>
            {!data.attendanceByRoom?.length ? (
              <p className="empty-state">No data.</p>
            ) : (
              data.attendanceByRoom.map((room) => {
                const semGroups = groupBy(room.students, (s) => s.semester || "Unknown");
                return (
                  <div className="room-block" style={{ marginBottom: "24px" }} key={room.roomNo}>
                    <div className="room-block-header">
                      <Icon name="pen" /> Attendance — Room: {room.roomNo} ({room.students.length} students)
                    </div>
                    {Object.keys(semGroups).sort().map((sem) => (
                      <div className="attendance-sem-section" key={sem}>
                        <div className="attendance-sem-label">Semester {sem} ({semGroups[sem].length} students)</div>
                        <table className="data-table">
                          <thead><tr><th>S.No</th><th>USN</th><th>Name</th><th>Semester</th><th>Signature</th></tr></thead>
                          <tbody>
                            {semGroups[sem].map((student, idx) => (
                              <tr key={student.usn}>
                                <td>{idx + 1}</td>
                                <td className="usn-code">{student.usn}</td>
                                <td>{student.name}</td>
                                <td>Sem {sem}</td>
                                <td style={{ border: "1px solid var(--border-strong)", minWidth: "100px", height: "28px" }}></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ))}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
