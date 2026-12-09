import { useCallback, useEffect, useState } from "react";
import { apiJson } from "../api.js";
import { useDialog } from "../components/Dialog.jsx";
import { SkeletonCards } from "../components/Skeleton.jsx";
import Icon from "../icons.jsx";

export default function History({ active, openPdfPreview }) {
  const { showAlert, showConfirm } = useDialog();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      setHistory(await apiJson("/api/history"));
    } catch (err) {
      console.error("History load error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (active) loadHistory();
  }, [active, loadHistory]);

  async function deleteAllocation(id) {
    const confirmed = await showConfirm("Are you sure you want to remove this allocation? This cannot be undone.", {
      title: "Remove Allocation",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!confirmed) return;
    try {
      await apiJson(`/api/history/${id}`, { method: "DELETE" });
      loadHistory();
    } catch (err) {
      await showAlert("Error deleting allocation: " + err.message, { type: "error", title: "Error" });
    }
  }

  return (
    <div className={`page-content ${active ? "active" : ""}`}>
      <div className="page-header">
        <h2>Allocation History</h2>
        <p>Browse, preview, and download past seating arrangements</p>
      </div>

      <div className="history-grid">
        {loading ? (
          <SkeletonCards />
        ) : history.length === 0 ? (
          <p className="empty-state">No history found.</p>
        ) : (
          history.map((h) => {
            const courseInfo = h.courses?.length
              ? h.courses.map((c) => `${c.courseName} (${c.courseCode})`).join(", ")
              : "";
            return (
              <div className="history-card" key={h.exam_id}>
                <h4>{h.examName}</h4>
                <div className="meta"><Icon name="calendar" /> {h.date} &nbsp;·&nbsp; {h.session}</div>
                <div className="meta"><Icon name="clock" /> {new Date(h.createdAt).toLocaleString()}</div>
                {courseInfo && <div className="meta"><Icon name="book" /> {courseInfo}</div>}
                <div className="rooms-count">
                  <Icon name="building" /> {h.summary.length} room(s) &nbsp;|&nbsp;{" "}
                  {h.summary.reduce((s, r) => s + r.studentCount, 0)} students
                </div>
                <div className="history-pdf-btns">
                  {h.courses?.length ? (
                    h.courses.map((c, idx) => (
                      <button
                        className="btn-pdf-small"
                        key={`${c.courseCode}-${idx}`}
                        onClick={() => openPdfPreview(`/api/pdf/absent-report/${h.exam_id}/course/${idx}`, `${c.courseName} — Absent Report`)}
                      >
                        <Icon name="file" /> {c.courseName}
                      </button>
                    ))
                  ) : (
                    <button
                      className="btn-pdf-small"
                      onClick={() => openPdfPreview(`/api/pdf/absent-report/${h.exam_id}`, "Absentees Report")}
                    >
                      <Icon name="file" /> Absentees Report
                    </button>
                  )}
                  <button className="btn-delete-history" onClick={() => deleteAllocation(h.exam_id)}>
                    <Icon name="trash" /> Remove
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
