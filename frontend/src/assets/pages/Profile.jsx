/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState } from "react";
import { getMyProfile, requestContactVerification, updateMyProfile, verifyContact } from "../services/api";

function Profile() {
    const [profile, setProfile] = useState({ fullName: "", email: "", phone: "", currentPassword: "" });
    const [verification, setVerification] = useState({ channel: "EMAIL", code: "" });
    const [contactState, setContactState] = useState({ emailVerified: false, phoneVerified: false });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const load = async () => {
        setLoading(true);
        try {
            const data = await getMyProfile();
            setProfile({ fullName: data.fullName || "", email: data.email || "", phone: data.phone || "", currentPassword: "" });
            setContactState({ emailVerified: data.emailVerified, phoneVerified: data.phoneVerified });
        } catch (loadError) {
            setError(loadError.message || "Could not load your profile.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { load(); }, []);

    const save = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError("");
        setMessage("");
        try {
            const updated = await updateMyProfile(profile);
            setProfile({ fullName: updated.fullName || "", email: updated.email || "", phone: updated.phone || "", currentPassword: "" });
            setContactState({ emailVerified: updated.emailVerified, phoneVerified: updated.phoneVerified });
            setMessage("Profile saved. Verify any contact detail marked unverified.");
        } catch (saveError) {
            setError(saveError.message || "Could not update your profile.");
        } finally {
            setSaving(false);
        }
    };

    const requestCode = async (channel) => {
        setError("");
        setMessage("");
        try {
            const result = await requestContactVerification(channel);
            setVerification({ channel, code: "" });
            setMessage(result.message);
        } catch (requestError) {
            setError(requestError.message || "Could not send a verification code.");
        }
    };

    const confirmCode = async (event) => {
        event.preventDefault();
        setError("");
        setMessage("");
        try {
            const result = await verifyContact(verification.channel, verification.code);
            setMessage(result.message);
            await load();
        } catch (verifyError) {
            setError(verifyError.message || "That code could not be verified.");
        }
    };

    if (loading) return <section className="page-section"><p role="status">Loading profile…</p></section>;

    return (
        <section className="page-section">
            <div className="page-heading"><div><p className="eyebrow">Account</p><h1>Profile settings</h1><p className="page-description">Update your contact details and verify them for account recovery.</p></div></div>
            {error && <div className="alert alert-danger app-alert" role="alert">{error}</div>}
            {message && <div className="alert alert-success app-alert" role="status">{message}</div>}
            <div className="card app-card mb-4"><div className="card-header app-card-header"><h2>Personal details</h2></div><div className="card-body">
                <form onSubmit={save}><div className="row">
                    <div className="col-md-6 mb-3"><label className="form-label" htmlFor="profile-name">Full name</label><input autoComplete="name" className="form-control" id="profile-name" required value={profile.fullName} onChange={(event) => setProfile({ ...profile, fullName: event.target.value })} /></div>
                    <div className="col-md-6 mb-3"><label className="form-label" htmlFor="profile-email">Email</label><input autoComplete="email" className="form-control" id="profile-email" required type="email" value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} /></div>
                    <div className="col-md-6 mb-3"><label className="form-label" htmlFor="profile-phone">Phone (+ country code)</label><input autoComplete="tel" className="form-control" id="profile-phone" required type="tel" value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} /></div>
                    <div className="col-md-6 mb-3"><label className="form-label" htmlFor="profile-password">Current password to confirm changes</label><input autoComplete="current-password" className="form-control" id="profile-password" required type="password" value={profile.currentPassword} onChange={(event) => setProfile({ ...profile, currentPassword: event.target.value })} /></div>
                </div><button className="btn btn-primary" disabled={saving} type="submit">{saving ? "Saving…" : "Save profile"}</button></form>
            </div></div>
            <div className="card app-card"><div className="card-header app-card-header"><h2>Contact verification</h2></div><div className="card-body">
                <p>Email: <strong>{contactState.emailVerified ? "Verified" : "Not verified"}</strong></p>
                <p>Phone: <strong>{contactState.phoneVerified ? "Verified" : "Not verified"}</strong></p>
                <div className="d-flex flex-wrap gap-2 mb-3">
                    <button className="btn btn-outline-primary" onClick={() => requestCode("EMAIL")} type="button">Send email code</button>
                    <button className="btn btn-outline-primary" onClick={() => requestCode("PHONE")} type="button">Send phone code</button>
                </div>
                <form className="d-flex flex-wrap gap-2 align-items-end" onSubmit={confirmCode}>
                    <div><label className="form-label" htmlFor="verification-channel">Code sent to</label><select className="form-select" id="verification-channel" value={verification.channel} onChange={(event) => setVerification({ ...verification, channel: event.target.value })}><option value="EMAIL">Email</option><option value="PHONE">Phone</option></select></div>
                    <div><label className="form-label" htmlFor="verification-code">6-digit code</label><input autoComplete="one-time-code" className="form-control" id="verification-code" inputMode="numeric" maxLength="6" pattern="[0-9]{6}" required value={verification.code} onChange={(event) => setVerification({ ...verification, code: event.target.value })} /></div>
                    <button className="btn btn-primary" type="submit">Verify contact</button>
                </form>
            </div></div>
        </section>
    );
}

export default Profile;
