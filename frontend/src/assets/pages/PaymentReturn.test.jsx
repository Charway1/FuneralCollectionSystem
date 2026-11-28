import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PaymentReturn from "./PaymentReturn";
import { getPaymentAttempt, refreshPaymentAttempt } from "../services/api";

vi.mock("../services/api", () => ({
    getPaymentAttempt: vi.fn(),
    refreshPaymentAttempt: vi.fn(),
}));

describe("PaymentReturn", () => {
    beforeEach(() => {
        getPaymentAttempt.mockResolvedValue({ status: "PENDING", grossAmount: 25 });
        refreshPaymentAttempt.mockResolvedValue({ status: "SUCCESSFUL", grossAmount: 25 });
    });

    it("checks the provider and shows only a confirmed successful result", async () => {
        render(
            <MemoryRouter initialEntries={["/payment-return?attemptId=42&checkoutid=ignored"]}>
                <Routes>
                    <Route path="/payment-return" element={<PaymentReturn />} />
                </Routes>
            </MemoryRouter>,
        );

        await waitFor(() => expect(refreshPaymentAttempt).toHaveBeenCalledWith("42"));
        expect(await screen.findByText("Payment successful")).toBeTruthy();
        expect(screen.getByText("GHS 25.00 has been confirmed.")).toBeTruthy();
    });

    it("keeps unresolved payments clearly marked as pending", async () => {
        refreshPaymentAttempt.mockResolvedValueOnce({
            status: "PENDING",
            grossAmount: 25,
            safeFailureReason: "Hubtel has not confirmed payment yet.",
        });
        render(
            <MemoryRouter initialEntries={["/payment-return?attemptId=42"]}>
                <Routes>
                    <Route path="/payment-return" element={<PaymentReturn />} />
                </Routes>
            </MemoryRouter>,
        );

        expect(await screen.findByText("Payment pending")).toBeTruthy();
        expect(screen.getByText(/do not submit another payment while this attempt is unresolved/i)).toBeTruthy();
    });
});
