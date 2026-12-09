export function SkeletonStats() {
  return Array.from({ length: 3 }, (_, i) => (
    <div className="skeleton-stat-card" key={i}>
      <div className="skeleton-icon"></div>
      <div className="skeleton-value"></div>
      <div className="skeleton-label"></div>
    </div>
  ));
}

export function SkeletonCards() {
  return Array.from({ length: 3 }, (_, i) => (
    <div className="skeleton-card" key={i}>
      <div className="skeleton-card-title"></div>
      <div className="skeleton-card-meta" style={{ width: "55%", marginTop: "8px" }}></div>
      <div className="skeleton-card-meta" style={{ width: "45%", marginTop: "6px" }}></div>
      <div className="skeleton-card-meta" style={{ width: "65%", marginTop: "6px" }}></div>
      <div className="skeleton-card-footer"></div>
    </div>
  ));
}

export function SkeletonTableRows({ rows = 4 }) {
  return (
    <tr>
      <td colSpan="5" style={{ padding: 0, border: "none" }}>
        {Array.from({ length: rows }, (_, i) => (
          <div className="skeleton-table-row" key={i}>
            <div className="skeleton-table-cell"></div>
            <div className="skeleton-table-cell"></div>
            <div className="skeleton-table-cell"></div>
            <div className="skeleton-table-cell"></div>
            <div className="skeleton-table-cell"></div>
          </div>
        ))}
      </td>
    </tr>
  );
}
