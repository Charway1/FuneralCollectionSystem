import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AppLayout from "../../components/AppLayout";
import Members from "./Members";
import { createMember, getMembers, updateMember, updateMemberStatus } from "../services/api";

vi.mock("../services/api", () => ({
    createMember: vi.fn(),
    getMembers: vi.fn(),
    updateMember: vi.fn(),
    updateMemberStatus: vi.fn(),
}));

vi.mock("../../components/ConfirmDialog", () => ({
    default: ({ open, onCancel, onConfirm, busy }) => open ? (
        <div aria-label="Confirm status change" role="dialog">
            <button disabled={busy} onClick={onConfirm} type="button">Confirm status change</button>
            <button onClick={onCancel} type="button">Cancel status change</button>
        </div>
    ) : null,
}));

const members = [
    { memberId: 9, firstName: "Ana", lastName: "Zulu", phone: "0200000009", address: "Accra", joinDate: "2024-01-09", status: "ACTIVE" },
    { memberId: 3, firstName: "Zoë", lastName: "Adams", phone: "0200000003", address: "Kumasi", joinDate: "2024-01-03", status: "INACTIVE" },
    { memberId: 2, firstName: "Ada", lastName: "Adams", phone: null, address: "Accra", joinDate: null, status: "ACTIVE" },
    { memberId: 4, firstName: "Ada", lastName: "Adams", phone: "0200000004", address: "Tamale", joinDate: "2024-02-04", status: "INACTIVE" },
];

function renderMembers() {
    window.localStorage.setItem("role", "ADMIN");
    return render(<MemoryRouter><Members /></MemoryRouter>);
}

