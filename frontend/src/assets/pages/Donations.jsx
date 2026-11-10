/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useState } from "react";
import ConfirmDialog from "../../components/ConfirmDialog";
import DataTable from "../../components/DataTable";
import {
    getContributions,
    createContribution,
    updateContribution,
    deleteContribution
} from "../services/api";

const paymentMethodFilters = [{
    id: "paymentMethod",
    label: "Filter donations by payment method",
    allLabel: "All methods",
    options: [
        { value: "CASH", label: "Cash" },
        { value: "MOMO", label: "Mobile money" },
        { value: "BANK", label: "Bank transfer" },
    ],
}];
const contributionSearchFields = [
    "contributionId",
    "memberId",
    "paymentDate",
    "paymentMethod",
    contributionMemberName,
];

function contributionMemberName(contribution) {
    const firstName = contribution.member?.firstName || "";
    const lastName = contribution.member?.lastName || "";
    return `${firstName} ${lastName}`.trim();
}

function contributionMemberLabel(contribution) {
    return contributionMemberName(contribution)
        || (contribution.memberId !== null && contribution.memberId !== undefined
            ? `Member #${contribution.memberId}`
            : "—");
}

function getContributionRowId(contribution) {
    return contribution.contributionId;
}

const contributionColumns = [
    { id: "contributionId", accessorKey: "contributionId", header: "Contribution ID" },
    {
        id: "member",
        accessorFn: contributionMemberLabel,
        header: "Member",
        enableGlobalFilter: false,
    },
    {
        id: "amount",
        accessorKey: "amount",
        header: "Amount",
        cell: ({ getValue }) => <strong>GHS {Number(getValue() ?? 0).toFixed(2)}</strong>,
    },
    { id: "paymentDate", accessorKey: "paymentDate", header: "Payment date" },
    {
        id: "paymentMethod",
        accessorKey: "paymentMethod",
        header: "Payment method",
        filterFn: "equalsString",
        cell: ({ getValue }) => <span className="payment-method-pill">{getValue() || "—"}</span>,
    },
];

