import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getPaymentAttempt, refreshPaymentAttempt } from "../services/api";

const statusLabels = {
    INITIATED: "Starting payment",
    PENDING: "Payment pending",
    UNKNOWN: "Payment status not confirmed",
    SUCCESSFUL: "Payment successful",
    FAILED: "Payment failed",
    CANCELLED: "Payment cancelled",
};

function PaymentReturn() {
    const [searchParams] = useSearchParams();
    const attemptId = searchParams.get("attemptId");
    const [attempt, setAttempt] = useState(null);
    const [error, setError] = useState("");
    const [checking, setChecking] = useState(true);

    const checkStatus = useCallback(async () => {
        if (!attemptId) {
            setError("The payment reference is missing. Open Donations to check your records.");
            setChecking(false);
            return;
        }
        setChecking(true);
        setError("");
        try {
            const current = await getPaymentAttempt(attemptId);
            if (["SUCCESSFUL", "FAILED", "CANCELLED"].includes(current.status)) {
                setAttempt(current);
                return;
            }
            setAttempt(await refreshPaymentAttempt(attemptId));
        } catch (requestError) {
            setError(requestError.message || "Could not check payment status.");
        } finally {
            setChecking(false);
        }
    }, [attemptId]);

    useEffect(() => {
        // Fetching payment status is an external synchronization; the response updates state asynchronously.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        checkStatus();
    }, [checkStatus]);

    const status = attempt?.status;
    const successful = status === "SUCCESSFUL";
    const unresolved = ["INITIATED", "PENDING", "UNKNOWN"].includes(status);

    return (
        <section className="page-section">
            <div className="page-heading">
                <div>
                    <p className="eyebrow">Secure payment</p>
                    <h1>Payment result</h1>
                    <p className="page-description">We verify payment with the provider before updating your donation record.</p>
                </div>
            </div>

            <div className="card app-card">
                <div className="card-body">
                    {checking && <p role="status">Checking payment status…</p>}
                    {error && <div className="alert alert-danger" role="alert">{error}</div>}
                    {!checking && attempt && (
                        <div className={`alert ${successful ? "alert-success" : unresolved ? "alert-warning" : "alert-danger"}`} role="status">
                            <h2 className="h5">{statusLabels[status] || "Payment status unavailable"}</h2>
                            <p className="mb-0">
                                {successful
                                    ? `GHS ${Number(attempt.grossAmount).toFixed(2)} has been confirmed.`
                                    : unresolved
                                        ? "The provider has not confirmed a final result yet. You can check again shortly; do not submit another payment while this attempt is unresolved."
                                        : attempt.safeFailureReason || "The provider did not complete this payment."}
                            </p>
                        </div>
                    )}
                    <div className="d-flex flex-wrap gap-2">
                        <button className="btn btn-primary" disabled={checking || !attemptId || !unresolved} onClick={checkStatus} type="button">
                            Check payment status
                        </button>
                        <Link className="btn btn-outline-secondary" to="/donations">Return to donations</Link>
                    </div>
                </div>
            </div>
        </section>
    );
}

export default PaymentReturn;
