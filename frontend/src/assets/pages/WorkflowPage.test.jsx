import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AppLayout from "../../components/AppLayout";
import WorkflowPage from "./WorkflowPage";
import { apiRequest } from "../services/api";

vi.mock("../services/api", () => ({ apiRequest: vi.fn() }));

vi.mock("../../components/ConfirmDialog", () => ({
    default: ({ open, title, message, confirmLabel, busy, onCancel, onConfirm }) => open ? (
        <div aria-label={title} role="dialog">
            <p>{message}</p>
            <button disabled={busy} onClick={onConfirm} type="button">{confirmLabel}</button>
            <button onClick={onCancel} type="button">Cancel</button>
        </div>
    ) : null,
}));

const workflowInfo = {
    funerals: { title: "Funerals", id: "funeralId", endpoint: "/funerals", search: "Deceased 12", identity: "Deceased 12", date: "funeralDate" },
    announcements: { title: "Announcements", id: "announcementId", endpoint: "/announcements", search: "Notice 12", identity: "Notice 12", date: "createdDate" },
    funds: { title: "Fund Collections", id: "fundId", endpoint: "/funds", search: "Deceased 12", identity: "Deceased 12 · #12", date: "collectedDate" },
    payouts: { title: "Payouts", id: "payoutId", endpoint: "/payouts", search: "Deceased 12", identity: "Deceased 12 · #12", date: "payoutDate" },
};

const funeralOptions = Array.from({ length: 12 }, (_value, index) => ({
    funeralId: index + 1,
    deceasedName: `Deceased ${index + 1}`,
    funeralDate: `2026-04-${String(index + 1).padStart(2, "0")}`,
    status: "ACTIVE",
}));

function rowsFor(kind, count = 12) {
    return Array.from({ length: count }, (_value, index) => {
        const id = index + 1;
        const date = id >= 11 ? "2026-05-01" : `2026-04-${String(id).padStart(2, "0")}`;
        if (kind === "funerals") return {
            funeralId: id,
            deceasedName: `Deceased ${id}`,
            familyContact: `Contact ${id}`,
            location: `Town ${id}`,
            announcementDate: date,
            funeralDate: date,
            status: id % 2 === 0 ? "ACTIVE" : "INACTIVE",
        };
        if (kind === "announcements") return {
            announcementId: id,
            title: `Notice ${id}`,
            message: `Community message ${id}`,
            createdDate: date,
        };
        if (kind === "funds") return {
            fundId: id,
            funeralId: id,
            totalAmount: id * 100,
            targetAmount: id * 200,
            collectedDate: date,
        };
        return {
            payoutId: id,
            funeralId: id,
            deceasedName: `Deceased ${id}`,
            amount: id * 50,
            recipientName: `Recipient ${id}`,
            payoutDate: date,
        };
    });
}

function setApiFor(kind, records = rowsFor(kind)) {
    const { endpoint } = workflowInfo[kind];
    apiRequest.mockImplementation((path, options = {}) => {
        if (options.method) return Promise.resolve(null);
        if (path === endpoint) return Promise.resolve(records);
        if (path === "/funerals/financial-options") return Promise.resolve(funeralOptions);
        return Promise.resolve([]);
    });
}

function renderWorkflow(kind, role = "ADMIN") {
    window.localStorage.setItem("token", "synthetic-token");
    window.localStorage.setItem("role", role);
    const info = workflowInfo[kind];
    return render(
        <MemoryRouter>
            <WorkflowPage kind={kind} title={info.title} eyebrow="Test" description="Synthetic workflow records." />
        </MemoryRouter>,
    );
}

async function waitForLoaded() {
    return screen.findByText("Showing 1–10 of 12 records");
}

