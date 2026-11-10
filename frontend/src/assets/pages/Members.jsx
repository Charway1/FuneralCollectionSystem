/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useState } from "react";
import ConfirmDialog from "../../components/ConfirmDialog";
import DataTable from "../../components/DataTable";
import {
    getMembers,
    createMember,
    updateMember,
    updateMemberStatus
} from "../services/api";

const memberCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

function compareMemberValue(leftValue, rightValue) {
    const leftMissing = leftValue === null || leftValue === undefined || String(leftValue).trim() === "";
    const rightMissing = rightValue === null || rightValue === undefined || String(rightValue).trim() === "";
    if (leftMissing && rightMissing) return 0;
    if (leftMissing) return 1;
    if (rightMissing) return -1;
    if (typeof leftValue === "number" && typeof rightValue === "number") return leftValue - rightValue;
    return memberCollator.compare(String(leftValue), String(rightValue));
}

function compareMemberNames(rowA, rowB) {
    return compareMemberValue(rowA.original.lastName, rowB.original.lastName)
        || compareMemberValue(rowA.original.firstName, rowB.original.firstName)
        || compareMemberValue(rowA.original.memberId, rowB.original.memberId);
}

function getMemberRowId(member) {
    return member.memberId;
}

const memberColumns = [
    { id: "memberId", accessorKey: "memberId", header: "#", enableGlobalFilter: true, sortFn: (rowA, rowB) => compareMemberValue(rowA.original.memberId, rowB.original.memberId) },
    {
        id: "name",
        accessorFn: (member) => {
            const firstName = String(member.firstName || "").trim();
            const lastName = String(member.lastName || "").trim();
            return firstName && lastName ? `${firstName} ${lastName}` : undefined;
        },
        header: "Name",
        enableGlobalFilter: true,
        sortFn: compareMemberNames,
        cell: ({ row }) => <strong>{row.original.firstName} {row.original.lastName}</strong>,
    },
    { id: "phone", accessorKey: "phone", header: "Phone", enableGlobalFilter: true },
    { id: "address", accessorKey: "address", header: "Address", enableGlobalFilter: true },
    { id: "joinDate", accessorKey: "joinDate", header: "Join Date", enableGlobalFilter: false },
    {
        id: "status",
        accessorKey: "status",
        header: "Status",
        enableGlobalFilter: false,
        filterFn: "equalsString",
        cell: ({ getValue }) => (
            <span className={`status-badge ${getValue() === "ACTIVE" ? "status-active" : "status-inactive"}`}>
                {getValue() || "—"}
            </span>
        ),
    },
];