describe("Members DataTable integration", () => {
    beforeEach(() => {
        getMembers.mockResolvedValue(members);
        createMember.mockResolvedValue({});
        updateMember.mockResolvedValue({});
        updateMemberStatus.mockResolvedValue({});
    });

    it("preserves member identifiers and sorts by last name, first name, then ID", async () => {
        renderMembers();
        const table = await screen.findByRole("table", { name: "Member directory" });
        const bodyRows = within(table).getAllByRole("row").slice(1);

        expect(bodyRows.map((row) => row.textContent)).toEqual([
            expect.stringContaining("2Ada Adams"),
            expect.stringContaining("4Ada Adams"),
            expect.stringContaining("3Zoë Adams"),
            expect.stringContaining("9Ana Zulu"),
        ]);
    });

    it("keeps incomplete names last when sorting descending", async () => {
        getMembers.mockResolvedValueOnce([
            ...members,
            { memberId: 1, firstName: "", lastName: "Adams", phone: null, address: "Accra", joinDate: null, status: "ACTIVE" },
        ]);
        renderMembers();
        const table = await screen.findByRole("table", { name: "Member directory" });

        fireEvent.click(screen.getByRole("button", { name: "Sort by Name descending" }));

        const bodyRows = within(table).getAllByRole("row").slice(1);
        expect(bodyRows.at(-1).textContent).toContain("1");
    });

    it("combines the existing member search fields and ACTIVE/INACTIVE status filter", async () => {
        renderMembers();
        await screen.findByRole("table", { name: "Member directory" });
        fireEvent.change(screen.getByRole("searchbox", { name: "Search members" }), {
            target: { value: "Accra" },
        });
        fireEvent.change(screen.getByLabelText("Filter members by status"), { target: { value: "ACTIVE" } });

        expect(screen.getByText("Showing 1–2 of 2 records")).toBeTruthy();
        expect(screen.getByText("Ada Adams")).toBeTruthy();
        expect(screen.getByText("Ana Zulu")).toBeTruthy();
        expect(screen.queryByText("Zoë Adams")).toBeNull();
    });

    it("navigates the member directory and returns to a valid page after filtering", async () => {
        const manyMembers = Array.from({ length: 12 }, (_value, index) => ({
            memberId: index + 1,
            firstName: `Member${String(index + 1).padStart(2, "0")}`,
            lastName: "Synthetic",
            phone: `02000000${String(index + 1).padStart(2, "0")}`,
            address: "Accra",
            joinDate: "2026-01-01",
            status: index % 2 === 0 ? "ACTIVE" : "INACTIVE",
        }));
        getMembers.mockResolvedValueOnce(manyMembers);
        renderMembers();
        const table = await screen.findByRole("table", { name: "Member directory" });
        expect(await screen.findByText("Showing 1–10 of 12 records")).toBeTruthy();
        expect(screen.getByRole("button", { name: "Next page" }).disabled).toBe(false);

        fireEvent.click(screen.getByRole("button", { name: "Next page" }));
        expect(screen.getByText("Page 2 of 2")).toBeTruthy();
        expect(within(table).getByText("Member11 Synthetic")).toBeTruthy();
        expect(within(table).getByText("Member12 Synthetic")).toBeTruthy();
        expect(within(table).queryByText("Member01 Synthetic")).toBeNull();

        fireEvent.click(screen.getByRole("button", { name: "Previous page" }));
        expect(screen.getByText("Page 1 of 2")).toBeTruthy();
        fireEvent.click(screen.getByRole("button", { name: "Last page" }));
        expect(screen.getByText("Page 2 of 2")).toBeTruthy();
        fireEvent.click(screen.getByRole("button", { name: "First page" }));
        expect(screen.getByText("Page 1 of 2")).toBeTruthy();

        fireEvent.click(screen.getByRole("button", { name: "Last page" }));
        fireEvent.change(screen.getByLabelText("Filter members by status"), { target: { value: "INACTIVE" } });
        expect(screen.getByText("Page 1 of 1")).toBeTruthy();
        expect(screen.getByText("Showing 1–6 of 6 records")).toBeTruthy();
        expect(within(table).getByText("Member12 Synthetic")).toBeTruthy();
    });

    it("submits edits through the existing member update helper", async () => {
        renderMembers();
        await screen.findByRole("table", { name: "Member directory" });

        const adaRows = screen.getAllByRole("row").filter((row) => row.textContent.includes("Ada Adams"));
        fireEvent.click(within(adaRows[0]).getByRole("button", { name: "Edit Ada Adams" }));
        expect(screen.getByRole("heading", { name: "Edit Member" })).toBeTruthy();
        fireEvent.change(document.querySelector('input[name="lastName"]'), { target: { value: "Mensah" } });
        fireEvent.click(screen.getByRole("button", { name: "Update Member" }));

        await waitFor(() => expect(updateMember).toHaveBeenCalledWith(2, expect.objectContaining({
            firstName: "Ada",
            lastName: "Mensah",
            status: "ACTIVE",
        })));
    });

    it("cancels deactivation without calling the status API", async () => {
        renderMembers();
        await screen.findByRole("table", { name: "Member directory" });

        fireEvent.click(screen.getByRole("button", { name: "Deactivate Ana Zulu" }));
        fireEvent.click(screen.getByRole("button", { name: "Cancel status change" }));

        expect(updateMemberStatus).not.toHaveBeenCalled();
        expect(screen.queryByRole("dialog", { name: "Confirm status change" })).toBeNull();
    });

    it("deactivates a member and disables confirmation while the request is pending", async () => {
        let finishUpdate;
        updateMemberStatus.mockImplementationOnce(() => new Promise((resolve) => {
            finishUpdate = resolve;
        }));
        renderMembers();
        await screen.findByRole("table", { name: "Member directory" });

        fireEvent.click(screen.getByRole("button", { name: "Deactivate Ana Zulu" }));
        fireEvent.click(screen.getByRole("button", { name: "Confirm status change" }));
        expect(screen.getByRole("button", { name: "Confirm status change" }).disabled).toBe(true);
        expect(updateMemberStatus).toHaveBeenCalledWith(9, "INACTIVE");

        finishUpdate({});
        await waitFor(() => expect(screen.queryByRole("dialog", { name: "Confirm status change" })).toBeNull());
    });

    it("preserves member creation through the existing API helper", async () => {
        renderMembers();
        await screen.findByRole("table", { name: "Member directory" });
        fireEvent.click(screen.getByRole("button", { name: "Add Member" }));

        fireEvent.change(document.querySelector('input[name="firstName"]'), { target: { value: "Kofi" } });
        fireEvent.change(document.querySelector('input[name="lastName"]'), { target: { value: "Mensah" } });
        fireEvent.change(document.querySelector('input[name="phone"]'), { target: { value: "0240000000" } });
        fireEvent.change(document.querySelector('input[name="address"]'), { target: { value: "Accra" } });
        fireEvent.click(screen.getByRole("button", { name: "Save Member" }));

        expect(createMember).toHaveBeenCalledWith(expect.objectContaining({
            firstName: "Kofi",
            lastName: "Mensah",
            status: "INACTIVE",
        }));
    });

    it("keeps member management behind the existing ADMIN route guard", async () => {
        window.localStorage.setItem("token", "test-token");
        window.localStorage.setItem("role", "MEMBER");
        render(
            <MemoryRouter initialEntries={["/members"]}>
                <Routes>
                    <Route element={<AppLayout />}>
                        <Route path="/members" element={<Members />} />
                        <Route path="/dashboard" element={<h1>Dashboard</h1>} />
                    </Route>
                </Routes>
            </MemoryRouter>,
        );

        expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeTruthy();
        expect(screen.queryByRole("heading", { name: "Member directory" })).toBeNull();
        expect(getMembers).not.toHaveBeenCalled();
    });
});