describe.each(Object.keys(workflowInfo))("%s workflow table", (kind) => {
    const info = workflowInfo[kind];

    beforeEach(() => setApiFor(kind));

    it("renders its API fields, default date sort, and search results", async () => {
        renderWorkflow(kind);
        const table = await screen.findByRole("table", { name: `${info.title} records` });
        await waitForLoaded(kind);
        const rows = within(table).getAllByRole("row").slice(1);
        expect(rows[0].cells[0].textContent).toBe("12");
        expect(rows[1].cells[0].textContent).toBe("11");
        expect(within(table).getByText(info.identity)).toBeTruthy();
        if (kind === "funds") {
            expect(within(table).getAllByText((_, element) => element.tagName === "STRONG" && element.textContent === "GHS 1200.00").length).toBeGreaterThan(0);
            expect(within(table).getByText((_, element) => element.tagName === "STRONG" && element.textContent === "GHS 2400.00")).toBeTruthy();
        }
        if (kind === "payouts") expect(within(table).getByText((_, element) => element.tagName === "STRONG" && element.textContent === "GHS 600.00")).toBeTruthy();

        fireEvent.change(screen.getByRole("searchbox", { name: `Search ${info.title.toLowerCase()}` }), {
            target: { value: info.search },
        });
        expect(screen.getByText("Showing 1–1 of 1 records")).toBeTruthy();
        expect(within(table).getAllByRole("row").slice(1)).toHaveLength(1);
    });

    it("navigates every page and resets to a valid page after search", async () => {
        renderWorkflow(kind);
        const table = await screen.findByRole("table", { name: `${info.title} records` });
        await waitForLoaded(kind);

        fireEvent.click(screen.getByRole("button", { name: "Next page" }));
        expect(screen.getByText("Page 2 of 2")).toBeTruthy();
        const secondPage = within(table).getAllByRole("row").slice(1);
        expect(secondPage.map((row) => row.cells[0].textContent)).toEqual(["2", "1"]);

        fireEvent.click(screen.getByRole("button", { name: "Previous page" }));
        expect(screen.getByText("Page 1 of 2")).toBeTruthy();
        expect(within(table).getAllByRole("row").slice(1)[0].cells[0].textContent).toBe("12");
        fireEvent.click(screen.getByRole("button", { name: "Last page" }));
        expect(screen.getByText("Page 2 of 2")).toBeTruthy();
        fireEvent.click(screen.getByRole("button", { name: "First page" }));
        expect(screen.getByText("Page 1 of 2")).toBeTruthy();

        fireEvent.click(screen.getByRole("button", { name: "Last page" }));
        fireEvent.change(screen.getByRole("searchbox", { name: `Search ${info.title.toLowerCase()}` }), {
            target: { value: info.search },
        });
        expect(screen.getByText("Page 1 of 1")).toBeTruthy();
        expect(screen.getByText("Showing 1–1 of 1 records")).toBeTruthy();
        expect(within(table).getAllByRole("row").slice(1)).toHaveLength(1);
    });

    if (kind === "funerals") {
        it("applies the funeral status filter and updates the result count", async () => {
            renderWorkflow(kind);
            const table = await screen.findByRole("table", { name: `${info.title} records` });
            await waitForLoaded();
            fireEvent.change(screen.getByRole("combobox", { name: "Filter funerals by status" }), {
                target: { value: "INACTIVE" },
            });
            expect(screen.getByText("Showing 1–6 of 6 records")).toBeTruthy();
            const rows = within(table).getAllByRole("row").slice(1);
            expect(rows).toHaveLength(6);
            expect(rows.every((row) => row.cells[6].textContent === "INACTIVE")).toBe(true);
        });
    }
});

describe("workflow role permissions", () => {
    beforeEach(() => setApiFor("funerals"));

    it("keeps Funeral mutation controls limited to ADMIN and SECRETARY without Secretary deletion", async () => {
        renderWorkflow("funerals", "SECRETARY");
        const table = await screen.findByRole("table", { name: "Funerals records" });
        await waitForLoaded("funerals");
        expect(screen.getByRole("button", { name: "Add Funeral" })).toBeTruthy();
        expect(within(table).getByRole("button", { name: "Edit funeral 12" })).toBeTruthy();
        expect(within(table).queryByRole("button", { name: /Delete funeral/ })).toBeNull();

    });

    it("keeps Announcements writable by SECRETARY and read-only for TREASURER", async () => {
        setApiFor("announcements");
        renderWorkflow("announcements", "SECRETARY");
        const table = await screen.findByRole("table", { name: "Announcements records" });
        await waitForLoaded("announcements");
        expect(screen.getByRole("button", { name: "Add Announcement" })).toBeTruthy();
        expect(within(table).getByRole("button", { name: "Edit announcement 12" })).toBeTruthy();
        expect(within(table).getByRole("button", { name: "Delete announcement 12" })).toBeTruthy();
    });

    it.each(["funds", "payouts"])("keeps Treasurer %s records read-only", async (kind) => {
        setApiFor(kind);
        const info = workflowInfo[kind];
        renderWorkflow(kind, "TREASURER");
        const table = await screen.findByRole("table", { name: `${info.title} records` });
        await waitForLoaded(kind);
        expect(screen.queryByRole("button", { name: `Add ${info.title.slice(0, -1)}` })).toBeNull();
        expect(within(table).queryByRole("columnheader", { name: "Actions" })).toBeNull();
        expect(apiRequest).toHaveBeenCalledWith(info.endpoint);
        expect(apiRequest).toHaveBeenCalledWith("/funerals/financial-options");
    });

    it("does not fetch payouts for a MEMBER blocked by the existing route guard", async () => {
        window.localStorage.setItem("token", "synthetic-token");
        window.localStorage.setItem("role", "MEMBER");
        render(
            <MemoryRouter initialEntries={["/payouts"]}>
                <Routes>
                    <Route element={<AppLayout />}>
                        <Route path="/payouts" element={<WorkflowPage kind="payouts" title="Payouts" eyebrow="Finance" description="Synthetic test." />} />
                        <Route path="/dashboard" element={<h1>Dashboard</h1>} />
                    </Route>
                </Routes>
            </MemoryRouter>,
        );
        expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeTruthy();
        expect(apiRequest).not.toHaveBeenCalled();
    });
});

