import { useEffect, useState } from "react";
import { apiJson } from "../api.js";
import { SkeletonStats } from "../components/Skeleton.jsx";

export default function Dashboard({ active, showPage, viewHistoryAlloc }) {
  const [rooms, setRooms] = useState(null);
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    setLoading(true);
    Promise.all([apiJson("/api/rooms"), apiJson("/api/history")])
      .then(([roomsData, historyData]) => {
        if (cancelled) return;
        setRooms(roomsData);
        setHistory(historyData);
      })
      .catch((err) => console.error("Dashboard load error:", err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [active]);

  return (
    <div className={`page-content ${active ? "active" : ""}`}>
      <div className="page-header">
        <h2>Dashboard</h2>
        <p>Overview of your examination seating system</p>
      </div>

      <div className="stats-grid">
        {loading || !rooms || !history ? (
          <SkeletonStats />
        ) : (
          <>
            <div className="stat-card">
              <div className="stat-icon">▣</div>
              <div className="stat-value">{rooms.length || 0}</div>
              <div className="stat-label">Total Rooms</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">⬡</div>
              <div className="stat-value">{rooms.filter((r) => r.enabled).length || 0}</div>
              <div className="stat-label">Enabled Rooms</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">◷</div>
              <div className="stat-value">{history.length || 0}</div>
              <div className="stat-label">Past Allocations</div>
            </div>
          </>
        )}
      </div>

      <div className="dash-actions">
        <button className="btn-primary" onClick={() => showPage("create")}>
          + Create New Arrangement
        </button>
        <button className="btn-outline" onClick={() => showPage("history")}>
          View History
        </button>
      </div>

      <div className="recent-section">
        <h3>Recent Allocations</h3>
        <div className="recent-list">
          {!history || history.length === 0 ? (
            <p className="empty-state">No allocations yet. Create your first one!</p>
          ) : (
            history.slice(0, 2).map((h) => (
              <div className="recent-item" key={h.exam_id} onClick={() => viewHistoryAlloc(h.exam_id)}>
                <div>
                  <div className="recent-item-name">{h.examName}</div>
                  <div className="recent-item-meta">{h.date} · {h.session}</div>
                </div>
                <span className="recent-item-badge">{h.summary.length} rooms</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
