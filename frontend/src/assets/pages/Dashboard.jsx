import { useEffect, useMemo, useState } from "react";
import DashboardCard from "../../components/DashboardCard";
import {
    getContributions,
    getFinancialFuneralOptions,
    getFunerals,
    getMembers,
    getPayouts,
} from "../services/api";

const roleSources = {
    ADMIN: {
        members: getMembers,
        contributions: getContributions,
        funerals: getFunerals,
        payouts: getPayouts,
    },
    TREASURER: {
        contributions: getContributions,
        funerals: getFinancialFuneralOptions,
        payouts: getPayouts,
    },
    SECRETARY: { funerals: getFunerals },
    MEMBER: { contributions: getContributions },
};

const unavailableSection = { state: "unavailable", data: [] };
const emptyRecords = [];
const contributionStatusLabels = {
    INITIATED: "Initiated",
    PENDING_PAYMENT: "Pending Payment",
    SUCCESSFUL: "Successful",
    FAILED: "Failed",
    CANCELLED: "Cancelled",
    REFUNDED: "Refunded",
    PARTIALLY_REFUNDED: "Partially Refunded",
};
const paymentMethodLabels = {
    CASH: "Cash",
    MOMO: "Mobile Money",
    MOBILE_MONEY: "Mobile Money",
    BANK: "Bank Transfer",
    BANK_TRANSFER: "Bank Transfer",
};

function localDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function displayDate(value) {
    if (!value) return "Date unavailable";
    const date = new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat("en-GH", {
        day: "numeric",
        month: "short",
        year: "numeric",
    }).format(date);
}

function currency(value) {
    return new Intl.NumberFormat("en-GH", {
        style: "currency",
        currency: "GHS",
        minimumFractionDigits: 2,
    }).format(Number(value) || 0);
}

function contributionMemberName(contribution) {
    const member = contribution.member;
    if (member?.firstName) return `${member.firstName} ${member.lastName || ""}`.trim();
    return contribution.memberId ? `Member #${contribution.memberId}` : "Member";
}

