// ============================================================
// AIML Seat Allotment System — script.js
// Frontend Logic: Navigation, Rooms, Allocation, History, Attendance, Reports
// ============================================================

// --- Backend base URL ---
// Change this if your backend runs on a different port/domain
const API = ""; // empty = same origin (works when backend serves frontend)

// --- Global state ---
let currentAllocationId = null; // ID of latest allocation (for PDF buttons)

// ============================================================
// CUSTOM DIALOG — replaces browser alert() and confirm()
// ============================================================

function showAlert(message, options = {}) {
  return new Promise((resolve) => {
    const { title = "Notice", icon, type = "info" } = options;
    const icons = { info: "ℹ️", success: "✅", warning: "⚠️", error: "❌" };
    _showDialog({
      icon: icon || icons[type],
      title,
      message,
      buttons: [{ label: "OK", primary: true, value: true }],
      resolve,
    });
  });
}

function showConfirm(message, options = {}) {
  return new Promise((resolve) => {
    const {
      title = "Confirm",
      icon = "⚠️",
      confirmLabel = "Confirm",
      cancelLabel = "Cancel",
      danger = false,
    } = options;
    _showDialog({
      icon,
      title,
      message,
      buttons: [
        { label: cancelLabel, primary: false, value: false },
        { label: confirmLabel, primary: true, danger, value: true },
      ],
      resolve,
    });
  });
}

function _showDialog({ icon, title, message, buttons, resolve }) {
  document.getElementById("custom-dialog-icon").textContent = icon;
  document.getElementById("custom-dialog-title").textContent = title;
  document.getElementById("custom-dialog-message").textContent = message;
  const actionsEl = document.getElementById("custom-dialog-actions");
  actionsEl.innerHTML = "";
  buttons.forEach((btn) => {
    const el = document.createElement("button");
    el.textContent = btn.label;
    el.className = btn.primary ? (btn.danger ? "btn-danger-solid" : "btn-primary") : "btn-outline";
    el.style.minWidth = "90px";
    el.onclick = () => {
      document.getElementById("custom-dialog").classList.add("hidden");
      resolve(btn.value);
    };
    actionsEl.appendChild(el);
  });
  document.getElementById("custom-dialog").classList.remove("hidden");
}

// ============================================================
// ICON CONSTANTS — minimalistic SVG line icons (16px, currentColor)
// ============================================================
const ICONS = {
  calendar:  `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-2px;flex-shrink:0;"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
  clock:     `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-2px;flex-shrink:0;"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  book:      `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-2px;flex-shrink:0;"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
  building:  `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-2px;flex-shrink:0;"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>`,
  file:      `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-2px;flex-shrink:0;"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`,
  trash:     `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-2px;flex-shrink:0;"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`,
  pen:       `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-2px;flex-shrink:0;"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`,
  grid:      `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-2px;flex-shrink:0;"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>`,
  lock:      `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-2px;flex-shrink:0;"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
  check:     `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-2px;flex-shrink:0;"><polyline points="20 6 9 17 4 12"/></svg>`,
  save:      `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-2px;flex-shrink:0;"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>`,
  refresh:   `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-2px;flex-shrink:0;"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>`,
};

// ============================================================
// SKELETON LOADING — Reusable skeleton renderer
// ============================================================

/**
 * Show skeleton loading animation in a container.
 * @param {string} containerId - The ID of the container element
 * @param {string} type - Type of skeleton: 'stats', 'table', 'cards', 'list'
 */
function showSkeleton(containerId, type) {
  const container = document.getElementById(containerId);
  if (!container) return;

  let html = '';

  switch (type) {
    case 'stats':
      html = Array(3).fill('').map(() => `
          <div class="skeleton-stat-card">
            <div class="skeleton-icon"></div>
            <div class="skeleton-value"></div>
            <div class="skeleton-label"></div>
          </div>`).join('');
      break;

    case 'table':
      html = `<div class="table-card">
        <div style="padding:0;">
          <div class="skeleton-table-row" style="background:#f8fafc;">
            <div class="skeleton-table-cell"></div>
            <div class="skeleton-table-cell"></div>
            <div class="skeleton-table-cell"></div>
            <div class="skeleton-table-cell"></div>
            <div class="skeleton-table-cell"></div>
          </div>
          ${Array(5).fill('').map(() => `
            <div class="skeleton-table-row">
              <div class="skeleton-table-cell"></div>
              <div class="skeleton-table-cell"></div>
              <div class="skeleton-table-cell"></div>
              <div class="skeleton-table-cell"></div>
              <div class="skeleton-table-cell"></div>
            </div>`).join('')}
        </div>
      </div>`;
      break;

    case 'cards':
      html = Array(3).fill('').map(() => `
          <div class="skeleton-card">
            <div class="skeleton-card-title"></div>
            <div class="skeleton-card-meta" style="width:55%;margin-top:8px;"></div>
            <div class="skeleton-card-meta" style="width:45%;margin-top:6px;"></div>
            <div class="skeleton-card-meta" style="width:65%;margin-top:6px;"></div>
            <div class="skeleton-card-footer"></div>
          </div>`).join('');
      break;

    case 'list':
      html = Array(4).fill('').map(() => `
        <div class="skeleton-list-item">
          <div class="skeleton-list-icon"></div>
          <div class="skeleton-list-text">
            <div class="skeleton-list-title"></div>
            <div class="skeleton-list-sub"></div>
          </div>
        </div>`).join('');
      break;

    default:
      html = `<div class="skeleton-container">
        <div class="skeleton-header"></div>
        <div class="skeleton-row"></div>
        <div class="skeleton-row short"></div>
        <div class="skeleton-row"></div>
      </div>`;
  }

  container.innerHTML = html;
}

// ============================================================
// ON PAGE LOAD — open the raw module directly
// ============================================================
// Login and roles belong to the common department app shell. This module
// is shown only to the authorized staff member / examination coordinator.

window.addEventListener("DOMContentLoaded", () => {
  loadDashboard();
});

// ============================================================
// NAVIGATION — Switch between pages
// ============================================================

// Attach click events to sidebar nav buttons
document.querySelectorAll(".nav-item").forEach((btn) => {
  btn.addEventListener("click", () => {
    const page = btn.dataset.page;
    if (page) showPage(page);
  });
});

function showPage(pageName) {
  // Hide all pages
  document.querySelectorAll("#app .page-content").forEach((p) =>
    p.classList.remove("active")
  );
  // Deactivate all nav items
  document.querySelectorAll("#app .nav-item").forEach((b) =>
    b.classList.remove("active")
  );

  // Show the target page
  const pageEl = document.getElementById(`page-${pageName}`);
  if (pageEl) pageEl.classList.add("active");

  // Activate corresponding nav button
  const navBtn = document.querySelector(`.nav-item[data-page="${pageName}"]`);
  if (navBtn) navBtn.classList.add("active");

  // Sync mobile bottom nav active state
  document.querySelectorAll(".mob-nav-item").forEach((b) =>
    b.classList.remove("active")
  );
  const mobNavBtn = document.querySelector(`.mob-nav-item[data-page="${pageName}"]`);
  if (mobNavBtn) mobNavBtn.classList.add("active");

  // Close mobile menu if open
  const sidebar = document.querySelector(".sidebar");
  if (sidebar && sidebar.classList.contains("open")) {
    toggleMobileMenu();
  }

  // Load data for the page
  if (pageName === "dashboard") loadDashboard();
  if (pageName === "rooms") loadRooms();
  if (pageName === "history") loadHistory();
  if (pageName === "attendance") loadAttendancePage();
  if (pageName === "reports") loadReportsPage();
}

// Mobile menu toggle
function toggleMobileMenu() {
  const sidebar = document.querySelector(".sidebar");
  const overlay = document.getElementById("mobile-overlay");
  sidebar.classList.toggle("open");
  overlay.classList.toggle("hidden");
}

