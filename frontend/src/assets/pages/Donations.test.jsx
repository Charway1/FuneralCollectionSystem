import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AppLayout from "../../components/AppLayout";
import Donations from "./Donations";
import {
    createContribution,
    deleteContribution,
    getContributions,
    getPaymentMethods,
    initiatePaymentAttempt,
    updateContribution,
} from "../services/api";

vi.mock("../services/api", () => ({
    createContribution: vi.fn(),
    deleteContribution: vi.fn(),
    getContributions: vi.fn(),
    getPaymentMethods: vi.fn(),
    initiatePaymentAttempt: vi.fn(),
    updateContribution: vi.fn(),
}));

vi.mock("../../components/ConfirmDialog", () => ({
    default: ({ open, title, confirmLabel, busy, onCancel, onConfirm }) => open ? (
        <div aria-label={title} role="dialog">
            <button disabled={busy} onClick={onConfirm} type="button">{confirmLabel}</button>
            <button onClick={onCancel} type="button">Cancel</button>
        </div>
    ) : null,
}));

const contributions = [
    { contributionId: 2, memberId: 11, member: { memberId: 11, firstName: "Ama", lastName: "Mensah" }, amount: 400, paymentDate: "2026-01-05", paymentMethod: "CASH" },
    { contributionId: 9, memberId: 12, member: { memberId: 12, firstName: "Kwame", lastName: "Owusu" }, amount: 125.5, paymentDate: "2026-01-05", paymentMethod: "MOMO" },
    { contributionId: 4, memberId: 13, member: { memberId: 13, firstName: "Esi", lastName: "Amoah" }, amount: 75, paymentDate: "2025-12-30", paymentMethod: "BANK" },
];

function renderDonations(role = "ADMIN") {
    window.localStorage.setItem("token", "mock-token");
    window.localStorage.setItem("role", role);
    return render(<MemoryRouter><Donations /></MemoryRouter>);
}