function contributionNetAmount(contribution) {
    return Math.max(0, (Number(contribution.amount) || 0) - (Number(contribution.refundedAmount) || 0));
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

function Dashboard() {
    const role = localStorage.getItem("role") || "";
    const [sections, setSections] = useState({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let mounted = true;
        const sources = roleSources[role] || {};
        const sectionNames = ["members", "contributions", "funerals", "payouts"];

        const load = async () => {
            setLoading(true);
            const results = await Promise.all(sectionNames.map(async (name) => {
                const request = sources[name];
                if (!request) return [name, unavailableSection];
                try {
                    const data = await request();
                    return [name, { state: "ready", data: Array.isArray(data) ? data : [] }];
                } catch (error) {
                    return [name, { state: "error", data: [], message: error.message || "Could not load this information." }];
                }
            }));

            if (mounted) {
                setSections(Object.fromEntries(results));
                setLoading(false);
            }
        };

        load();
        return () => { mounted = false; };
    }, [role]);

    const contributions = sections.contributions?.data ?? emptyRecords;
    const funerals = sections.funerals?.data ?? emptyRecords;
    const payouts = sections.payouts?.data ?? emptyRecords;
    const members = sections.members?.data ?? emptyRecords;

    const recentContributions = useMemo(() => [...contributions]
        .sort((a, b) => String(b.paymentDate || "").localeCompare(String(a.paymentDate || "")))
        .slice(0, 5), [contributions]);

    const upcomingFunerals = useMemo(() => {
        const today = localDateString(new Date());
        return funerals
            .filter((funeral) => funeral.funeralDate && funeral.funeralDate >= today)
            .sort((a, b) => String(a.funeralDate).localeCompare(String(b.funeralDate)))
            .slice(0, 4);
    }, [funerals]);

    const activeFunerals = funerals.filter((funeral) =>
        String(funeral.status || "").trim().toUpperCase() === "ACTIVE"
    ).length;
    const contributionTotal = contributions.reduce((sum, item) => {
        if (item.paymentStatus !== "SUCCESSFUL" && item.paymentStatus !== "PARTIALLY_REFUNDED") return sum;
        return sum + contributionNetAmount(item);
    }, 0);
    const payoutTotal = payouts.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

    const metricValue = (name, format) => {
        const section = sections[name];
        if (loading) return { value: "Loading…", detail: "Fetching authorized records", state: "loading" };
        if (!section || section.state === "unavailable") {
            return { value: "Unavailable", detail: "Not available for your role", state: "unavailable" };
        }
        if (section.state === "error") {
            return { value: "Unavailable", detail: "Could not load this information", state: "error" };
        }
        return { value: format(), detail: "Based on available records", state: "ready" };
    };

    const memberMetric = metricValue("members", () => members.length.toLocaleString());
    const contributionMetricBase = metricValue("contributions", () => currency(contributionTotal));
    const contributionMetric = contributionMetricBase.state === "ready"
        ? { ...contributionMetricBase, detail: "Successful contributions, net of refunds" }
        : contributionMetricBase;
    const funeralMetric = metricValue("funerals", () => activeFunerals.toLocaleString());
    const payoutMetric = metricValue("payouts", () => currency(payoutTotal));
    const recentState = sections.contributions || unavailableSection;
    const funeralState = sections.funerals || unavailableSection;

    return (
        <section className="page-section dashboard-page">
            <div className="page-heading">
                <div>
                    <p className="eyebrow">At a glance</p>
                    <h1>Dashboard</h1>
                    <p className="page-description">A current overview based on the records available to your account.</p>
                </div>
            </div>

            <div className="row dashboard-metrics">
                <DashboardCard title="Total Members" value={memberMetric.value} detail={memberMetric.detail} state={memberMetric.state} icon="iconoir-group" />
                <DashboardCard title={role === "MEMBER" ? "Your Contributions" : "Total Contributions"} value={contributionMetric.value} detail={contributionMetric.detail} state={contributionMetric.state} icon="iconoir-wallet" />
                <DashboardCard title="Active Funerals" value={funeralMetric.value} detail={funeralMetric.detail} state={funeralMetric.state} icon="iconoir-calendar" />
                <DashboardCard title="Total Payouts" value={payoutMetric.value} detail={payoutMetric.detail} state={payoutMetric.state} icon="iconoir-money-square" />
            </div>

            <div className="row dashboard-details">
                <div className="col-xl-7">
                    <div className="card dashboard-panel h-100">
                        <div className="card-header">
                            <div>
                                <h2 className="card-title mb-1">Recent Contributions</h2>
                                <p className="panel-caption mb-0">Latest contribution records available to your account</p>
                            </div>
                        </div>
                        <div className="table-responsive">
                            <table className="table table-hover dashboard-table mb-0">
                                <thead>
                                    <tr><th>Member</th><th>Amount</th><th>Refunded</th><th>Payment date</th><th>Method</th><th>Status</th></tr>
                                </thead>
                                <tbody>
                                    {loading ? (
                                        <tr><td className="table-empty" colSpan="6">Loading contributions…</td></tr>
                                    ) : recentState.state === "unavailable" ? (
                                        <tr><td className="table-empty" colSpan="6">Contribution records are unavailable for this role.</td></tr>
                                    ) : recentState.state === "error" ? (
                                        <tr><td className="table-empty" colSpan="6">{recentState.message}</td></tr>
                                    ) : recentContributions.length ? recentContributions.map((item) => (
                                        <tr key={item.contributionId}>
                                            <td>{contributionMemberName(item)}</td>
                                            <td><strong>{currency(item.amount)}</strong></td>
                                            <td>{Number(item.refundedAmount) > 0 ? currency(item.refundedAmount) : "—"}</td>
                                            <td>{displayDate(item.paymentDate)}</td>
                                            <td><span className="payment-method-pill">{contributionPaymentMethodLabel(item.paymentMethod)}</span></td>
                                            <td><span className="status-badge">{contributionStatusLabel(item.paymentStatus ?? item.status)}</span></td>
                                        </tr>
                                    )) : (
                                        <tr><td className="table-empty" colSpan="6">No contribution records yet.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                <div className="col-xl-5">
                    <div className="card dashboard-panel upcoming-panel h-100">
                        <div className="card-header">
                            <div>
                                <h2 className="card-title mb-1">Upcoming Funerals</h2>
                                <p className="panel-caption mb-0">Scheduled dates from records available to your account</p>
                            </div>
                        </div>
                        <div className="card-body">
                            {loading ? <p className="dashboard-state mb-0">Loading funeral information…</p>
                                : funeralState.state === "unavailable" ? <p className="dashboard-state mb-0">Funeral information is unavailable for this role.</p>
                                    : funeralState.state === "error" ? <p className="dashboard-state dashboard-state-error mb-0">{funeralState.message}</p>
                                        : upcomingFunerals.length ? (
                                            <ul className="upcoming-list">
                                                {upcomingFunerals.map((funeral) => (
                                                    <li className="upcoming-item" key={funeral.funeralId}>
                                                        <span aria-hidden="true" className="upcoming-icon"><i className="iconoir-calendar" /></span>
                                                        <span className="upcoming-copy"><strong>{funeral.deceasedName || `Funeral #${funeral.funeralId}`}</strong><small>{displayDate(funeral.funeralDate)}</small></span>
                                                        {funeral.status && <span className="status-badge">{funeral.status}</span>}
                                                    </li>
                                                ))}
                                            </ul>
                                        ) : <p className="dashboard-state mb-0">No upcoming funerals are listed.</p>}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

export default Dashboard;
