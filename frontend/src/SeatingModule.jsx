import { useRef, useState } from "react";
import { apiJson, apiUrl } from "./api.js";
import { DialogProvider, useDialog } from "./components/Dialog.jsx";
import PdfPreview from "./components/PdfPreview.jsx";
import Icon from "./icons.jsx";
import Attendance from "./pages/Attendance.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import History from "./pages/History.jsx";
import NewArrangement from "./pages/NewArrangement.jsx";
import Reports from "./pages/Reports.jsx";
import Rooms from "./pages/Rooms.jsx";
import InvigilatorsPage from "./features/invigilators/InvigilatorsPage.jsx";
import StudentSeatPage from "./features/student-seat/StudentSeatPage.jsx";

const NAV = [
  { page: "dashboard", label: "Dashboard", icon: "building" },
  { page: "create", label: "New Arrangement", icon: "plusCircle" },
  { page: "attendance", label: "Attendance", icon: "clipboard" },
  { page: "reports", label: "Reports", icon: "chart" },
  { page: "history", label: "History", icon: "history" },
  { page: "rooms", label: "Rooms", icon: "home" },
  { page: "invigilators", label: "Invigilators", icon: "clipboard" },
  { page: "find-seat", label: "Find My Seat", icon: "search" },
];

function pdfErrorDetails(serverMessage) {
  if (!serverMessage) {
    return { title: "Couldn't open PDF", message: "Couldn't open this PDF. Please try again.", type: "error" };
  }
  if (/No attendance data saved/.test(serverMessage)) {
    return {
      title: "Attendance not marked",
      message: "No attendance has been marked for this exam yet. Mark the attendance first, then open the report.",
      type: "warning",
    };
  }
  if (/Allocation not found/.test(serverMessage)) {
    return {
      title: "Couldn't open PDF",
      message: "This seating arrangement no longer exists. It may have been deleted or replaced.",
      type: "error",
    };
  }
  return { title: "Couldn't open PDF", message: serverMessage, type: "error" };
}

function ModuleShell() {
  const { showAlert } = useDialog();
  const [page, setPage] = useState("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [output, setOutput] = useState(null);
  const [outputVisible, setOutputVisible] = useState(false);
  const [editingAllocationId, setEditingAllocationId] = useState(null);
  const [pdf, setPdf] = useState(null);
  const pdfBlobUrlRef = useRef(null);

  function showPage(nextPage) {
    setPage(nextPage);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function viewHistoryAlloc(id) {
    try {
      const data = await apiJson(`/api/history/${id}`);
      setEditingAllocationId(null);
      setOutput({
        data: {
          summary: data.summary,
          rooms: data.rooms,
          attendanceByRoom: data.attendanceByRoom,
          allocationId: id,
        },
        allocationId: id,
        examName: data.examName,
        date: data.date,
        session: data.session,
        version: Date.now(),
      });
      setOutputVisible(true);
      showPage("create");
    } catch (err) {
      await showAlert("Could not load allocation: " + err.message, { type: "error", title: "Error" });
    }
  }

  async function openPdfPreview(path, title) {
    let res;
    try {
      res = await fetch(apiUrl(path));
    } catch {
      await showAlert("Couldn't reach the server. Check your connection and try again.", {
        type: "error",
        title: "Couldn't open PDF",
      });
      return;
    }
    if (!res.ok) {
      let serverMessage = "";
      try {
        const body = await res.json();
        serverMessage = body?.error || "";
      } catch {
        serverMessage = "";
      }
      const details = pdfErrorDetails(serverMessage);
      await showAlert(details.message, { type: details.type, title: details.title });
      return;
    }

    const blob = await res.blob();
    if (pdfBlobUrlRef.current) URL.revokeObjectURL(pdfBlobUrlRef.current);
    const blobUrl = URL.createObjectURL(blob);
    pdfBlobUrlRef.current = blobUrl;

    let fileName = `${title || "document"}.pdf`;
    const disposition = res.headers.get("content-disposition") || "";
    const fileMatch = disposition.match(/filename="?([^";]+)"?/);
    if (fileMatch) fileName = fileMatch[1];

    setPdf({
      title,
      blobUrl,
      fileName,
      isMobile: /Android|iPhone|iPad|iPod/i.test(navigator.userAgent),
    });
  }

  return (
    <div id="app">
      <aside className={`sidebar ${mobileMenuOpen ? "open" : ""}`}>
        <div className="sidebar-brand">
          <div>
            <div className="brand-name">AIML</div>
            <div className="brand-sub">Seat Allotment</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {NAV.map((item) => (
            <button
              key={item.page}
              className={`nav-item ${page === item.page ? "active" : ""}`}
              onClick={() => showPage(item.page)}
            >
              <span className="nav-icon"><Icon name={item.icon} size={20} /></span> {item.label}
            </button>
          ))}
        </nav>
      </aside>

      <button className="mobile-menu-btn" onClick={() => setMobileMenuOpen((open) => !open)}>☰</button>
      <div
        className={`mobile-overlay ${mobileMenuOpen ? "" : "hidden"}`}
        onClick={() => setMobileMenuOpen(false)}
      ></div>

      <nav className="mobile-bottom-nav">
        {NAV.filter((item) => ["dashboard", "attendance", "reports"].includes(item.page)).map((item) => (
          <button
            key={item.page}
            className={`mob-nav-item ${page === item.page ? "active" : ""}`}
            onClick={() => showPage(item.page)}
          >
            <span className="mob-nav-icon"><Icon name={item.icon} size={22} /></span>
            <span className="mob-nav-label">{item.label}</span>
          </button>
        ))}
      </nav>

      <main className="main-content">
        <Dashboard active={page === "dashboard"} showPage={showPage} viewHistoryAlloc={viewHistoryAlloc} />
        <NewArrangement
          active={page === "create"}
          output={output}
          outputVisible={outputVisible}
          setOutput={setOutput}
          setOutputVisible={setOutputVisible}
          editingAllocationId={editingAllocationId}
          setEditingAllocationId={setEditingAllocationId}
          openPdfPreview={openPdfPreview}
        />
        <Attendance active={page === "attendance"} />
        <Reports active={page === "reports"} openPdfPreview={openPdfPreview} />
        <History active={page === "history"} openPdfPreview={openPdfPreview} />
        <Rooms active={page === "rooms"} />
        <InvigilatorsPage active={page === "invigilators"} openPdfPreview={openPdfPreview} />
        <StudentSeatPage active={page === "find-seat"} />
      </main>

      <PdfPreview pdf={pdf} onClose={() => setPdf(null)} />
    </div>
  );
}

export default function SeatingModule() {
  return (
    <DialogProvider>
      <ModuleShell />
    </DialogProvider>
  );
}
