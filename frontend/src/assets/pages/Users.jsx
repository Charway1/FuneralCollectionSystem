/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useMemo, useState } from "react";
import { createUser, getMembers, getUsers, setUserEnabled, updateUser } from "../services/api";
import ConfirmDialog from "../../components/ConfirmDialog";
import DataTable from "../../components/DataTable";

const roles = ["ADMIN", "TREASURER", "SECRETARY", "MEMBER"];
const userFilters = [
    {
        id: "role",
        label: "Filter users by role",
        allLabel: "All roles",
        options: roles.map((role) => ({ value: role, label: role })),
    },
    {
        id: "accountStatus",
        label: "Filter users by account status",
        allLabel: "All account statuses",
        options: [
            { value: "Enabled", label: "Enabled" },
            { value: "Disabled", label: "Disabled" },
        ],
    },
];

function linkedMemberName(user, members) {
    if (user.memberId === null || user.memberId === undefined) return "";
    const member = members.find((candidate) => Number(candidate.memberId) === Number(user.memberId));
    if (!member) return `Member #${user.memberId}`;
    const name = `${member.firstName || ""} ${member.lastName || ""}`.trim();
    return name || `Member #${user.memberId}`;
}

function linkedMemberLabel(user, members) {
    if (user.memberId === null || user.memberId === undefined) return "—";
    return `${linkedMemberName(user, members)} · #${user.memberId}`;
}

function getUserRowId(user) {
    return user.userId;
}

