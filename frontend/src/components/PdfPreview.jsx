import Icon from "../icons.jsx";

export default function PdfPreview({ pdf, onClose }) {
  if (!pdf) return null;

  return (
    <div
      className="modal-overlay"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="pdf-modal">
        <div className="pdf-modal-header">
          <h3>{pdf.title || "PDF Preview"}</h3>
          <button className="btn-outline" onClick={onClose} style={{ padding: "6px 14px", fontSize: "13px" }}>
            ✕ Close
          </button>
        </div>
        {pdf.isMobile ? (
          <div className="pdf-mobile-panel" style={{ display: "flex" }}>
            <div className="pdf-mobile-icon">
              <Icon name="file" size={40} strokeWidth={1.5} style={{ color: "var(--accent)" }} />
            </div>
            <p className="pdf-mobile-name">{pdf.title || "PDF Document"}</p>
            <p className="pdf-mobile-hint">Tap Open to view — use your browser's back button to return</p>
            <button
              className="btn-primary pdf-mobile-open-btn"
              onClick={() => {
                const url = pdf.blobUrl;
                onClose();
                window.location.href = url;
              }}
            >
              Open PDF
            </button>
            <a
              href={pdf.blobUrl}
              download={pdf.fileName}
              className="btn-outline"
              style={{ marginTop: "10px", justifyContent: "center", textDecoration: "none" }}
            >
              <Icon name="download" /> Download
            </a>
          </div>
        ) : (
          <iframe className="pdf-iframe" src={pdf.blobUrl} title={pdf.title || "PDF Preview"} />
        )}
      </div>
    </div>
  );
}