function Members() {

    const [members, setMembers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [pendingStatusChange, setPendingStatusChange] = useState(null);
    const [statusChangeBusy, setStatusChangeBusy] = useState(false);

    const [formData, setFormData] = useState({
        firstName: "",
        lastName: "",
        phone: "",
        address: "",
        joinDate: "",
        status: "INACTIVE"
    });

    // Load members
    const loadMembers = async () => {

        try {

            setLoading(true);
            setError("");

            const data = await getMembers();

            setMembers(data);

        } catch (err) {

            console.error(err);
            setError(err.message || "Failed to load members");

        } finally {

            setLoading(false);

        }
    };

    useEffect(() => {
        loadMembers();
    }, []);


    // Handle form changes
    const handleChange = (event) => {

        const { name, value } = event.target;

        setFormData({
            ...formData,
            [name]: value
        });
    };


    // Reset form
    const resetForm = () => {

        setFormData({
            firstName: "",
            lastName: "",
            phone: "",
            address: "",
            joinDate: "",
            status: "INACTIVE"
        });

        setEditingId(null);
        setShowForm(false);
    };


    // Submit form
    const handleSubmit = async (event) => {

        event.preventDefault();

        try {

            setError("");

            if (editingId) {

                await updateMember(editingId, formData);

            } else {

                await createMember(formData);

            }

            await loadMembers();

            resetForm();

        } catch (err) {

            console.error(err);
            setError(err.message || "Failed to save member");

        }
    };


    // Edit member
    const handleEdit = useCallback((member) => {

        setFormData({
            firstName: member.firstName || "",
            lastName: member.lastName || "",
            phone: member.phone || "",
            address: member.address || "",
            joinDate: member.joinDate || "",
            status: member.status || "ACTIVE"
        });

        setEditingId(member.memberId);
        setShowForm(true);
    }, []);


    // Activate or deactivate member
const handleStatusChange = useCallback((member) => {

    const newStatus =
        member.status === "ACTIVE"
            ? "INACTIVE"
            : "ACTIVE";

    const action =
        newStatus === "ACTIVE"
            ? "activate"
            : "deactivate";

    setPendingStatusChange({ member, newStatus, action });
}, []);

    const renderMemberActions = useCallback((member) => (
        <>
            <button
                aria-label={`Edit ${member.firstName} ${member.lastName}`}
                className="btn btn-sm btn-outline-primary"
                onClick={() => handleEdit(member)}
                type="button"
            >
                Edit
            </button>
            <button
                aria-label={`${member.status === "ACTIVE" ? "Deactivate" : "Activate"} ${member.firstName} ${member.lastName}`}
                className={`btn btn-sm ${member.status === "ACTIVE" ? "btn-outline-danger" : "btn-outline-success"}`}
                onClick={() => handleStatusChange(member)}
                type="button"
            >
                {member.status === "ACTIVE" ? "Deactivate" : "Activate"}
            </button>
        </>
    ), [handleEdit, handleStatusChange]);

const confirmStatusChange = async () => {
    if (!pendingStatusChange) return;
    const { member, newStatus, action } = pendingStatusChange;
    setStatusChangeBusy(true);
    try {

        setError("");

        await updateMemberStatus(member.memberId, newStatus);

        await loadMembers();

    } catch (err) {

        console.error(err);

        setError(
            err.message ||
            `Failed to ${action} member`
        );
    } finally {
        setStatusChangeBusy(false);
        setPendingStatusChange(null);
    }
};

    return (
        <section className="page-section">
            <div className="page-heading">
                <div>
                    <p className="eyebrow">Directory</p>
                    <h1>Members</h1>
                    <p className="page-description">
                        Manage members of the funeral collection group.
                    </p>
                </div>
                <button
                    className="btn btn-primary page-action"
                    onClick={() => {
                        resetForm();
                        setShowForm(true);
                    }}
                >
                    <i aria-hidden="true" className="iconoir-user-plus me-2"></i>
                    Add Member
                </button>

            </div>


            {/* Error */}
            {error && (
                <div className="alert alert-danger app-alert" role="alert">
                    {error}
                </div>
            )}


            {/* Add/Edit Form */}
            {showForm && (

                <div className="card app-card form-card mb-4">

                    <div className="card-header app-card-header">

                        <h5 className="mb-0 fw-bold">
                            {editingId ? "Edit Member" : "Add New Member"}
                        </h5>

                    </div>

                    <div className="card-body">

                        <form onSubmit={handleSubmit}>

                            <div className="row">

                                <div className="col-md-6 mb-3">

                                    <label className="form-label">
                                        First Name
                                    </label>

                                    <input
                                        type="text"
                                        name="firstName"
                                        className="form-control"
                                        value={formData.firstName}
                                        onChange={handleChange}
                                        required
                                    />

                                </div>


                                <div className="col-md-6 mb-3">

                                    <label className="form-label">
                                        Last Name
                                    </label>

                                    <input
                                        type="text"
                                        name="lastName"
                                        className="form-control"
                                        value={formData.lastName}
                                        onChange={handleChange}
                                        required
                                    />

                                </div>


                                <div className="col-md-6 mb-3">

                                    <label className="form-label">
                                        Phone
                                    </label>

                                    <input
                                        type="text"
                                        name="phone"
                                        className="form-control"
                                        value={formData.phone}
                                        onChange={handleChange}
                                    />

                                </div>


                                <div className="col-md-6 mb-3">

                                    <label className="form-label">
                                        Address
                                    </label>

                                    <input
                                        type="text"
                                        name="address"
                                        className="form-control"
                                        value={formData.address}
                                        onChange={handleChange}
                                    />

                                </div>


                                <div className="col-md-6 mb-3">

                                    <label className="form-label">
                                        Join Date
                                    </label>

                                    <input
                                        type="date"
                                        name="joinDate"
                                        className="form-control"
                                        value={formData.joinDate}
                                        onChange={handleChange}
                                    />

                                </div>


                                <div className="col-md-6 mb-3">

                                    <label className="form-label">
                                        Status
                                    </label>

                                    <select
                                        name="status"
                                        className="form-select"
                                        value={formData.status}
                                        onChange={handleChange}
                                    >

                                        <option value="ACTIVE">
                                            Active
                                        </option>

                                        <option value="INACTIVE">
                                            Inactive
                                        </option>

                                    </select>

                                </div>

                            </div>


                            <div className="d-flex gap-2">

                                <button
                                    type="submit"
                                    className="btn btn-primary"
                                >
                                    {editingId ? "Update Member" : "Save Member"}
                                </button>

                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={resetForm}
                                >
                                    Cancel
                                </button>

                            </div>

                        </form>

                    </div>

                </div>
            )}


            {/* Members Table */}
            <div className="card app-card list-card">
                <div className="card-header app-card-header">
                    <div className="list-card-heading">
                        <div>
                            <h2>Member directory</h2>
                            <p className="table-caption">Member records and current status</p>
                        </div>
                    </div>
                </div>
                <div className="card-body p-0">
                    <DataTable
                        columnFilters={[{
                            id: "status",
                            label: "Filter members by status",
                            allLabel: "All statuses",
                            options: [
                                { value: "ACTIVE", label: "Active" },
                                { value: "INACTIVE", label: "Inactive" },
                            ],
                        }]}
                        columns={memberColumns}
                        data={members}
                        emptyMessage="No members found."
                        error={error}
                        getRowId={getMemberRowId}
                        globalSearchFields={["memberId", "firstName", "lastName", "phone", "address"]}
                        initialSorting={[{ id: "name", desc: false }]}
                        loading={loading}
                        rowActions={renderMemberActions}
                        searchLabel="Search members"
                        searchPlaceholder="Search members"
                        tableLabel="Member directory"
                    />
                </div>
            </div>

            <ConfirmDialog
                open={Boolean(pendingStatusChange)}
                title={`${pendingStatusChange?.action === "activate" ? "Activate" : "Deactivate"} member?`}
                message={`This will ${pendingStatusChange?.action || "change the status of"} ${pendingStatusChange?.member?.firstName || "this member"} ${pendingStatusChange?.member?.lastName || ""}. Their existing records will be preserved.`}
                confirmLabel={pendingStatusChange?.action === "activate" ? "Activate member" : "Deactivate member"}
                busy={statusChangeBusy}
                onCancel={() => setPendingStatusChange(null)}
                onConfirm={confirmStatusChange}
            />
        </section>
    );
}

export default Members;