describe.each(Object.keys(workflowInfo))("%s workflow CRUD and refresh", (kind) => {
    const info = workflowInfo[kind];
    const records = rowsFor(kind);

    beforeEach(() => setApiFor(kind, records));

    it("preserves create, edit and delete requests and refreshes after mutations", async () => {
        renderWorkflow(kind);
        const table = await screen.findByRole("table", { name: `${info.title} records` });
        await waitForLoaded(kind);

        fireEvent.click(screen.getByRole("button", { name: `Add ${info.title.slice(0, -1)}` }));
        if (kind === "funerals") {
            fireEvent.change(screen.getByLabelText("Deceased name"), { target: { value: "New deceased" } });
            fireEvent.change(screen.getByLabelText("Family contact"), { target: { value: "0240000000" } });
            fireEvent.change(screen.getByLabelText("Location"), { target: { value: "Accra" } });
            fireEvent.change(screen.getByLabelText("Announcement date"), { target: { value: "2026-06-01" } });
            fireEvent.change(screen.getByLabelText("Funeral date"), { target: { value: "2026-06-10" } });
            fireEvent.change(screen.getByLabelText("Status"), { target: { value: "ACTIVE" } });
        } else if (kind === "announcements") {
            fireEvent.change(screen.getByLabelText("Announcement ID"), { target: { value: "99" } });
            fireEvent.change(screen.getByLabelText("Title"), { target: { value: "New notice" } });
            fireEvent.change(screen.getByLabelText("Message"), { target: { value: "Synthetic message" } });
            fireEvent.change(screen.getByLabelText("Created date"), { target: { value: "2026-06-01" } });
        } else if (kind === "funds") {
            fireEvent.change(screen.getByLabelText("Funeral"), { target: { value: "12" } });
            fireEvent.change(screen.getByLabelText("Collected amount"), { target: { value: "800.50" } });
            fireEvent.change(screen.getByLabelText("Target amount"), { target: { value: "1000" } });
            fireEvent.change(screen.getByLabelText("Collection date"), { target: { value: "2026-06-01" } });
        } else {
            fireEvent.change(screen.getByLabelText("Funeral"), { target: { value: "12" } });
            fireEvent.change(screen.getByLabelText("Amount"), { target: { value: "250.50" } });
            fireEvent.change(screen.getByLabelText("Recipient"), { target: { value: "Test recipient" } });
            fireEvent.change(screen.getByLabelText("Payout date"), { target: { value: "2026-06-01" } });
        }
        fireEvent.click(screen.getByRole("button", { name: "Save" }));
        await waitFor(() => expect(apiRequest).toHaveBeenCalledWith(info.endpoint, expect.objectContaining({ method: "POST" })));
        const postCall = apiRequest.mock.calls.find(([path, options]) => path === info.endpoint && options?.method === "POST");
        const postedBody = JSON.parse(postCall[1].body);
        if (kind === "funerals") expect(postedBody).toEqual({ deceasedName: "New deceased", familyContact: "0240000000", location: "Accra", announcementDate: "2026-06-01", funeralDate: "2026-06-10", status: "ACTIVE" });
        if (kind === "announcements") expect(postedBody).toEqual({ announcementId: 99, title: "New notice", message: "Synthetic message", createdDate: "2026-06-01" });
        if (kind === "funds") expect(postedBody).toEqual({ funeralId: 12, totalAmount: 800.5, targetAmount: 1000, collectedDate: "2026-06-01" });
        if (kind === "payouts") expect(postedBody).toEqual({ funeralId: { funeralId: 12 }, amount: 250.5, recipientName: "Test recipient", payoutDate: "2026-06-01" });

        const editLabel = kind === "funds" ? "fund collection" : info.title.slice(0, -1).toLowerCase();
        fireEvent.click(within(table).getByRole("button", { name: `Edit ${editLabel} 12` }));
        if (kind === "funerals") fireEvent.change(screen.getByLabelText("Location"), { target: { value: "Updated town" } });
        if (kind === "announcements") fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Updated notice" } });
        if (kind === "funds") fireEvent.change(screen.getByLabelText("Collected amount"), { target: { value: "900" } });
        if (kind === "payouts") fireEvent.change(screen.getByLabelText("Recipient"), { target: { value: "Updated recipient" } });
        fireEvent.click(screen.getByRole("button", { name: "Save" }));
        await waitFor(() => expect(apiRequest).toHaveBeenCalledWith(`${info.endpoint}/12`, expect.objectContaining({ method: "PUT" })));

        const deleteLabel = kind === "funds" ? "fund collection" : info.title.slice(0, -1).toLowerCase();
        fireEvent.click(within(table).getByRole("button", { name: `Delete ${deleteLabel} 12` }));
        fireEvent.click(screen.getByRole("button", { name: "Delete record" }));
        await waitFor(() => expect(apiRequest).toHaveBeenCalledWith(`${info.endpoint}/12`, { method: "DELETE" }));
        expect(apiRequest.mock.calls.filter(([path]) => path === info.endpoint).length).toBeGreaterThan(1);
    });
});