// ============================================================
// DASHBOARD
// ============================================================

async function loadDashboard() {
  // Show skeleton loading for stats
  showSkeleton("stats-grid", "stats");

  try {
    // Fetch rooms and history in parallel
    const [roomsRes, historyRes] = await Promise.all([
      fetch(`${API}/api/rooms`),
      fetch(`${API}/api/history`),
    ]);

    const rooms = await roomsRes.json();
    const history = await historyRes.json();

    // Restore stat cards
    document.getElementById("stats-grid").innerHTML = `
      <div class="stat-card">
        <div class="stat-icon">▣</div>
        <div class="stat-value" id="stat-rooms">${rooms.length || 0}</div>
        <div class="stat-label">Total Rooms</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon">⬡</div>
        <div class="stat-value" id="stat-enabled">${rooms.filter((r) => r.enabled).length || 0}</div>
        <div class="stat-label">Enabled Rooms</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon">◷</div>
        <div class="stat-value" id="stat-allocs">${history.length || 0}</div>
        <div class="stat-label">Past Allocations</div>
      </div>
    `;

    // Recent allocations list (last 2)
    const recentList = document.getElementById("recent-list");
    if (!history || history.length === 0) {
      recentList.innerHTML =
        '<p class="empty-state">No allocations yet. Create your first one!</p>';
      return;
    }

    recentList.innerHTML = history
      .slice(0, 2)
      .map(
        (h) => `
      <div class="recent-item" onclick="viewHistoryAlloc('${h.exam_id}')">
        <div>
          <div class="recent-item-name">${h.examName}</div>
          <div class="recent-item-meta">${h.date} · ${h.session}</div>
        </div>
        <span class="recent-item-badge">${h.summary.length} rooms</span>
      </div>`
      )
      .join("");
  } catch (err) {
    console.error("Dashboard load error:", err);
  }
}

// ============================================================
// ROOM MANAGEMENT
// ============================================================

async function loadRooms() {
  // Show skeleton loading for table
  const tbody = document.getElementById("rooms-tbody");
  tbody.innerHTML = `
    <tr><td colspan="5" style="padding:0;border:none;">
      <div class="skeleton-table-row"><div class="skeleton-table-cell"></div><div class="skeleton-table-cell"></div><div class="skeleton-table-cell"></div><div class="skeleton-table-cell"></div><div class="skeleton-table-cell"></div></div>
      <div class="skeleton-table-row"><div class="skeleton-table-cell"></div><div class="skeleton-table-cell"></div><div class="skeleton-table-cell"></div><div class="skeleton-table-cell"></div><div class="skeleton-table-cell"></div></div>
      <div class="skeleton-table-row"><div class="skeleton-table-cell"></div><div class="skeleton-table-cell"></div><div class="skeleton-table-cell"></div><div class="skeleton-table-cell"></div><div class="skeleton-table-cell"></div></div>
      <div class="skeleton-table-row"><div class="skeleton-table-cell"></div><div class="skeleton-table-cell"></div><div class="skeleton-table-cell"></div><div class="skeleton-table-cell"></div><div class="skeleton-table-cell"></div></div>
    </td></tr>`;

  try {
    const res = await fetch(`${API}/api/rooms`);
    const rooms = await res.json();
    if (!res.ok) throw new Error(rooms.error || "Could not load rooms.");

    if (!rooms || rooms.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="5" class="empty-cell">No rooms added yet.</td></tr>';
      return;
    }

    tbody.innerHTML = rooms
      .map(
        (room) => `
      <tr>
        <td><strong>${room.roomNo}</strong></td>
        <td>${room.benches}</td>
        <td>${room.benches * 3}</td>
        <td>
          <span class="${room.enabled ? "badge-enabled" : "badge-disabled"}">
            ${room.enabled ? "Enabled" : "Disabled"}
          </span>
        </td>
        <td style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn-edit" onclick="openEditModal('${room.room_number}','${room.roomNo}',${room.benches},${room.enabled})">Edit</button>
          <button class="btn-toggle ${room.enabled ? "" : "disabled"}" onclick="toggleRoom('${room.room_number}', ${room.enabled}, '${room.roomNo}', ${room.benches})">
            ${room.enabled ? "Disable" : "Enable"}
          </button>
          <button class="btn-danger" onclick="deleteRoom('${room.room_number}')">Delete</button>
        </td>
      </tr>`
      )
      .join("");
  } catch (err) {
    console.error("Load rooms error:", err);
    tbody.innerHTML = `<tr><td colspan="5" class="empty-cell">Error: ${err.message}</td></tr>`;
  }
}

// Add a new room
async function addRoom() {
  const roomNo = document.getElementById("newRoomNo").value.trim();
  const benches = document.getElementById("newRoomBenches").value.trim();

  if (!roomNo || !benches) {
    await showAlert("Please enter both Room Number and Number of Benches.", { type: "warning", title: "Missing Fields" });
    return;
  }

  try {
    const res = await fetch(`${API}/api/rooms`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ roomNo, benches: Number(benches), enabled: true }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    // Clear inputs
    document.getElementById("newRoomNo").value = "";
    document.getElementById("newRoomBenches").value = "";

    // Refresh table
    loadRooms();
  } catch (err) {
    await showAlert("Error adding room: " + err.message, { type: "error", title: "Error" });
  }
}

// Open the edit modal
function openEditModal(id, roomNo, benches, enabled) {
  document.getElementById("edit-room-id").value = id;
  document.getElementById("edit-room-no").value = roomNo;
  document.getElementById("edit-room-benches").value = benches;
  document.getElementById("edit-room-enabled").value = String(enabled);
  document.getElementById("edit-modal").classList.remove("hidden");
}

// Close the edit modal
function closeModal() {
  document.getElementById("edit-modal").classList.add("hidden");
}

// Save edited room
async function saveRoom() {
  const id = document.getElementById("edit-room-id").value;
  const roomNo = document.getElementById("edit-room-no").value.trim();
  const benches = document.getElementById("edit-room-benches").value;
  const enabled = document.getElementById("edit-room-enabled").value === "true";

  try {
    const res = await fetch(`${API}/api/rooms/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ roomNo, benches: Number(benches), enabled }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    closeModal();
    loadRooms();
  } catch (err) {
    await showAlert("Error saving room: " + err.message, { type: "error", title: "Error" });
  }
}

// Quick toggle enable/disable
async function toggleRoom(id, currentEnabled, roomNo, benches) {
  try {
    await fetch(`${API}/api/rooms/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
        roomNo,
        benches: Number(benches),
        enabled: !currentEnabled,
      }),
    });
    loadRooms();
  } catch (err) {
    await showAlert("Error toggling room: " + err.message, { type: "error", title: "Error" });
  }
}

// Delete a room
async function deleteRoom(id) {
  if (!await showConfirm("Are you sure you want to delete this room?", { title: "Delete Room", confirmLabel: "Delete", danger: true })) return;
  try {
    await fetch(`${API}/api/rooms/${encodeURIComponent(id)}`, {
      method: "DELETE",
          });
    loadRooms();
  } catch (err) {
    await showAlert("Error deleting room: " + err.message, { type: "error", title: "Error" });
  }
}

// ============================================================
// COURSE ENTRIES
// ============================================================
// Course entries read students and courses from the common database.

let courseEntryCount = 1;