function Users() {
    const [users, setUsers] = useState([]);
    const [members, setMembers] = useState([]);
    const emptyForm = { username: "", password: "", role: "MEMBER", memberId: "", fullName: "", email: "", phone: "" };
    const [form, setForm] = useState(emptyForm);
    const [editingId, setEditingId] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);
    const [pendingUser, setPendingUser] = useState(null);
    const [updatingEnabled, setUpdatingEnabled] = useState(false);
    const load = async () => {
        setLoading(true); setError("");
        try {
            const [userData, memberData] = await Promise.all([getUsers(), getMembers()]);
            setUsers(userData); setMembers(memberData);
        } catch (e) { setError(e.message || "Could not load user accounts."); }
        finally { setLoading(false); }
    };
    useEffect(() => { load(); }, []);
    const closeForm = () => { setForm(emptyForm); setEditingId(null); setShowForm(false); };
    const edit = useCallback((user) => { setForm({ username: user.username, password: "", role: user.role, memberId: user.memberId ?? "", fullName: user.fullName ?? "", email: user.email ?? "", phone: user.phone ?? "" }); setEditingId(user.userId); setShowForm(true); }, []);
    const submit = async (event) => {
        event.preventDefault(); setSaving(true); setError("");
        const payload = { ...form, memberId: form.memberId ? Number(form.memberId) : null, password: form.password || null };
        try {
            if (editingId) await updateUser(editingId, payload);
            else await createUser(payload);
            closeForm(); await load();
        } catch (e) { setError(e.message || "Could not save user account."); }
        finally { setSaving(false); }
    };
    const toggleEnabled = useCallback((user) => {
        setPendingUser(user);
    }, []);
    const confirmEnabledChange = async () => {
        if (!pendingUser) return;
        const user = pendingUser;
        const action = user.enabled ? "disable" : "enable";
        setUpdatingEnabled(true);
        setError("");
        try { await setUserEnabled(user.userId, !user.enabled); await load(); }
        catch (e) { setError(e.message || `Could not ${action} account.`); }
        finally { setUpdatingEnabled(false); setPendingUser(null); }
    };
    const columns = useMemo(() => [
        { id: "username", accessorKey: "username", header: "Username", enableGlobalFilter: true },
        { id: "fullName", accessorKey: "fullName", header: "Full name", enableGlobalFilter: true },
        { id: "email", accessorKey: "email", header: "Email", enableGlobalFilter: true },
        { id: "phone", accessorKey: "phone", header: "Phone", enableGlobalFilter: true },
        { id: "role", accessorKey: "role", header: "Role", filterFn: "equalsString", cell: ({ getValue }) => <span className="status-badge">{getValue() || "—"}</span> },
        {
            id: "linkedMember",
            accessorFn: (user) => linkedMemberLabel(user, members),
            header: "Linked member",
            enableGlobalFilter: false,
        },
        {
            id: "accountStatus",
            accessorFn: (user) => user.enabled ? "Enabled" : "Disabled",
            header: "Account status",
            filterFn: "equalsString",
            cell: ({ getValue }) => (
                <span className={`status-badge ${getValue() === "Enabled" ? "status-active" : "status-inactive"}`}>
                    {getValue()}
                </span>
            ),
        },
        {
            id: "contactVerification",
            accessorFn: (user) => user.emailVerified && user.phoneVerified ? "Verified" : "Pending verification",
            header: "Contact verification",
            enableGlobalFilter: false,
            cell: ({ row }) => <span className="status-badge">Email {row.original.emailVerified ? "verified" : "unverified"} · Phone {row.original.phoneVerified ? "verified" : "unverified"}</span>,
        },
    ], [members]);
    const globalSearchFields = useMemo(() => [
        "username",
        "fullName",
        "email",
        "phone",
        "role",
        "memberId",
        (user) => linkedMemberName(user, members),
    ], [members]);
    const renderUserActions = useCallback((user) => (
        <>
            <button aria-label={`Edit ${user.username}`} className="btn btn-sm btn-outline-primary" onClick={() => edit(user)} type="button">Edit</button>
            <button
                aria-label={`${user.enabled ? "Disable" : "Enable"} ${user.username}`}
                className={`btn btn-sm ${user.enabled ? "btn-outline-danger" : "btn-outline-success"}`}
                onClick={() => toggleEnabled(user)}
                type="button"
            >
                {user.enabled ? "Disable" : "Enable"}
            </button>
        </>
    ), [edit, toggleEnabled]);
    return <section className="page-section">
        <div className="page-heading"><div><p className="eyebrow">Access</p><h1>Users</h1><p className="page-description">Manage account names, roles, and linked member records.</p></div><button className="btn btn-primary page-action" onClick={() => { closeForm(); setShowForm(true); }} type="button">Add User</button></div>
        {error && <div className="alert alert-danger app-alert" role="alert">{error}</div>}
        {showForm && <div className="card app-card form-card mb-4"><div className="card-header app-card-header"><h2>{editingId ? "Edit user account" : "Create user account"}</h2></div><div className="card-body"><form onSubmit={submit}><div className="row">
            <div className="col-md-6 mb-3"><label className="form-label" htmlFor="user-name">Username</label><input className="form-control" id="user-name" required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} /></div>
            <div className="col-md-6 mb-3"><label className="form-label" htmlFor="user-password">{editingId ? "New password (leave blank to keep current)" : "Temporary password"}</label><input autoComplete="new-password" className="form-control" id="user-password" minLength="12" maxLength="128" required={!editingId} type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
            <div className="col-md-6 mb-3"><label className="form-label" htmlFor="user-full-name">Full name</label><input autoComplete="name" className="form-control" id="user-full-name" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></div>
            <div className="col-md-6 mb-3"><label className="form-label" htmlFor="user-email">Email</label><input autoComplete="email" className="form-control" id="user-email" required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div className="col-md-6 mb-3"><label className="form-label" htmlFor="user-phone">Phone (+ country code)</label><input autoComplete="tel" className="form-control" id="user-phone" required type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div className="col-md-6 mb-3"><label className="form-label" htmlFor="user-role">Role</label><select className="form-select" id="user-role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{roles.map((role) => <option key={role}>{role}</option>)}</select></div>
            <div className="col-md-6 mb-3"><label className="form-label" htmlFor="user-member">Linked member (optional)</label><select className="form-select" id="user-member" value={form.memberId} onChange={(e) => setForm({ ...form, memberId: e.target.value })}><option value="">No linked member</option>{members.map((member) => <option key={member.memberId} value={member.memberId}>{member.firstName} {member.lastName} · #{member.memberId}</option>)}</select></div>
        </div><div className="d-flex gap-2"><button className="btn btn-primary" disabled={saving} type="submit">{saving ? "Saving…" : "Save User"}</button><button className="btn btn-secondary" onClick={closeForm} type="button">Cancel</button></div></form></div></div>}
        <div className="card app-card list-card">
            <div className="card-header app-card-header">
                <div className="list-card-heading">
                    <div>
                        <h2>User accounts</h2>
                        <p className="table-caption">{loading ? "Loading accounts…" : error ? "Accounts unavailable" : `${users.length} accounts`}</p>
                    </div>
                </div>
            </div>
            <div className="card-body p-0">
                <DataTable
                    columnFilters={userFilters}
                    columns={columns}
                    data={users}
                    emptyMessage="No user accounts found."
                    error={error}
                    getRowId={getUserRowId}
                    globalSearchFields={globalSearchFields}
                    initialSorting={[{ id: "username", desc: false }]}
                    loading={loading}
                    rowActions={renderUserActions}
                    searchLabel="Search users"
                    searchPlaceholder="Search by username, role, linked member or member ID"
                    tableLabel="User accounts"
                />
            </div>
        </div>
        <ConfirmDialog
            open={Boolean(pendingUser)}
            title={`${pendingUser?.enabled ? "Disable" : "Reactivate"} this account?`}
            message={pendingUser?.enabled
                ? `The account for ${pendingUser?.username} will be disabled. Existing records will remain intact.`
                : `The account for ${pendingUser?.username} will be reactivated. Existing records will remain intact.`}
            confirmLabel={pendingUser?.enabled ? "Disable account" : "Reactivate account"}
            busy={updatingEnabled}
            onCancel={() => setPendingUser(null)}
            onConfirm={confirmEnabledChange}
        />
    </section>;
}
export default Users;
