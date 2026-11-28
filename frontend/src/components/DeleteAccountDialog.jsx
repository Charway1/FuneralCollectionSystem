import { useEffect, useRef, useState } from "react";
import { deleteMyAccount } from "../assets/services/api";

function DeleteAccountDialog({ open, onClose, onDeleted }) {
    const dialogRef = useRef(null);
    const [currentPassword, setCurrentPassword] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        if (open && !dialog.open) dialog.showModal();
        if (!open && dialog.open) dialog.close();
    }, [open]);

    const close = () => {
        if (busy) return;
        setCurrentPassword("");
        setError("");
        onClose();
    };

    const submit = async (event) => {
        event.preventDefault();
        if (!currentPassword || busy) return;
        setBusy(true);
        setError("");
        try {
            await deleteMyAccount(currentPassword);
            onDeleted();
        } catch (deleteError) {
            setError(deleteError.message || "Could not delete your account.");
        } finally {
            setBusy(false);
        }
    };

    return (
        <dialog
            aria-describedby="delete-account-description"
            aria-labelledby="delete-account-title"
            aria-busy={busy}
            className="app-confirm-dialog"
            onCancel={(event) => {
                event.preventDefault();
                close();
            }}
            ref={dialogRef}
        >
            <div className="confirm-dialog-content">
                <span aria-hidden="true" className="confirm-dialog-mark">
                    <i className="iconoir-warning-triangle" />
                </span>
                <h2 id="delete-account-title">Delete your account?</h2>
                <p id="delete-account-description">
                    This closes your sign-in and removes your username and contact details from the active account.
                    The closure is recorded for audit; your linked member record, contributions, and financial history are retained.
                </p>
                {error && <div className="alert alert-danger app-alert mt-3 mb-0" role="alert">{error}</div>}
                <form onSubmit={submit}>
                    <div className="mt-3">
                        <label className="form-label" htmlFor="delete-account-password">Confirm with your current password</label>
                        <input
                            autoComplete="current-password"
                            className="form-control"
                            id="delete-account-password"
                            onChange={(event) => setCurrentPassword(event.target.value)}
                            required
                            type="password"
                            value={currentPassword}
                        />
                    </div>
                    <div className="confirm-dialog-actions">
                        <button className="btn btn-secondary" disabled={busy} onClick={close} type="button">
                            Cancel
                        </button>
                        <button className="btn btn-danger" disabled={busy || !currentPassword} type="submit">
                            {busy ? "Deleting…" : "Delete account"}
                        </button>
                    </div>
                </form>
            </div>
        </dialog>
    );
}

export default DeleteAccountDialog;