// Load courses from DB for a semester dropdown in a course entry
async function loadCoursesForEntry(semesterSelect) {
  const entry = semesterSelect.closest(".course-entry");
  const courseSelect = entry.querySelector(".course-select");
  const semester = semesterSelect.value;

  courseSelect.innerHTML = '<option value="">Loading...</option>';
  courseSelect.disabled = true;

  if (!semester) {
    courseSelect.innerHTML = '<option value="">Select semester first...</option>';
    return;
  }

  try {
    const res = await fetch(`${API}/api/courses/${semester}`);
    const courses = await res.json();

    if (!courses || courses.length === 0) {
      courseSelect.innerHTML = '<option value="">No courses found for this semester</option>';
      return;
    }

    courseSelect.innerHTML = '<option value="">Select course...</option>' +
      courses.map((c) => `<option value="${c.course_id}" data-name="${c.courseName}" data-code="${c.courseCode}">${c.courseName} (${c.courseCode})</option>`).join("");
    courseSelect.disabled = false;

    courseSelect.onchange = () => {
      const opt = courseSelect.options[courseSelect.selectedIndex];
      entry.querySelector(".course-name").value = opt.dataset.name || "";
      entry.querySelector(".course-code").value = opt.dataset.code || "";
    };
  } catch (err) {
    courseSelect.innerHTML = '<option value="">Error loading courses</option>';
  }
}

function buildCourseEntryHTML(idx) {
  return `
    <div class="course-entry-header">
      <span>Course ${idx + 1}</span>
      <button type="button" class="btn-remove-course" onclick="removeCourseEntry(this)">✕</button>
    </div>
    <!-- Exam name for this entry (added entries only; entry 1 uses the top-level Exam Name) -->
    <div class="form-row">
      <div class="form-group">
        <label>Exam Name</label>
        <input type="text" class="course-exam-name" placeholder="e.g. CIE-III" />
      </div>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>Semester</label>
        <select class="course-semester" onchange="loadCoursesForEntry(this)">
          <option value="">Select Semester...</option>
          <option value="I">I</option>
          <option value="II">II</option>
          <option value="III">III</option>
          <option value="IV">IV</option>
          <option value="V">V</option>
          <option value="VI">VI</option>
          <option value="VII">VII</option>
          <option value="VIII">VIII</option>
        </select>
      </div>
      <div class="form-group">
        <label>Course</label>
        <select class="course-select" disabled>
          <option value="">Select semester first...</option>
        </select>
      </div>
    </div>
    <input type="hidden" class="course-name" />
    <input type="hidden" class="course-code" />
  `;
}

function addCourseEntry() {
  const container = document.getElementById("course-entries");
  const idx = courseEntryCount++;
  const entry = document.createElement("div");
  entry.className = "course-entry";
  entry.dataset.index = idx;
  entry.innerHTML = buildCourseEntryHTML(idx);
  container.appendChild(entry);
}

function removeCourseEntry(btn) {
  btn.closest(".course-entry").remove();
}

// ============================================================
// ALLOCATION SUBMISSION
// ============================================================
let editingAllocationId = null; // Set when editing an existing allocation

