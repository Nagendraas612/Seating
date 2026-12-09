import { createContext, useCallback, useContext, useState } from "react";

const DialogContext = createContext(null);

export function useDialog() {
  return useContext(DialogContext);
}

export function DialogProvider({ children }) {
  const [dialog, setDialog] = useState(null);

  const showAlert = useCallback((message, options = {}) => {
    const { title = "Notice", icon, type = "info" } = options;
    const icons = { info: "ℹ️", success: "✅", warning: "⚠️", error: "❌" };
    return new Promise((resolve) => {
      setDialog({
        icon: icon || icons[type],
        title,
        message,
        buttons: [{ label: "OK", primary: true, value: true }],
        resolve,
      });
    });
  }, []);

  const showConfirm = useCallback((message, options = {}) => {
    const {
      title = "Confirm",
      icon = "⚠️",
      confirmLabel = "Confirm",
      cancelLabel = "Cancel",
      danger = false,
    } = options;
    return new Promise((resolve) => {
      setDialog({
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
  }, []);

  function choose(button) {
    setDialog(null);
    dialog.resolve(button.value);
  }

  return (
    <DialogContext.Provider value={{ showAlert, showConfirm }}>
      {children}
      {dialog && (
        <div className="modal-overlay">
          <div className="custom-dialog-box">
            <div className="custom-dialog-icon">{dialog.icon}</div>
            <h3 className="custom-dialog-title">{dialog.title}</h3>
            <p className="custom-dialog-message">{dialog.message}</p>
            <div className="custom-dialog-actions">
              {dialog.buttons.map((button) => (
                <button
                  key={button.label}
                  className={button.primary ? (button.danger ? "btn-danger-solid" : "btn-primary") : "btn-outline"}
                  style={{ minWidth: "90px" }}
                  onClick={() => choose(button)}
                >
                  {button.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </DialogContext.Provider>
  );
}