describe.each(Object.keys(workflowInfo))("%s workflow loading and failed refresh", (kind) => {
    const info = workflowInfo[kind];
    const records = rowsFor(kind);

    it("shows loading, empty and API session-error states", async () => {
        apiRequest.mockImplementation((path) => {
            if (path === info.endpoint) return new Promise(() => {});
            return Promise.resolve(funeralOptions);
        });
        renderWorkflow(kind);
        expect(await screen.findByText("Loading records…")).toBeTruthy();

        cleanup();
        apiRequest.mockImplementation((path) => path === info.endpoint ? Promise.resolve([]) : Promise.resolve(funeralOptions));
        renderWorkflow(kind);
        expect(await screen.findByText(`No ${info.title.toLowerCase()} found.`)).toBeTruthy();

        cleanup();
        apiRequest.mockImplementation((path) => path === info.endpoint
            ? Promise.reject(new Error("Session expired"))
            : Promise.resolve(funeralOptions));
        renderWorkflow(kind);
        expect((await screen.findByRole("alert")).textContent).toContain("Session expired");
        expect(await screen.findByText("Records could not be loaded.")).toBeTruthy();
    });

    it("clears stale rows and financial funeral options after a failed refresh", async () => {
        let listReads = 0;
        apiRequest.mockImplementation((path, options = {}) => {
            if (options.method === "DELETE") return Promise.resolve(null);
            if (path === info.endpoint) {
                listReads += 1;
                return listReads === 1 ? Promise.resolve(records) : Promise.reject(new Error("Refresh failed"));
            }
            return Promise.resolve(funeralOptions);
        });
        renderWorkflow(kind);
        const table = await screen.findByRole("table", { name: `${info.title} records` });
        await waitForLoaded(kind);
        expect(within(table).getByText(info.identity)).toBeTruthy();

        const deleteLabel = kind === "funds" ? "fund collection" : info.title.slice(0, -1).toLowerCase();
        fireEvent.click(within(table).getByRole("button", { name: `Delete ${deleteLabel} 12` }));
        fireEvent.click(screen.getByRole("button", { name: "Delete record" }));
        expect((await screen.findByRole("alert")).textContent).toContain("Refresh failed");
        expect(await screen.findByText("Records could not be loaded.")).toBeTruthy();
        expect(screen.queryByText(info.identity)).toBeNull();

        if (kind === "funds" || kind === "payouts") {
            fireEvent.click(screen.getByRole("button", { name: `Add ${info.title.slice(0, -1)}` }));
            expect(screen.getByLabelText("Funeral").options).toHaveLength(1);
        }
    });
});
