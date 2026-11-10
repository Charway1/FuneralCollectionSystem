import { useEffect, useRef } from "react";

function ConfirmDialog({ open, title, message, confirmLabel = "Confirm", busy = false, onConfirm, onCancel }) {
    const dialogRef = useRef(null);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        if (open && !dialog.open) dialog.showModal();
        if (!open && dialog.open) dialog.close();
    }, [open]);

    return (
        <dialog
            aria-labelledby="confirm-dialog-title"
            className="app-confirm-dialog"
            onCancel={(event) => {
                event.preventDefault();
                if (!busy) onCancel();
            }}
            ref={dialogRef}
        >
            <div className="confirm-dialog-content">
                <span aria-hidden="true" className="confirm-dialog-mark">
                    <i className="iconoir-warning-triangle" />
                </span>
                <h2 id="confirm-dialog-title">{title}</h2>
                <p>{message}</p>
                <div className="confirm-dialog-actions">
                    <button className="btn btn-secondary" disabled={busy} onClick={onCancel} type="button">
                        Cancel
                    </button>
                    <button className="btn btn-danger" disabled={busy} onClick={onConfirm} type="button">
                        {busy ? "Working…" : confirmLabel}
                    </button>
                </div>
            </div>
        </dialog>
    );
}

export default ConfirmDialog;
