import { useCallback, useEffect, useState } from "react";
import { apiJson, jsonOptions } from "../api.js";
import { useDialog } from "../components/Dialog.jsx";
import { SkeletonTableRows } from "../components/Skeleton.jsx";

export default function Rooms({ active }) {
  const { showAlert, showConfirm } = useDialog();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [newRoomNo, setNewRoomNo] = useState("");
  const [newRoomBenches, setNewRoomBenches] = useState("");
  const [editing, setEditing] = useState(null);

  const loadRooms = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setRooms(await apiJson("/api/rooms"));
    } catch (err) {
      console.error("Load rooms error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (active) loadRooms();
  }, [active, loadRooms]);

  async function addRoom() {
    if (!newRoomNo.trim() || !newRoomBenches) {
      await showAlert("Please enter both Room Number and Number of Benches.", {
        type: "warning",
        title: "Missing Fields",
      });
      return;
    }
    try {
      await apiJson("/api/rooms", jsonOptions("POST", {
        roomNo: newRoomNo.trim(),
        benches: Number(newRoomBenches),
        enabled: true,
      }));
      setNewRoomNo("");
      setNewRoomBenches("");
      loadRooms();
    } catch (err) {
      await showAlert("Error adding room: " + err.message, { type: "error", title: "Error" });
    }
  }

  async function saveRoom() {
    try {
      await apiJson(
        `/api/rooms/${encodeURIComponent(editing.id)}`,
        jsonOptions("PUT", {
          roomNo: editing.roomNo.trim(),
          benches: Number(editing.benches),
          enabled: editing.enabled,
        })
      );
      setEditing(null);
      loadRooms();
    } catch (err) {
      await showAlert("Error saving room: " + err.message, { type: "error", title: "Error" });
    }
  }

  async function toggleRoom(room) {
    try {
      await apiJson(
        `/api/rooms/${encodeURIComponent(room.room_number)}`,
        jsonOptions("PUT", {
          roomNo: room.roomNo,
          benches: Number(room.benches),
          enabled: !room.enabled,
        })
      );
      loadRooms();
    } catch (err) {
      await showAlert("Error toggling room: " + err.message, { type: "error", title: "Error" });
    }
  }

  async function deleteRoom(room) {
    const confirmed = await showConfirm("Are you sure you want to delete this room?", {
      title: "Delete Room",
      confirmLabel: "Delete",
      danger: true,
    });
    if (!confirmed) return;
    try {
      await apiJson(`/api/rooms/${encodeURIComponent(room.room_number)}`, { method: "DELETE" });
      loadRooms();
    } catch (err) {
      await showAlert("Error deleting room: " + err.message, { type: "error", title: "Error" });
    }
  }

  return (
    <div className={`page-content ${active ? "active" : ""}`}>
      <div className="page-header">
        <h2>Room Management</h2>
        <p>Add, edit, enable or disable examination rooms</p>
      </div>

      <div className="form-card" style={{ maxWidth: "600px", marginBottom: "2rem" }}>
        <h3 className="section-title">Add New Room</h3>
        <div className="form-row">
          <div className="form-group">
            <label>Room Number</label>
            <input type="text" placeholder="e.g. M-501" value={newRoomNo} onChange={(e) => setNewRoomNo(e.target.value)} />
          </div>
          <div className="form-group">
            <label>Number of Benches</label>
            <input type="number" placeholder="e.g. 16" min="1" value={newRoomBenches} onChange={(e) => setNewRoomBenches(e.target.value)} />
          </div>
          <div className="form-group" style={{ justifyContent: "flex-end", alignItems: "flex-end" }}>
            <button className="btn-primary" onClick={addRoom}>Add Room</button>
          </div>
        </div>
      </div>

      <div className="table-card">
        <table className="data-table">
          <thead>
            <tr><th>Room No</th><th>Benches</th><th>Capacity (×3)</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {loading ? (
              <SkeletonTableRows />
            ) : error ? (
              <tr><td colSpan="5" className="empty-cell">Error: {error}</td></tr>
            ) : rooms.length === 0 ? (
              <tr><td colSpan="5" className="empty-cell">No rooms added yet.</td></tr>
            ) : (
              rooms.map((room) => (
                <tr key={room.room_number}>
                  <td><strong>{room.roomNo}</strong></td>
                  <td>{room.benches}</td>
                  <td>{room.benches * 3}</td>
                  <td>
                    <span className={room.enabled ? "badge-enabled" : "badge-disabled"}>
                      {room.enabled ? "Enabled" : "Disabled"}
                    </span>
                  </td>
                  <td style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                    <button
                      className="btn-edit"
                      onClick={() => setEditing({ id: room.room_number, roomNo: room.roomNo, benches: room.benches, enabled: room.enabled })}
                    >
                      Edit
                    </button>
                    <button className={`btn-toggle ${room.enabled ? "" : "disabled"}`} onClick={() => toggleRoom(room)}>
                      {room.enabled ? "Disable" : "Enable"}
                    </button>
                    <button className="btn-danger" onClick={() => deleteRoom(room)}>Delete</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>Edit Room</h3>
            <div className="form-group">
              <label>Room Number</label>
              <input type="text" value={editing.roomNo} onChange={(e) => setEditing({ ...editing, roomNo: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Benches</label>
              <input type="number" min="1" value={editing.benches} onChange={(e) => setEditing({ ...editing, benches: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Enabled</label>
              <select value={String(editing.enabled)} onChange={(e) => setEditing({ ...editing, enabled: e.target.value === "true" })}>
                <option value="true">Yes</option>
                <option value="false">No</option>
              </select>
            </div>
            <div className="modal-actions">
              <button className="btn-primary" onClick={saveRoom}>Save</button>
              <button className="btn-outline" onClick={() => setEditing(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