function Donations() {

    const role = localStorage.getItem("role");
    const canManage = role === "ADMIN";
    const canSubmit = role === "ADMIN" || role === "MEMBER";

    const [contributions, setContributions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [pendingDeleteId, setPendingDeleteId] = useState(null);
    const [deleteBusy, setDeleteBusy] = useState(false);

    const [formData, setFormData] = useState({
        memberId: "",
        amount: "",
        paymentDate: "",
        paymentMethod: "CASH"
    });

    // Load contributions
    const loadContributions = async () => {

        try {

            setLoading(true);
            setError("");

            const data = await getContributions();

            setContributions(data);

        } catch (err) {

            console.error(err);

            setError(
                err.message ||
                "Failed to load donations"
            );

        } finally {

            setLoading(false);

        }
    };


    useEffect(() => {
        loadContributions();
    }, []);


    // Handle input changes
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
            memberId: "",
            amount: "",
            paymentDate: "",
            paymentMethod: "CASH"
        });

        setEditingId(null);
        setShowForm(false);
    };


    // Submit
    const handleSubmit = async (event) => {

        event.preventDefault();

        try {

            setError("");

            const contributionData = {
                memberId: role === "MEMBER" ? null : Number(formData.memberId),
                amount: Number(formData.amount),
                paymentDate: formData.paymentDate,
                paymentMethod: formData.paymentMethod
            };


            if (editingId) {

                await updateContribution(
                    editingId,
                    contributionData
                );

            } else {

                await createContribution(
                    contributionData
                );

            }


            await loadContributions();

            resetForm();

        } catch (err) {

            console.error(err);

            setError(
                err.message ||
                "Failed to save donation"
            );

        }
    };


    // Edit
    const handleEdit = useCallback((contribution) => {

        setFormData({
            memberId:
                contribution.memberId ||
                contribution.member?.memberId ||
                "",

            amount:
                contribution.amount || "",

            paymentDate:
                contribution.paymentDate || "",

            paymentMethod:
                contribution.paymentMethod || "CASH"
        });

        setEditingId(
            contribution.contributionId
        );

        setShowForm(true);
    }, []);


    // Delete
    const handleDelete = useCallback((id) => {
        setPendingDeleteId(id);
    }, []);

    const confirmDelete = async () => {
        if (!pendingDeleteId) return;
        const id = pendingDeleteId;
        setDeleteBusy(true);
        try {

            await deleteContribution(id);

            await loadContributions();

        } catch (err) {

            console.error(err);

            setError(
                err.message ||
                "Failed to delete donation"
            );
        } finally {
            setDeleteBusy(false);
            setPendingDeleteId(null);
        }
    };

    const renderContributionActions = useCallback((contribution) => (
        <>
            <button
                aria-label={`Edit donation ${contribution.contributionId}`}
                className="btn btn-sm btn-outline-primary"
                onClick={() => handleEdit(contribution)}
                type="button"
            >
                Edit
            </button>
            <button
                aria-label={`Delete donation ${contribution.contributionId}`}
                className="btn btn-sm btn-outline-danger"
                onClick={() => handleDelete(contribution.contributionId)}
                type="button"
            >
                Delete
            </button>
        </>
    ), [handleDelete, handleEdit]);


    return (
        <section className="page-section">
            <div className="page-heading">
                <div>
                    <p className="eyebrow">Financial records</p>
                    <h1>Donations</h1>
                    <p className="page-description">
                        Record and manage member contributions.
                    </p>
                </div>
                {canSubmit && <button
                    className="btn btn-primary page-action"
                    onClick={() => {
                        resetForm();
                        setShowForm(true);
                    }}
                >
                    <i aria-hidden="true" className="iconoir-hand-cash me-2"></i>
                    Add Donation
                </button>}

            </div>


            {/* Error */}
            {error && (

                <div className="alert alert-danger app-alert" role="alert">
                    {error}
                </div>

            )}


            {/* Form */}
            {showForm && (

                <div className="card app-card form-card mb-4">

                    <div className="card-header app-card-header">

                        <h5 className="mb-0 fw-bold">
                            {editingId
                                ? "Edit Donation"
                                : "Record Donation"}
                        </h5>

                    </div>


                    <div className="card-body">

                        <form onSubmit={handleSubmit}>

                            <div className="row">

                                {role !== "MEMBER" && <div className="col-md-6 mb-3">

                                    <label className="form-label">
                                        Member ID
                                    </label>

                                    <input
                                        type="number"
                                        name="memberId"
                                        className="form-control"
                                        value={formData.memberId}
                                        onChange={handleChange}
                                        required
                                    />

                                    <small className="text-muted">
                                        Enter the member's ID.
                                    </small>

                                </div>}

                                {role === "MEMBER" && <div className="col-md-6 mb-3">
                                    <label className="form-label">Member</label>
                                    <p className="form-control-plaintext mb-0">Your linked member account</p>
                                </div>}


                                <div className="col-md-6 mb-3">

                                    <label className="form-label">
                                        Amount
                                    </label>

                                    <input
                                        type="number"
                                        name="amount"
                                        className="form-control"
                                        step="0.01"
                                        min="0"
                                        value={formData.amount}
                                        onChange={handleChange}
                                        required
                                    />

                                </div>


                                <div className="col-md-6 mb-3">

                                    <label className="form-label">
                                        Payment Date
                                    </label>

                                    <input
                                        type="date"
                                        name="paymentDate"
                                        className="form-control"
                                        value={formData.paymentDate}
                                        onChange={handleChange}
                                        required
                                    />

                                </div>


                                <div className="col-md-6 mb-3">

                                    <label className="form-label">
                                        Payment Method
                                    </label>

                                    <select
                                        name="paymentMethod"
                                        className="form-select"
                                        value={formData.paymentMethod}
                                        onChange={handleChange}
                                    >

                                        <option value="CASH">
                                            Cash
                                        </option>

                                        <option value="MOMO">
                                            Mobile Money
                                        </option>

                                        <option value="BANK">
                                            Bank Transfer
                                        </option>

                                    </select>

                                </div>

                            </div>


                            <div className="d-flex gap-2">

                                <button
                                    type="submit"
                                    className="btn btn-primary"
                                >
                                    {editingId
                                        ? "Update Donation"
                                        : "Save Donation"}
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


            {/* Table */}
            <div className="card app-card list-card">
                <div className="card-header app-card-header">
                    <div className="list-card-heading">
                        <div>
                            <h2>Donation records</h2>
                            <p className="table-caption">Contributions returned for your account</p>
                        </div>
                    </div>
                </div>
                <div className="card-body p-0">
                    <DataTable
                        columnFilters={paymentMethodFilters}
                        columns={contributionColumns}
                        data={contributions}
                        emptyMessage="No donations recorded yet."
                        error={error}
                        getRowId={getContributionRowId}
                        globalSearchFields={contributionSearchFields}
                        initialSorting={[
                            { id: "paymentDate", desc: true },
                            { id: "contributionId", desc: true },
                        ]}
                        loading={loading}
                        rowActions={canManage ? renderContributionActions : undefined}
                        searchLabel="Search donations"
                        searchPlaceholder="Search by contribution, member, date or payment method"
                        tableLabel="Donation records"
                    />
                </div>

            </div>

            <ConfirmDialog
                open={Boolean(pendingDeleteId)}
                title="Delete this donation?"
                message="This will remove the selected donation record. Confirm only if this correction is authorized."
                confirmLabel="Delete donation"
                busy={deleteBusy}
                onCancel={() => setPendingDeleteId(null)}
                onConfirm={confirmDelete}
            />
        </section>
    );
}

export default Donations;