async function submitAllocation(event) {
  event.preventDefault();

  const examName = document.getElementById("examName").value.trim();
  const date = document.getElementById("examDate").value;
  const session = document.getElementById("examSession").value;

  const courseEntries = document.querySelectorAll(".course-entry");
  if (courseEntries.length === 0) {
    await showAlert("Please add at least one course entry.", { type: "warning", title: "Missing Fields" });
    return;
  }

  // Validate each entry (students come from the database only)
  for (const entry of courseEntries) {
    // Added entries carry their own exam name; entry 1 uses the top-level Exam Name
    const examNameInput = entry.querySelector(".course-exam-name");
    if (examNameInput && !examNameInput.value.trim()) {
      await showAlert("Please enter an exam name for each added course entry.", { type: "warning", title: "Missing Fields" });
      return;
    }
    const semester = entry.querySelector(".course-semester").value;
    const courseName = entry.querySelector(".course-name").value;
    if (!semester) { await showAlert("Please select a semester for each course entry.", { type: "warning", title: "Missing Fields" }); return; }
    if (!courseName) { await showAlert("Please select a course from the dropdown for each entry.", { type: "warning", title: "Missing Fields" }); return; }
  }

  document.getElementById("loading").classList.remove("hidden");
  document.getElementById("allocate-btn").disabled = true;
  document.getElementById("output-section").classList.add("hidden");

  try {
    const courses = Array.from(courseEntries).map((entry) => {
      const examNameInput = entry.querySelector(".course-exam-name");
      return {
        examName: examNameInput ? examNameInput.value.trim() : examName,
        courseName: entry.querySelector(".course-name").value.trim(),
        courseCode: entry.querySelector(".course-code").value.trim(),
        semester: entry.querySelector(".course-semester").value,
      };
    });

    const res = await fetch(`${API}/api/allocate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        examName,
        date,
        session,
        courses,
        ...(editingAllocationId ? { replaceId: editingAllocationId } : {}),
      }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    currentAllocationId = data.allocationId;
    editingAllocationId = null;
    displayAllocationOutput(data, examName, date, session);
  } catch (err) {
    await showAlert("Allocation failed: " + err.message, { type: "error", title: "Allocation Failed" });
  } finally {
    document.getElementById("loading").classList.add("hidden");
    document.getElementById("allocate-btn").disabled = false;
  }
}

// Edit current allocation — scroll to form and pre-fill details
function editCurrentAllocation() {
  if (!currentAllocationId) return;

  // Set edit mode
  editingAllocationId = currentAllocationId;

  // Hide output, scroll to form
  document.getElementById("output-section").classList.add("hidden");

  // Scroll to form
  document.getElementById("create-form").scrollIntoView({ behavior: "smooth" });

  // Update button text to indicate edit mode
  document.getElementById("allocate-btn").innerHTML = `${ICONS.refresh} Re-generate Seating Arrangement`;
}

// ============================================================
// DISPLAY ALLOCATION RESULTS
// ============================================================

function displayAllocationOutput(data, examName, date, session) {
  const section = document.getElementById("output-section");
  section.classList.remove("hidden");

  document.getElementById("output-exam-label").textContent =
    `${examName} · ${date} · ${session}`;

  // Overflow warning (stage 5): students who did not fit the rooms.
  renderUnseatedBanner(data.unseated, data.unseatedTotal);

  // Set PDF download URLs
  setupPdfButtons(currentAllocationId);

  // Render each tab
  renderNoticeBoard(data.summary);
  renderSeatingLayout(data.rooms);
  renderAttendance(data.attendanceByRoom);

  // Activate first tab
  switchTab("notice");

  // Scroll to output
  section.scrollIntoView({ behavior: "smooth" });
}

// ---- Overflow warning (stage 5) ----
// Shows the students who could not be seated: the count, the per-group
// breakdown and their USNs. Hidden when everyone got a seat (and for
// older allocations, which carry no unseated data).
function renderUnseatedBanner(unseated, unseatedTotal) {
  const container = document.getElementById("unseated-banner");
  if (!container) return;
  if (!unseatedTotal || unseatedTotal === 0) {
    container.innerHTML = "";
    container.classList.add("hidden");
    return;
  }
  const groups = (unseated || [])
    .map((g) => {
      const usns = g.students.map((s) => s.usn).join(", ");
      return `<div><strong>Sem ${g.semester} &mdash; ${g.students.length} unseated:</strong> <span class="usn-code">${usns}</span></div>`;
    })
    .join("");
  container.innerHTML = `
    <div class="unseated-banner">
      <div class="unseated-title">Warning &mdash; ${unseatedTotal} student${unseatedTotal === 1 ? "" : "s"} could not be seated, the rooms ran out.</div>
      ${groups}
      <div class="unseated-hint">Add more rooms (or enable more) and re-generate to seat them.</div>
    </div>`;
  container.classList.remove("hidden");
}

// ---- Notice Board Tab ----
function renderNoticeBoard(summary) {
  const container = document.getElementById("notice-table-container");
  if (!summary || summary.length === 0) {
    container.innerHTML = '<p class="empty-state">No data.</p>';
    return;
  }

  container.innerHTML = `
    <div class="table-card">
      <table class="data-table">
        <thead>
          <tr>
            <th>Room No</th>
            <th>Semesters</th>
            <th>USN Ranges</th>
            <th>Student Count</th>
          </tr>
        </thead>
        <tbody>
          ${summary
            .map(
              (r) => `
            <tr>
              <td><strong>${r.roomNo}</strong></td>
              <td>${r.semesters.join(", ")}</td>
              <td>${r.usnRanges.join("<br/>")}</td>
              <td><strong>${r.studentCount}</strong></td>
            </tr>`
            )
            .join("")}
        </tbody>
      </table>
    </div>`;
}

// ---- Seating Layout Tab ----

function renderSeatingLayout(rooms) {
  console.log(document.getElementById("seating-container"));

const container = document.getElementById("seating-container");
  container.innerHTML = "";

  rooms.forEach((room) => {

    // =====================================================
    // GROUP BENCHES BY ROW
    // =====================================================

    const groupedRows = {};

    room.seating.forEach((bench) => {
      const row = bench.row || 1;
      if (!groupedRows[row]) groupedRows[row] = [];
      groupedRows[row].push(bench);
    });

    // =====================================================
    // ROOM BLOCK
    // =====================================================

    const roomHTML = `
      <div class="room-block">

        <div class="room-block-header">
          ${ICONS.building} Room ${room.roomNo}
        </div>

        <div class="room-layout">

          ${Object.keys(groupedRows)
            .map((rowNum) => {

              const benches = groupedRows[rowNum];

              return `
                <div class="room-row">

                  <div class="row-title">
                    ROW-${rowNum}
                  </div>

                  <table class="data-table seating-table">

                    <thead>
                      <tr>
                        <th>Bench</th>
                        <th>LEFT</th>
                        <th>MIDDLE</th>
                        <th>RIGHT</th>
                      </tr>
                    </thead>

                    <tbody>

                      ${benches
                        .map((bench) => {

                          const renderSeat = (s) => {

                            if (!s) {
                              return `
                                <div class="seat-empty">
                                  —
                                </div>
                              `;
                            }

                            return `
                              <div class="seat-cell">

                                <div class="${
                                  s.semester === "IV"
                                    ? "seat-a"
                                    : "seat-b"
                                }">

                                  ${s.usn}

                                </div>

                                <div>
                                  ${s.name}
                                </div>

                                <div class="usn-code">
                                  (${s.semester})
                                </div>

                              </div>
                            `;
                          };

                          return `
                            <tr>

                              <td>
                                Bench-${bench.bench}
                              </td>

                              <td>
                                ${renderSeat(bench.left)}
                              </td>

                              <td>
                                ${renderSeat(bench.middle)}
                              </td>

                              <td>
                                ${renderSeat(bench.right)}
                              </td>

                            </tr>
                          `;
                        })
                        .join("")}

                    </tbody>

                  </table>

                </div>
              `;
            })
            .join("")}

        </div>

      </div>
    `;

    container.innerHTML += roomHTML;
  });
}

// Format a single seat (student object or null)
function formatSeatCell(student) {
  if (!student) return '<span class="seat-empty">— empty —</span>';
  // Colour by semester (alternates A/B based on position)
  return `
    <div class="usn-code">${student.usn}</div>
    <div>${student.name}</div>
    <div style="font-size:11px;color:var(--text-muted);">Sem ${student.semester}</div>`;
}

// ---- Attendance Tab ----
function renderAttendance(attendanceByRoom) {
  const container = document.getElementById("attendance-container");
  if (!attendanceByRoom || attendanceByRoom.length === 0) {
    container.innerHTML = '<p class="empty-state">No data.</p>';
    return;
  }

  container.innerHTML = attendanceByRoom
    .map((room) => {
      // Group students by semester within this room
      const semGroups = {};
      for (const s of room.students) {
        const sem = s.semester || "Unknown";
        if (!semGroups[sem]) semGroups[sem] = [];
        semGroups[sem].push(s);
      }

      const semSections = Object.keys(semGroups)
        .sort()
        .map((sem) => {
          const students = semGroups[sem];
          const rows = students
            .map(
              (s, idx) => `
            <tr>
              <td>${idx + 1}</td>
              <td class="usn-code">${s.usn}</td>
              <td>${s.name}</td>
              <td>Sem ${sem}</td>
              <td style="border:1px solid var(--border-strong);min-width:100px;height:28px;"></td>
            </tr>`
            )
            .join("");

          return `
            <div class="attendance-sem-section">
              <div class="attendance-sem-label">Semester ${sem} (${students.length} students)</div>
              <table class="data-table">
                <thead>
                  <tr>
                    <th>S.No</th>
                    <th>USN</th>
                    <th>Name</th>
                    <th>Semester</th>
                    <th>Signature</th>
                  </tr>
                </thead>
                <tbody>${rows}</tbody>
              </table>
            </div>`;
        })
        .join("");

      return `
        <div class="room-block" style="margin-bottom:24px;">
          <div class="room-block-header">${ICONS.pen} Attendance — Room: ${room.roomNo} (${room.students.length} students)</div>
          ${semSections}
        </div>`;
    })
    .join("");
}

// ============================================================
// OUTPUT TABS
// ============================================================

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    switchTab(btn.dataset.tab);
  });
});

function switchTab(tabName) {
  // Deactivate all tabs
  document.querySelectorAll(".tab-btn").forEach((b) =>
    b.classList.remove("active")
  );
  document.querySelectorAll(".tab-content").forEach((c) =>
    c.classList.remove("active")
  );

  // Activate target tab
  document
    .querySelector(`.tab-btn[data-tab="${tabName}"]`)
    ?.classList.add("active");
  document.getElementById(`tab-${tabName}`)?.classList.add("active");
}

// ============================================================
// PDF DOWNLOAD BUTTONS
// ============================================================

function setupPdfButtons(allocId) {
  document.getElementById("btn-notice-pdf").onclick = () => {
    openPdfPreview(`${API}/api/pdf/notice/${allocId}`, "Notice Board PDF");
  };
  document.getElementById("btn-seating-pdf").onclick = () => {
    openPdfPreview(`${API}/api/pdf/seating/${allocId}`, "Seating Layout PDF");
  };
  document.getElementById("btn-attendance-pdf").onclick = () => {
    openPdfPreview(`${API}/api/pdf/attendance/${allocId}`, "Attendance Sheet PDF");
  };
}

// ============================================================
// PDF PREVIEW MODAL
// ============================================================

// Friendly wording for PDF errors, so a failed PDF shows a proper
// statement instead of raw JSON. The no-attendance case is the one
// faculty hit most: the report buttons exist before attendance is marked.
function pdfErrorDetails(serverMessage) {
  if (!serverMessage) {
    return { title: "Couldn't open PDF", message: "Couldn't open this PDF. Please try again.", type: "error" };
  }
  if (/No attendance data saved/.test(serverMessage)) {
    return { title: "Attendance not marked", message: "No attendance has been marked for this exam yet. Mark the attendance first, then open the report.", type: "warning" };
  }
  if (/Allocation not found/.test(serverMessage)) {
    return { title: "Couldn't open PDF", message: "This seating arrangement no longer exists. It may have been deleted or replaced.", type: "error" };
  }
  return { title: "Couldn't open PDF", message: serverMessage, type: "error" };
}

// Blob URL of the PDF currently shown in the preview modal. The previous
// one is released when the next PDF opens — never on close, because the
// mobile Open button navigates to the URL straight after closing.
let currentPdfBlobUrl = null;

async function openPdfPreview(url, title) {
  // Fetch the PDF first: if the server answers with an error (e.g. no
  // attendance marked yet), show a proper message and never open the
  // modal on raw JSON. Every PDF in the app opens through here, so this
  // one check covers all six PDF routes (notice, seating, attendance,
  // and the three absent-report variants).
  let res;
  try {
    res = await fetch(url);
  } catch (err) {
    await showAlert("Couldn't reach the server. Check your connection and try again.", { type: "error", title: "Couldn't open PDF" });
    return;
  }
  if (!res.ok) {
    let serverMessage = "";
    try {
      const body = await res.json();
      serverMessage = body && body.error ? body.error : "";
    } catch (e) { /* empty or non-JSON error body */ }
    const details = pdfErrorDetails(serverMessage);
    await showAlert(details.message, { type: details.type, title: details.title });
    return;
  }

  const blob = await res.blob();
  if (currentPdfBlobUrl) URL.revokeObjectURL(currentPdfBlobUrl);
  currentPdfBlobUrl = URL.createObjectURL(blob);
  const pdfUrl = currentPdfBlobUrl;
  // Keep the server's filename for the mobile download link.
  let fileName = `${title || "document"}.pdf`;
  const disposition = res.headers.get("content-disposition") || "";
  const fileMatch = disposition.match(/filename="?([^";]+)"?/);
  if (fileMatch) fileName = fileMatch[1];

  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  if (isMobile) {
    // On mobile, iframes can't render PDFs reliably.
    // Show a modal with a direct open/download button instead.
    const modal = document.getElementById("pdf-preview-modal");
    document.getElementById("pdf-preview-title").textContent = title || "PDF";
    document.getElementById("pdf-preview-iframe").src = "";

    // Replace iframe with a mobile-friendly download panel
    const iframe = document.getElementById("pdf-preview-iframe");
    iframe.style.display = "none";

    let mobilePanel = document.getElementById("pdf-mobile-panel");
    if (!mobilePanel) {
      mobilePanel = document.createElement("div");
      mobilePanel.id = "pdf-mobile-panel";
      mobilePanel.className = "pdf-mobile-panel";
      iframe.parentNode.insertBefore(mobilePanel, iframe);
    }
    mobilePanel.innerHTML = `
      <div class="pdf-mobile-icon">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="color:var(--accent)"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
      </div>
      <p class="pdf-mobile-name">${title || "PDF Document"}</p>
      <p class="pdf-mobile-hint">Tap Open to view — use your browser's back button to return</p>
      <button class="btn-primary pdf-mobile-open-btn" onclick="closePdfPreview(); window.location.href='${pdfUrl}';">
        Open PDF
      </button>
      <a href="${pdfUrl}" download="${fileName}" class="btn-outline" style="margin-top:10px;justify-content:center;text-decoration:none;">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-2px;"><polyline points="8 17 12 21 16 17"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.88 18.09A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.36"/></svg>
        Download
      </a>
    `;
    mobilePanel.style.display = "flex";
    modal.classList.remove("hidden");
  } else {
    // Desktop: use iframe preview as before
    const iframe = document.getElementById("pdf-preview-iframe");
    iframe.style.display = "";
    const mobilePanel = document.getElementById("pdf-mobile-panel");
    if (mobilePanel) mobilePanel.style.display = "none";

    document.getElementById("pdf-preview-title").textContent = title || "PDF Preview";
    iframe.src = pdfUrl;
    document.getElementById("pdf-preview-modal").classList.remove("hidden");
  }
}

function closePdfPreview(event) {
  if (event && event.target !== event.currentTarget) return;
  document.getElementById("pdf-preview-modal").classList.add("hidden");
  document.getElementById("pdf-preview-iframe").src = "";
  document.getElementById("pdf-preview-iframe").style.display = "";
  const mobilePanel = document.getElementById("pdf-mobile-panel");
  if (mobilePanel) mobilePanel.style.display = "none";
}

// ============================================================
// HISTORY PAGE
// ============================================================

async function loadHistory() {
  // Show skeleton loading for history cards
  const container = document.getElementById("history-list");
  showSkeleton("history-list", "cards");

  try {
    const res = await fetch(`${API}/api/history`);
    const history = await res.json();

    if (!history || history.length === 0) {
      container.innerHTML = '<p class="empty-state">No history found.</p>';
      return;
    }

    container.innerHTML = history
      .map(
        (h) => {
          const courseInfo = h.courses && h.courses.length > 0
            ? h.courses.map(c => `${c.courseName} (${c.courseCode})`).join(", ")
            : "";

          // Build per-course absent report buttons — use in-app modal, not new tab
          let absentButtons = "";
          if (h.courses && h.courses.length > 0) {
            absentButtons = h.courses.map((c, idx) =>
              `<button class="btn-pdf-small" onclick="openPdfPreview('${API}/api/pdf/absent-report/${h.exam_id}/course/${idx}', '${c.courseName.replace(/'/g,"\\'")} — Absent Report')">${ICONS.file} ${c.courseName}</button>`
            ).join("");
          } else {
            absentButtons = `<button class="btn-pdf-small" onclick="openPdfPreview('${API}/api/pdf/absent-report/${h.exam_id}', 'Absentees Report')">${ICONS.file} Absentees Report</button>`;
          }

          return `
      <div class="history-card">
        <h4>${h.examName}</h4>
        <div class="meta">${ICONS.calendar} ${h.date} &nbsp;·&nbsp; ${h.session}</div>
        <div class="meta">${ICONS.clock} ${new Date(h.createdAt).toLocaleString()}</div>
        ${courseInfo ? `<div class="meta">${ICONS.book} ${courseInfo}</div>` : ""}
        <div class="rooms-count">${ICONS.building} ${h.summary.length} room(s) &nbsp;|&nbsp; ${h.summary.reduce((s, r) => s + r.studentCount, 0)} students</div>
        <div class="history-pdf-btns">
          ${absentButtons}
          <button class="btn-delete-history" onclick="deleteAllocation('${h.exam_id}')">${ICONS.trash} Remove</button>
        </div>
      </div>`;
        }
      )
      .join("");
  } catch (err) {
    console.error("History load error:", err);
  }
}

