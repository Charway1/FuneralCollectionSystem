/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useMemo, useState } from "react";
import ConfirmDialog from "../../components/ConfirmDialog";
import DataTable from "../../components/DataTable";
import { apiRequest } from "../services/api";

const workflows = {
    funerals: {
        endpoint: "/funerals",
        idField: "funeralId",
        formFields: ["deceasedName", "familyContact", "location", "announcementDate", "funeralDate", "status"],
        columns: [
            { id: "funeralId", accessorKey: "funeralId", header: "Funeral ID" },
            { id: "deceasedName", accessorKey: "deceasedName", header: "Deceased name" },
            { id: "familyContact", accessorKey: "familyContact", header: "Family contact" },
            { id: "location", accessorKey: "location", header: "Location" },
            { id: "announcementDate", accessorKey: "announcementDate", header: "Announcement date" },
            { id: "funeralDate", accessorKey: "funeralDate", header: "Funeral date" },
            { id: "status", accessorKey: "status", header: "Status", filterFn: "equalsString" },
        ],
        searchFields: ["funeralId", "deceasedName", "familyContact", "location", "announcementDate", "funeralDate", "status"],
        initialSorting: [{ id: "funeralDate", desc: true }, { id: "funeralId", desc: true }],
    },
    announcements: {
        endpoint: "/announcements",
        idField: "announcementId",
        formFields: ["announcementId", "title", "message", "createdDate"],
        columns: [
            { id: "announcementId", accessorKey: "announcementId", header: "Announcement ID" },
            { id: "title", accessorKey: "title", header: "Title" },
            { id: "message", accessorKey: "message", header: "Message" },
            { id: "createdDate", accessorKey: "createdDate", header: "Created date" },
        ],
        searchFields: ["announcementId", "title", "message", "createdDate"],
        initialSorting: [{ id: "createdDate", desc: true }, { id: "announcementId", desc: true }],
    },
    funds: {
        endpoint: "/funds",
        idField: "fundId",
        formFields: ["funeralId", "totalAmount", "targetAmount", "collectedDate"],
        columns: [
            { id: "fundId", accessorKey: "fundId", header: "Fund ID" },
            { id: "funeral", accessorFn: (row, funerals) => funeralLabel(row, funerals), header: "Funeral", enableGlobalFilter: false },
            { id: "totalAmount", accessorKey: "totalAmount", header: "Collected amount", cell: currencyCell() },
            { id: "targetAmount", accessorKey: "targetAmount", header: "Target amount", cell: currencyCell() },
            { id: "collectedDate", accessorKey: "collectedDate", header: "Collection date" },
        ],
        searchFields: ["fundId", "funeralId", (row, funerals) => funeralLabel(row, funerals), "totalAmount", "targetAmount", "collectedDate"],
        initialSorting: [{ id: "collectedDate", desc: true }, { id: "fundId", desc: true }],
        needsFuneralOptions: true,
    },
    payouts: {
        endpoint: "/payouts",
        idField: "payoutId",
        formFields: ["funeralId", "amount", "recipientName", "payoutDate"],
        columns: [
            { id: "payoutId", accessorKey: "payoutId", header: "Payout ID" },
            { id: "funeral", accessorFn: (row) => funeralLabel(row), header: "Funeral", enableGlobalFilter: false },
            { id: "amount", accessorKey: "amount", header: "Amount", cell: currencyCell() },
            { id: "recipientName", accessorKey: "recipientName", header: "Recipient" },
            { id: "payoutDate", accessorKey: "payoutDate", header: "Payout date" },
        ],
        searchFields: ["payoutId", "funeralId", "deceasedName", "amount", "recipientName", "payoutDate", (row) => funeralLabel(row)],
        initialSorting: [{ id: "payoutDate", desc: true }, { id: "payoutId", desc: true }],
        needsFuneralOptions: true,
    },
};

const labels = {
    funeralId: "Funeral",
    deceasedName: "Deceased name",
    familyContact: "Family contact",
    location: "Location",
    announcementDate: "Announcement date",
    funeralDate: "Funeral date",
    status: "Status",
    announcementId: "Announcement ID",
    title: "Title",
    message: "Message",
    createdDate: "Created date",
    fundId: "Fund ID",
    totalAmount: "Collected amount",
    targetAmount: "Target amount",
    collectedDate: "Collection date",
    payoutId: "Payout ID",
    amount: "Amount",
    recipientName: "Recipient",
    payoutDate: "Payout date",
};

const dateFields = new Set(["announcementDate", "funeralDate", "createdDate", "collectedDate", "payoutDate"]);
const numericFields = new Set(["amount", "totalAmount", "targetAmount", "announcementId"]);

