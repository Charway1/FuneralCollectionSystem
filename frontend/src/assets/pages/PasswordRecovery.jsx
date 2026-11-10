import { useState } from "react";
import { Link } from "react-router-dom";
import { completePasswordRecovery, requestPasswordRecovery } from "../services/api";

function PasswordRecovery() {
    const [identifier, setIdentifier] = useState("");
    const [channel, setChannel] = useState("EMAIL");
    const [code, setCode] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [requested, setRequested] = useState(false);
    const [completed, setCompleted] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const requestCode = async (event) => {
        event.preventDefault();
        setBusy(true); setError(""); setMessage("");
        try {
            const result = await requestPasswordRecovery(identifier, channel);
            setRequested(true);
            setMessage(result.message);
        } catch (requestError) {
            setError(requestError.message || "Could not process the recovery request.");
        } finally { setBusy(false); }
    };

    const resetPassword = async (event) => {
        event.preventDefault();
        setBusy(true); setError(""); setMessage("");
        try {
            await completePasswordRecovery(identifier, channel, code, newPassword);
            setCompleted(true);
            setMessage("Password updated. You can now sign in with the new password.");
        } catch (resetError) {
            setError(resetError.message || "The code could not be verified.");
        } finally { setBusy(false); }
    };

    return (
        <main className="auth-page d-flex align-items-center justify-content-center min-vh-100 p-3">
            <section className="card app-card w-100" style={{ maxWidth: "520px" }}>
                <div className="card-body p-4">
                    <p className="eyebrow">Account access</p><h1 className="h3">Recover password</h1>
                    <p className="text-muted">We’ll send a code only if the account has a verified contact on the selected channel.</p>
                    {error && <div className="alert alert-danger" role="alert">{error}</div>}
                    {message && <div className="alert alert-info" role="status">{message}</div>}
                    {!completed && <>
                        {!requested && <form onSubmit={requestCode}>
                            <div className="mb-3"><label className="form-label" htmlFor="recovery-identifier">Email or phone</label><input autoComplete="username" className="form-control" id="recovery-identifier" required value={identifier} onChange={(event) => setIdentifier(event.target.value)} /></div>
                            <div className="mb-3"><label className="form-label" htmlFor="recovery-channel">Send code by</label><select className="form-select" id="recovery-channel" value={channel} onChange={(event) => setChannel(event.target.value)}><option value="EMAIL">Email</option><option value="PHONE">Phone</option></select></div>
                            <button className="btn btn-primary w-100" disabled={busy} type="submit">{busy ? "Sending…" : "Send recovery code"}</button>
                        </form>}
                        {requested && <form onSubmit={resetPassword}>
                            <div className="mb-3"><label className="form-label" htmlFor="recovery-code">6-digit code</label><input autoComplete="one-time-code" className="form-control" id="recovery-code" inputMode="numeric" maxLength="6" pattern="[0-9]{6}" required value={code} onChange={(event) => setCode(event.target.value)} /></div>
                            <div className="mb-3"><label className="form-label" htmlFor="new-password">New password</label><input autoComplete="new-password" className="form-control" id="new-password" minLength="12" maxLength="128" required type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} /></div>
                            <button className="btn btn-primary w-100" disabled={busy} type="submit">{busy ? "Updating…" : "Update password"}</button>
                        </form>}
                    </>}
                    <p className="text-center mt-3 mb-0"><Link to="/login">Return to sign in</Link></p>
                </div>
            </section>
        </main>
    );
}

export default PasswordRecovery;