// Delete an allocation from history
async function deleteAllocation(id) {
  if (!await showConfirm("Are you sure you want to remove this allocation? This cannot be undone.", { title: "Remove Allocation", confirmLabel: "Remove", danger: true })) return;
  try {
    const res = await fetch(`${API}/api/history/${id}`, {
      method: "DELETE",
          });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    loadHistory();
  } catch (err) {
    await showAlert("Error deleting allocation: " + err.message, { type: "error", title: "Error" });
  }
}

// View an allocation from history (navigate to output section)
async function viewHistoryAlloc(id) {
  try {
    const res = await fetch(`${API}/api/history/${id}`, {
          });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    currentAllocationId = id;

    showPage("create");

    displayAllocationOutput(
      {
        summary: data.summary,
        rooms: data.rooms,
        attendanceByRoom: data.attendanceByRoom,
        allocationId: id,
      },
      data.examName,
      data.date,
      data.session
    );
  } catch (err) {
    await showAlert("Could not load allocation: " + err.message, { type: "error", title: "Error" });
  }
}

// ============================================================
// ATTENDANCE PAGE
// ============================================================

let attSelectedAllocId = null;
let attSelectedRoomNo = null;
let attStudentData = []; // Current room's students with attendance state

async function loadAttendancePage() {
  // Show exam select, hide others
  document.getElementById("att-exam-select").classList.remove("hidden");
  document.getElementById("att-room-select").classList.add("hidden");
  document.getElementById("att-mark-section").classList.add("hidden");

  // Show skeleton loading for exam grid
  showSkeleton("att-exam-grid", "cards");

  try {
    const res = await fetch(`${API}/api/history`);
    const history = await res.json();
    const grid = document.getElementById("att-exam-grid");

    if (!history || history.length === 0) {
      grid.innerHTML = '<p class="empty-state">No allocations found. Create one first.</p>';
      return;
    }

    grid.innerHTML = history
      .map(
        (h) => {
          const courseInfo = h.courses && h.courses.length > 0
            ? h.courses.map(c => `${c.courseName} (${c.courseCode})`).join(", ")
            : "";
          const studentCount = h.summary ? h.summary.reduce((s, r) => s + r.studentCount, 0) : 0;
          return `
      <div class="history-card" onclick="attSelectExam('${h.exam_id}', '${h.examName}', '${h.date}', '${h.session}')" style="cursor:pointer;">
        <h4>${h.examName}</h4>
        <div class="meta">${ICONS.calendar} ${h.date} &nbsp;·&nbsp; ${h.session}</div>
        <div class="meta">${ICONS.clock} ${new Date(h.createdAt).toLocaleString()}</div>
        ${courseInfo ? `<div class="meta">${ICONS.book} ${courseInfo}</div>` : ""}
        <div class="rooms-count">${ICONS.building} ${h.summary ? h.summary.length : 0} room(s) &nbsp;|&nbsp; ${studentCount} students</div>
      </div>`;
        }
      )
      .join("");
  } catch (err) {
    console.error("Attendance page load error:", err);
  }
}