function currencyCell() {
    return ({ getValue }) => {
        const value = getValue();
        return value === null || value === undefined || value === ""
            ? "—"
            : <strong>GHS {Number(value).toFixed(2)}</strong>;
    };
}

function funeralLabel(row, funerals = []) {
    const funeralId = row.funeralId ?? row.funeral?.funeralId;
    const funeral = funerals.find((candidate) => Number(candidate.funeralId) === Number(funeralId));
    const deceasedName = row.deceasedName ?? row.funeral?.deceasedName ?? funeral?.deceasedName;
    if (deceasedName && funeralId !== null && funeralId !== undefined) return `${deceasedName} · #${funeralId}`;
    if (deceasedName) return deceasedName;
    if (funeralId !== null && funeralId !== undefined) return `Funeral #${funeralId}`;
    return "—";
}

function recordTitle(title, kind) {
    if (kind === "funds") return "fund collection";
    return title.toLowerCase().replace(/s$/, "").toLowerCase();
}

function WorkflowPage({ kind, title, eyebrow, description }) {
    const workflow = workflows[kind];
    const [rows, setRows] = useState([]);
    const [funerals, setFunerals] = useState([]);
    const [form, setForm] = useState({});
    const [editing, setEditing] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [pendingDelete, setPendingDelete] = useState(null);
    const [deleteBusy, setDeleteBusy] = useState(false);
    const role = localStorage.getItem("role");
    const canWrite = role === "ADMIN" || (role === "SECRETARY" && ["funerals", "announcements"].includes(kind));
    const canDelete = role === "ADMIN" || (role === "SECRETARY" && kind === "announcements");
    const hasActions = canWrite || canDelete;

    const load = async () => {
        setLoading(true);
        setError("");
        try {
            const data = await apiRequest(workflow.endpoint);
            setRows(Array.isArray(data) ? data : []);
            if (workflow.needsFuneralOptions) {
                const funeralData = await apiRequest("/funerals/financial-options");
                setFunerals(Array.isArray(funeralData) ? funeralData : []);
            }
        } catch (loadError) {
            setRows([]);
            if (workflow.needsFuneralOptions) setFunerals([]);
            setError(loadError.message || `Could not load ${title.toLowerCase()}.`);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { load(); }, [kind]); // eslint-disable-line react-hooks/exhaustive-deps

    const reset = () => {
        setForm({});
        setEditing(null);
        setShowForm(false);
    };

    const edit = useCallback((row) => {
        const values = Object.fromEntries(workflow.formFields.map((key) => [
            key,
            key === "funeralId" ? row.funeralId ?? row.funeral?.funeralId ?? "" : row[key] ?? "",
        ]));
        setEditing(row[workflow.idField]);
        setForm(values);
        setShowForm(true);
    }, [workflow]);

    const submit = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError("");
        try {
            const payload = Object.fromEntries(workflow.formFields
                .filter((key) => !(key === "announcementId" && editing))
                .map((key) => {
                    let value = form[key] ?? "";
                    if (numericFields.has(key) || key === "funeralId") value = value === "" ? null : Number(value);
                    if (kind === "payouts" && key === "funeralId") value = value ? { funeralId: value } : null;
                    return [key, value === "" ? null : value];
                }));
            if (kind === "announcements" && !editing) payload.announcementId = Number(form.announcementId);
            await apiRequest(editing ? `${workflow.endpoint}/${editing}` : workflow.endpoint, {
                method: editing ? "PUT" : "POST",
                body: JSON.stringify(payload),
            });
            reset();
            await load();
        } catch (saveError) {
            setError(saveError.message || "Could not save changes.");
        } finally {
            setSaving(false);
        }
    };

    const remove = useCallback((row) => setPendingDelete(row), []);
    const confirmRemove = async () => {
        if (!pendingDelete) return;
        const row = pendingDelete;
        setDeleteBusy(true);
        setError("");
        try {
            await apiRequest(`${workflow.endpoint}/${row[workflow.idField]}`, { method: "DELETE" });
            await load();
        } catch (deleteError) {
            setError(deleteError.message || "Could not delete record.");
        } finally {
            setDeleteBusy(false);
            setPendingDelete(null);
        }
    };

    const getRowId = useCallback((row) => row[workflow.idField], [workflow.idField]);
    const columns = useMemo(() => workflow.columns.map((column) => {
        if (column.id === "funeral" && kind === "funds") {
            return { ...column, accessorFn: (row) => funeralLabel(row, funerals) };
        }
        if (column.id === "funeral" && kind === "payouts") {
            return { ...column, accessorFn: (row) => funeralLabel(row) };
        }
        return column;
    }), [workflow, kind, funerals]);
    const globalSearchFields = useMemo(() => workflow.searchFields.map((field) => (
        typeof field === "function" && kind === "funds" ? (row) => field(row, funerals) : field
    )), [workflow, kind, funerals]);
    const columnFilters = useMemo(() => {
        if (kind !== "funerals") return [];
        const statuses = [...new Set(rows.map((row) => row.status).filter(Boolean))].sort();
        return [{
            id: "status",
            label: "Filter funerals by status",
            allLabel: "All statuses",
            options: statuses.map((status) => ({ value: status, label: status })),
        }];
    }, [kind, rows]);

    const renderActions = useCallback((row) => (
        <>
            {canWrite && <button aria-label={`Edit ${recordTitle(title, kind)} ${row[workflow.idField]}`} className="btn btn-sm btn-outline-primary" onClick={() => edit(row)} type="button">Edit</button>}
            {canDelete && <button aria-label={`Delete ${recordTitle(title, kind)} ${row[workflow.idField]}`} className="btn btn-sm btn-outline-danger" onClick={() => remove(row)} type="button">Delete</button>}
        </>
    ), [canWrite, canDelete, title, kind, workflow.idField, edit, remove]);

    return <section className="page-section">
        <div className="page-heading">
            <div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p className="page-description">{description}</p></div>
            {canWrite && <button className="btn btn-primary page-action" onClick={() => { reset(); setShowForm(true); }} type="button">Add {title.slice(0, -1)}</button>}
        </div>
        {error && <div className="alert alert-danger app-alert" role="alert">{error}</div>}
        {showForm && <div className="card app-card form-card mb-4">
            <div className="card-header app-card-header"><h2>{editing ? `Edit ${recordTitle(title, kind)}` : `New ${recordTitle(title, kind)}`}</h2></div>
            <div className="card-body"><form onSubmit={submit}><div className="row">
                {workflow.formFields.filter((key) => !(key === "announcementId" && editing)).map((key) => <div className={`col-md-${key === "message" ? 12 : 6} mb-3`} key={key}>
                    <label className="form-label" htmlFor={`${kind}-${key}`}>{labels[key]}</label>
                    {key === "funeralId" ? <select className="form-select" id={`${kind}-${key}`} required value={form[key] ?? ""} onChange={(event) => setForm({ ...form, [key]: event.target.value })}><option value="">Choose a funeral</option>{funerals.map((funeral) => <option key={funeral.funeralId} value={funeral.funeralId}>{funeral.deceasedName} · #{funeral.funeralId}</option>)}</select>
                        : key === "message" ? <textarea className="form-control" id={`${kind}-${key}`} required rows="3" value={form[key] ?? ""} onChange={(event) => setForm({ ...form, [key]: event.target.value })} />
                            : <input className="form-control" id={`${kind}-${key}`} required={!(dateFields.has(key) && key === "createdDate")} type={dateFields.has(key) ? "date" : numericFields.has(key) || key === "funeralId" ? "number" : "text"} step={["amount", "totalAmount", "targetAmount"].includes(key) ? "0.01" : undefined} value={form[key] ?? ""} onChange={(event) => setForm({ ...form, [key]: event.target.value })} />}
                </div>)}
            </div><div className="d-flex gap-2"><button className="btn btn-primary" disabled={saving} type="submit">{saving ? "Saving…" : "Save"}</button><button className="btn btn-secondary" onClick={reset} type="button">Cancel</button></div></form></div>
        </div>}
        <div className="card app-card list-card">
            <div className="card-header app-card-header"><div className="list-card-heading"><div>
                <h2>{title} records</h2>
                <p className="table-caption">{loading ? `Loading ${title.toLowerCase()}…` : error ? `${title} unavailable` : `${rows.length} records`}</p>
            </div></div></div>
            <div className="card-body p-0">
                <DataTable
                    columnFilters={columnFilters}
                    columns={columns}
                    data={rows}
                    emptyMessage={`No ${title.toLowerCase()} found.`}
                    error={error}
                    getRowId={getRowId}
                    globalSearchFields={globalSearchFields}
                    initialSorting={workflow.initialSorting}
                    loading={loading}
                    rowActions={hasActions ? renderActions : undefined}
                    searchLabel={`Search ${title.toLowerCase()}`}
                    searchPlaceholder={`Search ${title.toLowerCase()}`}
                    tableLabel={`${title} records`}
                />
            </div>
        </div>
        <ConfirmDialog
            open={Boolean(pendingDelete)}
            title={`Delete this ${recordTitle(title, kind)}?`}
            message="This action cannot be undone. Confirm only if this record should be removed."
            confirmLabel="Delete record"
            busy={deleteBusy}
            onCancel={() => setPendingDelete(null)}
            onConfirm={confirmRemove}
        />
    </section>;
}

export default WorkflowPage;