describe("Donations DataTable integration", () => {
    beforeEach(() => {
        getContributions.mockResolvedValue(contributions);
        getPaymentMethods.mockResolvedValue([]);
        initiatePaymentAttempt.mockResolvedValue({});
        createContribution.mockResolvedValue({});
        updateContribution.mockResolvedValue({});
        deleteContribution.mockResolvedValue("Contribution deleted successfully");
    });

    it("renders the contribution DTO fields and member names", async () => {
        renderDonations();
        const table = await screen.findByRole("table", { name: "Donation records" });

        expect(within(table).getByText("Ama Mensah")).toBeTruthy();
        expect(within(table).getByText("Kwame Owusu")).toBeTruthy();
        expect(within(table).getByText("GHS 400.00")).toBeTruthy();
        expect(within(table).getByText("Mobile Money")).toBeTruthy();
    });

    it("combines global search and payment-method filtering", async () => {
        renderDonations();
        await screen.findByRole("table", { name: "Donation records" });
        fireEvent.change(screen.getByRole("searchbox", { name: "Search donations" }), { target: { value: "Kwame" } });
        fireEvent.change(screen.getByLabelText("Filter donations by payment method"), { target: { value: "MOMO" } });

        expect(screen.getByText("Showing 1–1 of 1 records")).toBeTruthy();
        expect(screen.getByText("Kwame Owusu")).toBeTruthy();
        expect(screen.queryByText("Ama Mensah")).toBeNull();
    });

    it("sorts by payment date descending then contribution ID descending and paginates", async () => {
        const manyContributions = Array.from({ length: 12 }, (_value, index) => ({
            contributionId: index + 1,
            memberId: index + 1,
            member: { memberId: index + 1, firstName: `Member${index + 1}`, lastName: "Test" },
            amount: index + 1,
            paymentDate: index < 3 ? "2026-02-01" : `2026-01-${String(31 - index).padStart(2, "0")}`,
            paymentMethod: "CASH",
        }));
        getContributions.mockResolvedValueOnce(manyContributions);
        renderDonations();
        const table = await screen.findByRole("table", { name: "Donation records" });
        const rows = within(table).getAllByRole("row");

        expect(rows[0].cells[0].textContent).toContain("Contribution ID");
        expect(rows[1].cells[0].textContent).toBe("3");
        expect(rows[2].cells[0].textContent).toBe("2");
        expect(await screen.findByText("Showing 1–10 of 12 records")).toBeTruthy();
        expect(screen.getByRole("button", { name: "Next page" }).disabled).toBe(false);
        expect(screen.getByRole("option", { name: "100" })).toBeTruthy();

        fireEvent.click(screen.getByRole("button", { name: "Next page" }));
        expect(screen.getByText("Page 2 of 2")).toBeTruthy();
        const secondPageIds = within(table).getAllByRole("row").slice(1).map((row) => row.cells[0].textContent);
        expect(secondPageIds).toEqual(["11", "12"]);

        fireEvent.click(screen.getByRole("button", { name: "Previous page" }));
        expect(screen.getByText("Page 1 of 2")).toBeTruthy();
        expect(within(table).getAllByRole("row").slice(1)[0].cells[0].textContent).toBe("3");
        fireEvent.click(screen.getByRole("button", { name: "Last page" }));
        expect(screen.getByText("Page 2 of 2")).toBeTruthy();
        fireEvent.click(screen.getByRole("button", { name: "First page" }));
        expect(screen.getByText("Page 1 of 2")).toBeTruthy();

        fireEvent.click(screen.getByRole("button", { name: "Last page" }));
        fireEvent.change(screen.getByRole("searchbox", { name: "Search donations" }), { target: { value: "Member1" } });
        expect(screen.getByText(/Page 1 of/)).toBeTruthy();
        expect(screen.getByText("Showing 1–4 of 4 records")).toBeTruthy();
    });

    it("shows create, edit and delete controls only for ADMIN", async () => {
        renderDonations("ADMIN");
        const adminTable = await screen.findByRole("table", { name: "Donation records" });
        expect(screen.getByRole("button", { name: "Add Donation" })).toBeTruthy();
        expect(within(adminTable).getByRole("button", { name: "Edit donation 9" })).toBeTruthy();
        expect(within(adminTable).getByRole("button", { name: "Delete donation 9" })).toBeTruthy();

        cleanup();
        renderDonations("TREASURER");
        const treasurerTable = await screen.findByRole("table", { name: "Donation records" });
        expect(screen.queryByRole("button", { name: "Add Donation" })).toBeNull();
        expect(within(treasurerTable).queryByRole("columnheader", { name: "Actions" })).toBeNull();
        expect(within(treasurerTable).queryByRole("button", { name: /Edit donation/ })).toBeNull();
        expect(within(treasurerTable).queryByRole("button", { name: /Delete donation/ })).toBeNull();

        cleanup();
        renderDonations("MEMBER");
        const memberTable = await screen.findByRole("table", { name: "Donation records" });
        expect(screen.getByRole("button", { name: "Add Donation" })).toBeTruthy();
        expect(within(memberTable).queryByRole("columnheader", { name: "Actions" })).toBeNull();
    });

    it("preserves ADMIN creation and edit API workflows", async () => {
        renderDonations("ADMIN");
        await screen.findByRole("table", { name: "Donation records" });
        fireEvent.click(screen.getByRole("button", { name: "Add Donation" }));
        fireEvent.change(document.querySelector('input[name="memberId"]'), { target: { value: "11" } });
        fireEvent.change(document.querySelector('input[name="amount"]'), { target: { value: "42.5" } });
        fireEvent.change(document.querySelector('input[name="paymentDate"]'), { target: { value: "2026-03-04" } });
        fireEvent.change(document.querySelector('select[name="paymentMethod"]'), { target: { value: "BANK" } });
        fireEvent.click(screen.getByRole("button", { name: "Save Donation" }));

        await waitFor(() => expect(createContribution).toHaveBeenCalledWith({
            memberId: 11,
            amount: 42.5,
            paymentDate: "2026-03-04",
            paymentMethod: "BANK",
            paymentStatus: "SUCCESSFUL",
            refundedAmount: 0,
        }));

        fireEvent.click(screen.getByRole("button", { name: "Edit donation 9" }));
        fireEvent.change(document.querySelector('input[name="amount"]'), { target: { value: "150" } });
        fireEvent.click(screen.getByRole("button", { name: "Update Donation" }));
        await waitFor(() => expect(updateContribution).toHaveBeenCalledWith(9, expect.objectContaining({ amount: 150 })));
    });

    it("creates online donations as initiated and starts a Hubtel attempt", async () => {
        getPaymentMethods.mockResolvedValueOnce([{
            providerCode: "HUBTEL",
            methodCode: "HUBTEL_CHECKOUT",
            displayName: "Hubtel Checkout (Mobile Money or Card)",
            currency: "GHS",
        }]);
        createContribution.mockResolvedValueOnce({ contributionId: 81 });
        initiatePaymentAttempt.mockResolvedValueOnce({});
        renderDonations("ADMIN");
        await screen.findByRole("table", { name: "Donation records" });
        fireEvent.click(screen.getByRole("button", { name: "Add Donation" }));
        fireEvent.change(document.querySelector('input[name="memberId"]'), { target: { value: "11" } });
        fireEvent.change(document.querySelector('input[name="amount"]'), { target: { value: "38" } });
        fireEvent.change(document.querySelector('input[name="paymentDate"]'), { target: { value: "2026-05-02" } });
        fireEvent.change(document.querySelector('select[name="paymentMethod"]'), { target: { value: "HUBTEL_CHECKOUT" } });
        fireEvent.click(screen.getByRole("button", { name: "Continue to secure checkout" }));

        await waitFor(() => expect(createContribution).toHaveBeenCalledWith({
            memberId: 11,
            amount: 38,
            paymentDate: "2026-05-02",
            paymentMethod: "HUBTEL_CHECKOUT",
            paymentStatus: "INITIATED",
            refundedAmount: 0,
        }));
        await waitFor(() => expect(initiatePaymentAttempt).toHaveBeenCalledWith(81, {
            providerCode: "HUBTEL",
            methodCode: "HUBTEL_CHECKOUT",
            currency: "GHS",
        }, expect.any(String)));
        expect(await screen.findByText(/Donation #81 was saved, but checkout did not start/i)).toBeTruthy();
    });

    it("lets a MEMBER submit only the existing self-associated workflow and uses only returned rows", async () => {
        getContributions.mockResolvedValueOnce([contributions[0]]);
        renderDonations("MEMBER");
        const table = await screen.findByRole("table", { name: "Donation records" });
        expect(within(table).getByText("Ama Mensah")).toBeTruthy();
        expect(within(table).queryByText("Kwame Owusu")).toBeNull();

        fireEvent.change(screen.getByRole("searchbox", { name: "Search donations" }), { target: { value: "9" } });
        expect(screen.getByText("No records match the current search and filters.")).toBeTruthy();
        expect(screen.queryByText("Kwame Owusu")).toBeNull();

        fireEvent.click(screen.getByRole("button", { name: "Add Donation" }));
        expect(screen.getByText(/Your linked member account/)).toBeTruthy();
        expect(document.querySelector('input[name="memberId"]')).toBeNull();
        fireEvent.change(document.querySelector('input[name="amount"]'), { target: { value: "55" } });
        fireEvent.change(document.querySelector('input[name="paymentDate"]'), { target: { value: "2026-04-02" } });
        fireEvent.click(screen.getByRole("button", { name: "Save Donation" }));

        await waitFor(() => expect(createContribution).toHaveBeenCalledWith({
            memberId: null,
            amount: 55,
            paymentDate: "2026-04-02",
            paymentMethod: "CASH",
            paymentStatus: "INITIATED",
            refundedAmount: 0,
        }));
    });

    it("confirms authorized deletion and preserves cancellation", async () => {
        renderDonations("ADMIN");
        const table = await screen.findByRole("table", { name: "Donation records" });
        fireEvent.click(within(table).getByRole("button", { name: "Delete donation 9" }));
        fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
        expect(deleteContribution).not.toHaveBeenCalled();

        fireEvent.click(within(table).getByRole("button", { name: "Delete donation 9" }));
        fireEvent.click(screen.getByRole("button", { name: "Delete donation" }));
        await waitFor(() => expect(deleteContribution).toHaveBeenCalledWith(9));
    });

    it("shows loading, API error, and empty states", async () => {
        getContributions.mockReturnValueOnce(new Promise(() => {}));
        renderDonations("ADMIN");
        expect(await screen.findByText("Loading records…")).toBeTruthy();

        cleanup();
        getContributions.mockRejectedValueOnce(new Error("Session expired"));
        renderDonations("ADMIN");
        expect(await screen.findByText("Records could not be loaded.")).toBeTruthy();
        expect(screen.getAllByRole("alert").some((alert) => alert.textContent.includes("Session expired"))).toBe(true);

        cleanup();
        getContributions.mockResolvedValueOnce([]);
        renderDonations("ADMIN");
        expect(await screen.findByText("No donations recorded yet.")).toBeTruthy();
    });

    it("keeps Donations unavailable to SECRETARY", async () => {
        window.localStorage.setItem("token", "mock-token");
        window.localStorage.setItem("role", "SECRETARY");
        render(
            <MemoryRouter initialEntries={["/donations"]}>
                <Routes>
                    <Route element={<AppLayout />}>
                        <Route path="/donations" element={<Donations />} />
                        <Route path="/dashboard" element={<h1>Dashboard</h1>} />
                    </Route>
                </Routes>
            </MemoryRouter>,
        );

        expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeTruthy();
        expect(getContributions).not.toHaveBeenCalled();
    });
});