async function attSelectExam(allocId, examName, date, session) {
  attSelectedAllocId = allocId;

  document.getElementById("att-exam-select").classList.add("hidden");
  document.getElementById("att-room-select").classList.remove("hidden");
  document.getElementById("att-mark-section").classList.add("hidden");
  document.getElementById("att-selected-exam-title").textContent = `${examName} — ${date} (${session})`;

  try {
    const res = await fetch(`${API}/api/history/${allocId}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    const grid = document.getElementById("att-room-grid");
    if (!data.attendanceByRoom || data.attendanceByRoom.length === 0) {
      grid.innerHTML = '<p class="empty-state">No rooms found.</p>';
      return;
    }

    // Build room cards with status badges
    const attData = data.attendance || [];
    grid.innerHTML = data.attendanceByRoom
      .map(
        (room) => {
          const roomAtt = attData.find((a) => a.roomNo === room.roomNo);
          const status = roomAtt ? (roomAtt.status || "draft") : "";
          const badge = status === "finalized" ? `<span class="att-status-badge finalized">${ICONS.lock} Finalized</span>`
            : status === "saved" ? `<span class="att-status-badge saved">${ICONS.check} Saved</span>`
            : status === "draft" ? `<span class="att-status-badge draft">${ICONS.save} Draft</span>`
            : '<span class="att-status-badge new">— Not marked</span>';
          return `
      <div class="att-room-card" onclick="attSelectRoom('${allocId}', '${room.roomNo}')">
        <div class="att-room-icon">${ICONS.building}</div>
        <div class="att-room-name">${room.roomNo}</div>
        <div class="att-room-count">${room.students.length} students</div>
        ${badge}
      </div>`;
        }
      )
      .join("");
  } catch (err) {
    await showAlert("Error loading exam: " + err.message, { type: "error", title: "Error" });
  }
}

async function attSelectRoom(allocId, roomNo) {
  attSelectedRoomNo = roomNo;

  // Show mark section immediately with skeleton — never flash old data
  document.getElementById("att-room-select").classList.add("hidden");
  document.getElementById("att-mark-section").classList.remove("hidden");
  document.getElementById("att-room-title").textContent = `Room: ${roomNo}`;

  // Clear old data and show skeleton right away
  const studentListEl = document.getElementById("att-student-list");
  studentListEl.innerHTML = `
    <div style="padding:20px;">
      ${Array(6).fill('').map(() => `
        <div style="display:flex;gap:12px;align-items:center;padding:12px 0;border-bottom:1px solid var(--border);">
          <div class="skeleton-table-cell" style="width:32px;height:16px;border-radius:4px;flex-shrink:0;"></div>
          <div class="skeleton-table-cell" style="width:120px;height:16px;border-radius:4px;flex-shrink:0;"></div>
          <div class="skeleton-table-cell" style="flex:1;height:16px;border-radius:4px;"></div>
          <div class="skeleton-table-cell" style="width:40px;height:28px;border-radius:6px;flex-shrink:0;"></div>
        </div>`).join('')}
    </div>`;
  document.getElementById("att-action-buttons").classList.add("hidden");
  document.getElementById("att-finalized-badge").classList.add("hidden");

  try {
    const res = await fetch(`${API}/api/history/${allocId}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    const room = data.attendanceByRoom.find((r) => r.roomNo === roomNo);
    if (!room) {
      studentListEl.innerHTML = '<p class="empty-state">Room not found.</p>';
      return;
    }

    const savedAttendance = data.attendance || [];
    const savedRoom = savedAttendance.find((a) => a.roomNo === roomNo);
    const roomStatus = savedRoom ? (savedRoom.status || "draft") : "new";

    attStudentData = room.students.map((s) => {
      const saved = savedRoom ? savedRoom.students.find((ss) => ss.usn === s.usn) : null;
      return { ...s, present: saved ? saved.present : true };
    });

    renderAttendanceMarking();

    const actionBtns = document.getElementById("att-action-buttons");
    const finalizedBadge = document.getElementById("att-finalized-badge");

    if (roomStatus === "finalized") {
      actionBtns.classList.add("hidden");
      finalizedBadge.classList.remove("hidden");
      document.querySelectorAll('#att-student-list input[type="checkbox"]').forEach((cb) => {
        cb.disabled = true;
      });
    } else {
      actionBtns.classList.remove("hidden");
      finalizedBadge.classList.add("hidden");
    }
  } catch (err) {
    await showAlert("Error loading room: " + err.message, { type: "error", title: "Error" });
  }
}

function renderAttendanceMarking() {
  // Group by semester
  const semGroups = {};
  for (const s of attStudentData) {
    const sem = s.semester || "Unknown";
    if (!semGroups[sem]) semGroups[sem] = [];
    semGroups[sem].push(s);
  }

  const container = document.getElementById("att-student-list");
  container.innerHTML = Object.keys(semGroups)
    .sort()
    .map((sem) => {
      const students = semGroups[sem];
      const presentCount = students.filter((s) => s.present).length;
      const rows = students
        .map(
          (s, idx) => `
        <tr class="${s.present ? "" : "absent-row"}" data-usn="${s.usn}">
          <td>${idx + 1}</td>
          <td class="usn-code">${s.usn}</td>
          <td>${s.name}</td>
          <td>
            <label class="att-toggle">
              <input type="checkbox" ${s.present ? "checked" : ""} onchange="attToggleStudent('${s.usn}', this.checked)" />
              <span class="att-toggle-label ${s.present ? "present" : "absent"}">${s.present ? "P" : "A"}</span>
            </label>
          </td>
        </tr>`
        )
        .join("");

      return `
        <div class="attendance-sem-section">
          <div class="attendance-sem-label" data-sem="${sem}">Semester ${sem} — ${presentCount}/${students.length} Present</div>
          <table class="data-table">
            <thead>
              <tr><th>S.No</th><th>USN</th><th>Name</th><th>Status</th></tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>`;
    })
    .join("");
}

function attToggleStudent(usn, isPresent) {
  const student = attStudentData.find((s) => s.usn === usn);
  if (student) student.present = isPresent;

  // Update just the visual state without re-rendering the whole list
  const row = document.querySelector(`tr[data-usn="${usn}"]`);
  if (row) {
    const label = row.querySelector(".att-toggle-label");
    if (isPresent) {
      row.classList.remove("absent-row");
      label.textContent = "P";
      label.classList.remove("absent");
      label.classList.add("present");
    } else {
      row.classList.add("absent-row");
      label.textContent = "A";
      label.classList.remove("present");
      label.classList.add("absent");
    }
  }

  // Update the semester header counts
  updateAttendanceCounts();
}

function updateAttendanceCounts() {
  const semGroups = {};
  for (const s of attStudentData) {
    const sem = s.semester || "Unknown";
    if (!semGroups[sem]) semGroups[sem] = { total: 0, present: 0 };
    semGroups[sem].total++;
    if (s.present) semGroups[sem].present++;
  }

  document.querySelectorAll(".attendance-sem-label[data-sem]").forEach((label) => {
    const sem = label.dataset.sem;
    if (semGroups[sem]) {
      label.textContent = `Semester ${sem} — ${semGroups[sem].present}/${semGroups[sem].total} Present`;
    }
  });
}

function attMarkAllPresent() {
  attStudentData.forEach((s) => (s.present = true));
  renderAttendanceMarking();
}

function attMarkAllAbsent() {
  attStudentData.forEach((s) => (s.present = false));
  renderAttendanceMarking();
}

async function attSaveAttendance(status) {
  if (!attSelectedAllocId || !attSelectedRoomNo) return;

  try {
    const res = await fetch(`${API}/api/attendance/save`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
        allocationId: attSelectedAllocId,
        roomNo: attSelectedRoomNo,
        status: status || "draft",
        students: attStudentData.map((s) => ({
          usn: s.usn,
          name: s.name,
          semester: s.semester,
          present: s.present,
        })),
      }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    // Update the room card badge immediately in the DOM — no reload needed
    _updateRoomCardBadge(attSelectedRoomNo, status || "draft");

    // Navigate back to room list
    attBackToRooms();

    // Show success toast (non-blocking — don't await so navigation happens first)
    showAlert(data.message, { type: "success", title: "Saved" });
  } catch (err) {
    await showAlert("Error: " + err.message, { type: "error", title: "Error" });
  }
}

// Update a single room card's status badge without re-fetching
function _updateRoomCardBadge(roomNo, status) {
  // Find the room card by its room name text
  const cards = document.querySelectorAll("#att-room-grid .att-room-card");
  for (const card of cards) {
    const nameEl = card.querySelector(".att-room-name");
    if (nameEl && nameEl.textContent.trim() === roomNo) {
      const badgeEl = card.querySelector(".att-status-badge");
      if (badgeEl) {
        if (status === "finalized") {
          badgeEl.className = "att-status-badge finalized";
          badgeEl.innerHTML = `${ICONS.lock} Finalized`;
        } else if (status === "saved" || status === "draft") {
          badgeEl.className = "att-status-badge saved";
          badgeEl.innerHTML = `${ICONS.check} Saved`;
        }
      }
      break;
    }
  }
}

async function attFinalizeAttendance() {
  if (!await showConfirm("Once finalized, it CANNOT be changed.", { title: "Finalize Attendance", icon: "🔒", confirmLabel: "Finalize", danger: true })) return;
  attSaveAttendance("finalized");
}

function attBackToExams() {
  document.getElementById("att-exam-select").classList.remove("hidden");
  document.getElementById("att-room-select").classList.add("hidden");
  document.getElementById("att-mark-section").classList.add("hidden");
}

function attBackToRooms() {
  document.getElementById("att-room-select").classList.remove("hidden");
  document.getElementById("att-mark-section").classList.add("hidden");
}

// ============================================================
// REPORTS PAGE
// ============================================================

let rptSelectedAllocId = null;
let rptAllocData = null;

async function loadReportsPage() {
  document.getElementById("rpt-exam-select").classList.remove("hidden");
  document.getElementById("rpt-view").classList.add("hidden");

  // Show skeleton loading for reports exam grid
  showSkeleton("rpt-exam-grid", "cards");

  try {
    const res = await fetch(`${API}/api/history`);
    const history = await res.json();
    const grid = document.getElementById("rpt-exam-grid");

    if (!history || history.length === 0) {
      grid.innerHTML = '<p class="empty-state">No allocations found.</p>';
      return;
    }

    // Only show exams that have attendance saved
    grid.innerHTML = history
      .map(
        (h) => {
          const courseInfo = h.courses && h.courses.length > 0
            ? h.courses.map(c => `${c.courseName} (${c.courseCode})`).join(", ")
            : "";
          const studentCount = h.summary ? h.summary.reduce((s, r) => s + r.studentCount, 0) : 0;
          return `
      <div class="history-card" onclick="rptSelectExam('${h.exam_id}')" style="cursor:pointer;">
        <h4>${h.examName}</h4>
        <div class="meta">${ICONS.calendar} ${h.date} &nbsp;·&nbsp; ${h.session}</div>
        <div class="meta">${ICONS.clock} ${new Date(h.createdAt).toLocaleString()}</div>
        ${courseInfo ? `<div class="meta">${ICONS.book} ${courseInfo}</div>` : ""}
        <div class="rooms-count">${ICONS.building} ${h.summary ? h.summary.length : 0} room(s) &nbsp;|&nbsp; ${studentCount} students</div>
      </div>`;
        }
      )
      .join("");
  } catch (err) {
    console.error("Reports page load error:", err);
  }
}

async function rptSelectExam(allocId) {
  rptSelectedAllocId = allocId;

  try {
    const res = await fetch(`${API}/api/history/${allocId}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    rptAllocData = data;

    document.getElementById("rpt-exam-select").classList.add("hidden");
    document.getElementById("rpt-view").classList.remove("hidden");
    document.getElementById("rpt-exam-title").textContent = `${data.examName} — ${data.date} (${data.session})`;

    // Check if attendance exists
    if (!data.attendance || data.attendance.length === 0) {
      document.getElementById("rpt-tab-course").innerHTML =
        '<p class="empty-state">No attendance has been marked for this exam yet. Go to Attendance page to mark it first.</p>';
      document.getElementById("rpt-tab-room").innerHTML =
        '<p class="empty-state">No attendance data available.</p>';
      // Clear the download panel too, so the previous exam's buttons
      // don't stay behind when this exam has no attendance yet.
      document.getElementById("rpt-download-buttons").innerHTML = "";
      return;
    }

    renderCourseWiseReport(data);
    renderRoomWiseReport(data);
    renderReportDownloadButtons(data);
    rptSwitchTab("course");
  } catch (err) {
    await showAlert("Error loading report: " + err.message, { type: "error", title: "Error" });
  }
}

function renderCourseWiseReport(data) {
  const container = document.getElementById("rpt-tab-course");
  const attendance = data.attendance || [];
  const courses = data.courses || [];

  if (courses.length === 0) {
    // Old allocation without courses — group by semester
    const allStudents = [];
    for (const room of attendance) {
      for (const s of room.students) {
        allStudents.push({ ...s, roomNo: room.roomNo });
      }
    }

    const semGroups = {};
    for (const s of allStudents) {
      const sem = s.semester || "Unknown";
      if (!semGroups[sem]) semGroups[sem] = { present: [], absent: [] };
      if (s.present) semGroups[sem].present.push(s);
      else semGroups[sem].absent.push(s);
    }

    container.innerHTML = Object.keys(semGroups)
      .sort()
      .map((sem) => {
        const g = semGroups[sem];
        const total = g.present.length + g.absent.length;
        const absentRows = g.absent
          .map((s, i) => `<tr><td>${i + 1}</td><td class="usn-code">${s.usn}</td><td>${s.name}</td><td>${s.roomNo}</td></tr>`)
          .join("");

        return `
          <div class="rpt-course-card">
            <div class="rpt-course-header">
              <div>
                <strong>Semester ${sem}</strong>
              </div>
              <div class="rpt-stats">
                <span class="rpt-stat present">✓ ${g.present.length} Present</span>
                <span class="rpt-stat absent">✗ ${g.absent.length} Absent</span>
                <span class="rpt-stat total">Total: ${total}</span>
              </div>
            </div>
            ${g.absent.length > 0 ? `
              <div class="rpt-absent-list">
                <table class="data-table">
                  <thead><tr><th>S.No</th><th>USN</th><th>Name</th><th>Room</th></tr></thead>
                  <tbody>${absentRows}</tbody>
                </table>
              </div>` : '<p style="padding:0.5rem;color:var(--success);font-size:0.9rem;">All students present ✓</p>'}
          </div>`;
      })
      .join("");
    return;
  }

  // Group attendance by course (using semester from courses)
  const courseReports = courses.map((course) => {
    const sem = course.semester;
    const studentsInCourse = [];

    for (const room of attendance) {
      for (const s of room.students) {
        if (s.semester === sem) {
          studentsInCourse.push({ ...s, roomNo: room.roomNo });
        }
      }
    }

    const present = studentsInCourse.filter((s) => s.present);
    const absent = studentsInCourse.filter((s) => !s.present);

    return { course, present, absent, total: studentsInCourse.length };
  });

  container.innerHTML = courseReports
    .map((r) => {
      const absentRows = r.absent
        .map((s, i) => `<tr><td>${i + 1}</td><td class="usn-code">${s.usn}</td><td>${s.name}</td><td>${s.roomNo}</td></tr>`)
        .join("");

      return `
        <div class="rpt-course-card">
          <div class="rpt-course-header">
            <div>
              <strong>${r.course.courseName}</strong> (${r.course.courseCode})
              <span style="color:var(--text-secondary);font-size:0.85rem;"> — Sem ${r.course.semester}</span>
            </div>
            <div class="rpt-stats">
              <span class="rpt-stat present">✓ ${r.present.length} Present</span>
              <span class="rpt-stat absent">✗ ${r.absent.length} Absent</span>
              <span class="rpt-stat total">Total: ${r.total}</span>
            </div>
          </div>
          ${r.absent.length > 0 ? `
            <div class="rpt-absent-list">
              <table class="data-table">
                <thead><tr><th>S.No</th><th>USN</th><th>Name</th><th>Room</th></tr></thead>
                <tbody>${absentRows}</tbody>
              </table>
            </div>` : '<p style="padding:0.5rem;color:var(--success);font-size:0.9rem;">All students present ✓</p>'}
        </div>`;
    })
    .join("");
}

function renderRoomWiseReport(data) {
  const container = document.getElementById("rpt-tab-room");
  const attendance = data.attendance || [];

  if (attendance.length === 0) {
    container.innerHTML = '<p class="empty-state">No attendance data.</p>';
    return;
  }

  container.innerHTML = attendance
    .map((room) => {
      const present = room.students.filter((s) => s.present);
      const absent = room.students.filter((s) => !s.present);

      // Group absent by semester
      const absentBySem = {};
      for (const s of absent) {
        const sem = s.semester || "Unknown";
        if (!absentBySem[sem]) absentBySem[sem] = [];
        absentBySem[sem].push(s);
      }

      const absentSections = Object.keys(absentBySem)
        .sort()
        .map((sem) => {
          const students = absentBySem[sem];
          const rows = students
            .map((s, i) => `<tr><td>${i + 1}</td><td class="usn-code">${s.usn}</td><td>${s.name}</td></tr>`)
            .join("");
          return `
            <div style="margin-top:0.5rem;">
              <div class="attendance-sem-label">Sem ${sem} — ${students.length} absent</div>
              <table class="data-table"><thead><tr><th>S.No</th><th>USN</th><th>Name</th></tr></thead><tbody>${rows}</tbody></table>
            </div>`;
        })
        .join("");

      return `
        <div class="rpt-course-card">
          <div class="rpt-course-header">
            <div><strong>Room: ${room.roomNo}</strong></div>
            <div class="rpt-stats">
              <span class="rpt-stat present">✓ ${present.length}</span>
              <span class="rpt-stat absent">✗ ${absent.length}</span>
              <span class="rpt-stat total">Total: ${room.students.length}</span>
            </div>
          </div>
          ${absent.length > 0 ? absentSections : '<p style="padding:0.5rem;color:var(--success);font-size:0.9rem;">All present ✓</p>'}
        </div>`;
    })
    .join("");
}

function rptSwitchTab(tab) {
  document.querySelectorAll("#rpt-view .tab-btn").forEach((b) => b.classList.remove("active"));
  document.querySelectorAll(".rpt-tab-content").forEach((c) => c.classList.add("hidden"));

  if (tab === "course") {
    document.querySelector('#rpt-view .tab-btn:first-child').classList.add("active");
    document.getElementById("rpt-tab-course").classList.remove("hidden");
  } else {
    document.querySelector('#rpt-view .tab-btn:last-child').classList.add("active");
    document.getElementById("rpt-tab-room").classList.remove("hidden");
  }
}

function rptBackToExams() {
  document.getElementById("rpt-exam-select").classList.remove("hidden");
  document.getElementById("rpt-view").classList.add("hidden");
}

// Count absentees the same way the absent-report PDFs filter them, so a
// button's count always matches the PDF it opens: per course = absent
// students whose semester matches that course's semester; per room =
// absent students in that room; total = all absent across marked rooms.
function computeAbsentCounts(data) {
  const attendance = data.attendance || [];
  const courses = data.courses || [];
  let total = 0;
  const byRoom = attendance.map((room) => {
    const absent = room.students.filter((s) => !s.present).length;
    total += absent;
    return { roomNo: room.roomNo, absent };
  });
  const byCourse = courses.map((course) => {
    let absent = 0;
    for (const room of attendance) {
      for (const s of room.students) {
        if (s.semester === course.semester && !s.present) absent++;
      }
    }
    return { course, absent };
  });
  return { total, byRoom, byCourse };
}

// One download panel for every absent-report combination:
// Complete (all rooms, all courses), one per course, one per room.
// Buttons carry their absent count; a zero-absent report is greyed out
// instead of opening an empty PDF.
function renderReportDownloadButtons(data) {
  const container = document.getElementById("rpt-download-buttons");
  const counts = computeAbsentCounts(data);

  let html = `<div class="rpt-dl-panel">
    <div class="rpt-dl-title">Download absent reports</div>
    <div class="rpt-dl-group">
      <div class="rpt-dl-label">Complete &mdash; all rooms, all courses</div>
      <div class="rpt-dl-buttons">
        <button class="btn-primary" ${counts.total === 0 ? "disabled" : ""} onclick="openPdfPreview('${API}/api/pdf/absent-report/${rptSelectedAllocId}', 'Complete Absent Report')">${ICONS.file} Complete absent report &mdash; ${counts.total} absent</button>
      </div>
    </div>`;

  if (counts.byCourse.length > 0) {
    html += `
    <div class="rpt-dl-group">
      <div class="rpt-dl-label">By course</div>
      <div class="rpt-dl-buttons">`;
    counts.byCourse.forEach((entry, idx) => {
      const label = `${entry.course.courseName} (Sem ${entry.course.semester})`;
      const title = label.replace(/'/g, "\\'");
      html += `<button class="btn-outline" ${entry.absent === 0 ? "disabled" : ""} onclick="openPdfPreview('${API}/api/pdf/absent-report/${rptSelectedAllocId}/course/${idx}', '${title} — Absent Report')">${ICONS.file} ${label} &mdash; ${entry.absent} absent</button>`;
    });
    html += `
      </div>
    </div>`;
  }

  html += `
    <div class="rpt-dl-group">
      <div class="rpt-dl-label">By room</div>
      <div class="rpt-dl-buttons">`;
  counts.byRoom.forEach((room) => {
    html += `<button class="btn-outline" ${room.absent === 0 ? "disabled" : ""} onclick="openPdfPreview('${API}/api/pdf/absent-report/${rptSelectedAllocId}/room/${room.roomNo}', 'Room ${room.roomNo} — Absent Report')">${ICONS.file} Room ${room.roomNo} &mdash; ${room.absent} absent</button>`;
  });
  html += `
      </div>
    </div>
  </div>`;

  container.innerHTML = html;
}
