/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useState } from "react";
import ConfirmDialog from "../../components/ConfirmDialog";
import DataTable from "../../components/DataTable";
import {
    getContributions,
    createContribution,
    updateContribution,
    deleteContribution,
    getPaymentMethods,
    initiatePaymentAttempt,
} from "../services/api";

const paymentMethodFilters = [{
    id: "paymentMethod",
    label: "Filter donations by payment method",
    allLabel: "All methods",
    options: [
        { value: "CASH", label: "Cash" },
        { value: "MOMO", label: "Mobile Money" },
        { value: "BANK", label: "Bank Transfer" },
        { value: "HUBTEL_CHECKOUT", label: "Hubtel Checkout" },
    ],
}];
const paymentMethodLabels = {
    CASH: "Cash",
    MOMO: "Mobile Money",
    MOBILE_MONEY: "Mobile Money",
    BANK: "Bank Transfer",
    BANK_TRANSFER: "Bank Transfer",
    HUBTEL_CHECKOUT: "Hubtel Checkout",
};
const contributionStatusOptions = [
    { value: "INITIATED", label: "Initiated" },
    { value: "PENDING_PAYMENT", label: "Pending Payment" },
    { value: "SUCCESSFUL", label: "Successful" },
    { value: "FAILED", label: "Failed" },
    { value: "CANCELLED", label: "Cancelled" },
    { value: "REFUNDED", label: "Refunded" },
    { value: "PARTIALLY_REFUNDED", label: "Partially Refunded" },
];
const contributionStatusLabels = Object.fromEntries(
    contributionStatusOptions.map(({ value, label }) => [value, label])
);
const contributionFilters = [
    ...paymentMethodFilters,
    {
        id: "paymentStatus",
        label: "Filter donations by status",
        allLabel: "All statuses",
        options: contributionStatusOptions,
    },
];
const contributionSearchFields = [
    "contributionId",
    "memberId",
    "paymentDate",
    "paymentMethod",
    "paymentStatus",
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

function contributionPaymentMethodLabel(value) {
    if (!value) return "—";
    const normalized = String(value).trim().toUpperCase().replace(/[\s-]+/g, "_");
    return paymentMethodLabels[normalized]
        || String(value).trim().toLowerCase().replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}

function contributionStatusLabel(value) {
    if (!value) return "—";
    const normalized = String(value).trim().toUpperCase().replace(/[\s-]+/g, "_");
    return contributionStatusLabels[normalized]
        || String(value).trim().toLowerCase().replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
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
        cell: ({ getValue }) => <span className="payment-method-pill">{contributionPaymentMethodLabel(getValue())}</span>,
    },
    {
        id: "paymentStatus",
        accessorFn: (contribution) => contribution.paymentStatus ?? contribution.status ?? "",
        header: "Status",
        filterFn: "equalsString",
        cell: ({ getValue }) => (
            <span className="status-badge">
                {contributionStatusLabel(getValue())}
            </span>
        ),
    },
    {
        id: "refundedAmount",
        accessorKey: "refundedAmount",
        header: "Refunded amount",
        cell: ({ getValue }) => {
            const amount = Number(getValue() ?? 0);
            return amount > 0 ? `GHS ${amount.toFixed(2)}` : "—";
        },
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
    const [saving, setSaving] = useState(false);
    const [onlinePaymentMethods, setOnlinePaymentMethods] = useState([]);

    const [formData, setFormData] = useState({
        memberId: "",
        amount: "",
        paymentDate: "",
        paymentMethod: "CASH",
        paymentStatus: role === "MEMBER" ? "INITIATED" : "SUCCESSFUL",
        refundedAmount: "0",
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
        getPaymentMethods("GHS")
            .then((methods) => setOnlinePaymentMethods(Array.isArray(methods) ? methods : []))
            .catch(() => setOnlinePaymentMethods([]));
    }, []);


    // Handle input changes
    const handleChange = (event) => {

        const { name, value } = event.target;

        setFormData((current) => {
            if (name === "paymentMethod" && value === "HUBTEL_CHECKOUT") {
                return { ...current, paymentMethod: value, paymentStatus: "INITIATED", refundedAmount: "0" };
            }
            if (name === "paymentStatus") {
                return {
                    ...current,
                    paymentStatus: value,
                    refundedAmount: value === "REFUNDED"
                        ? current.amount
                        : value === "PARTIALLY_REFUNDED"
                            ? current.refundedAmount
                            : "0",
                };
            }
            if (name === "amount" && current.paymentStatus === "REFUNDED") {
                return { ...current, amount: value, refundedAmount: value };
            }
            return { ...current, [name]: value };
        });
    };


    // Reset form
    const resetForm = () => {

        setFormData({
            memberId: "",
            amount: "",
            paymentDate: "",
            paymentMethod: "CASH",
            paymentStatus: role === "MEMBER" ? "INITIATED" : "SUCCESSFUL",
            refundedAmount: "0",
        });

        setEditingId(null);
        setShowForm(false);
    };


    // Submit
    const handleSubmit = async (event) => {

        event.preventDefault();
        const useOnlineCheckout = !editingId && formData.paymentMethod === "HUBTEL_CHECKOUT";
        let createdContributionId = null;

        try {

            setError("");
            setSaving(true);

            const contributionData = {
                memberId: role === "MEMBER" ? null : Number(formData.memberId),
                amount: Number(formData.amount),
                paymentDate: formData.paymentDate,
                paymentMethod: formData.paymentMethod,
                paymentStatus: useOnlineCheckout || role === "MEMBER" ? "INITIATED" : formData.paymentStatus,
                refundedAmount: useOnlineCheckout || role === "MEMBER" ? 0 : Number(formData.refundedAmount || 0),
            };

            if (editingId) {
                await updateContribution(
                    editingId,
                    contributionData
                );
            } else {
                const contribution = await createContribution(contributionData);
                createdContributionId = contribution?.contributionId;
                if (useOnlineCheckout) {
                    if (!createdContributionId) {
                        throw new Error("The donation was saved, but its payment reference was not returned.");
                    }
                    const paymentAttempt = await initiatePaymentAttempt(createdContributionId, {
                        providerCode: "HUBTEL",
                        methodCode: "HUBTEL_CHECKOUT",
                        currency: "GHS",
                    }, globalThis.crypto?.randomUUID?.() || `donation-${Date.now()}-${Math.random().toString(36).slice(2)}`);
                    if (!paymentAttempt?.checkoutUrl) {
                        throw new Error("The donation was saved, but checkout is not ready. Check its payment status before trying again.");
                    }
                    await loadContributions();
                    resetForm();
                    window.location.assign(paymentAttempt.checkoutUrl);
                    return;
                }
            }

            await loadContributions();
            resetForm();

        } catch (err) {

            console.error(err);
            if (createdContributionId) {
                await loadContributions();
                resetForm();
                setError(`Donation #${createdContributionId} was saved, but checkout did not start. ${err.message || "Check its status before retrying."}`);
            } else {
                setError(err.message || "Failed to save donation");
            }

        } finally {
            setSaving(false);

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
                contribution.paymentMethod || "CASH",

            paymentStatus:
                contribution.paymentStatus || contribution.status || "SUCCESSFUL",

            refundedAmount:
                contribution.refundedAmount ?? "0",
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

    const isOnlineCheckout = !editingId && formData.paymentMethod === "HUBTEL_CHECKOUT";
    const hubtelCheckoutEnabled = onlinePaymentMethods.some((method) => method.providerCode === "HUBTEL"
        && method.methodCode === "HUBTEL_CHECKOUT"
        && method.currency === "GHS");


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
                                    <p className="form-control-plaintext mb-0">Your linked member account. New entries start as Initiated for administrator review.</p>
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

                                        {hubtelCheckoutEnabled && !editingId && (
                                            <option value="HUBTEL_CHECKOUT">Hubtel Checkout (Mobile Money or Card)</option>
                                        )}

                                    </select>
                                    {!hubtelCheckoutEnabled && (
                                        <small className="form-text text-muted">Online checkout is not configured in this environment yet.</small>
                                    )}

                                </div>

                                {canManage && !isOnlineCheckout && <div className="col-md-6 mb-3">
                                    <label className="form-label" htmlFor="donation-payment-status">Payment status</label>
                                    <select
                                        className="form-select"
                                        id="donation-payment-status"
                                        name="paymentStatus"
                                        onChange={handleChange}
                                        value={formData.paymentStatus}
                                    >
                                        {contributionStatusOptions.map(({ value, label }) => (
                                            <option key={value} value={value}>{label}</option>
                                        ))}
                                    </select>
                                </div>}

                                {canManage && ["REFUNDED", "PARTIALLY_REFUNDED"].includes(formData.paymentStatus) && (
                                    <div className="col-md-6 mb-3">
                                        <label className="form-label" htmlFor="donation-refunded-amount">Refunded amount (GHS)</label>
                                        <input
                                            className="form-control"
                                            id="donation-refunded-amount"
                                            max={formData.amount || undefined}
                                            min="0.01"
                                            name="refundedAmount"
                                            onChange={handleChange}
                                            readOnly={formData.paymentStatus === "REFUNDED"}
                                            required
                                            step="0.01"
                                            type="number"
                                            value={formData.refundedAmount}
                                        />
                                        <small className="text-muted">
                                            A fully refunded donation must match the original amount.
                                        </small>
                                    </div>
                                )}

                            </div>


                            <div className="d-flex gap-2">

                                <button
                                    type="submit"
                                    className="btn btn-primary"
                                    disabled={saving}
                                >
                                    {saving ? "Starting…" : isOnlineCheckout ? "Continue to secure checkout" : editingId
                                        ? "Update Donation"
                                        : "Save Donation"}
                                </button>

                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    disabled={saving}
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
                        columnFilters={contributionFilters}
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
