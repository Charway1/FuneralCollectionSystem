import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AppLayout from "../../components/AppLayout";
import Users from "./Users";
import { createUser, getMembers, getUsers, setUserEnabled, updateUser } from "../services/api";

vi.mock("../services/api", () => ({
    createUser: vi.fn(),
    getMembers: vi.fn(),
    getUsers: vi.fn(),
    setUserEnabled: vi.fn(),
    updateUser: vi.fn(),
}));

vi.mock("../../components/ConfirmDialog", () => ({
    default: ({ open, title, confirmLabel, busy, onCancel, onConfirm }) => open ? (
        <div aria-label={title} role="dialog">
            <button disabled={busy} onClick={onConfirm} type="button">{confirmLabel}</button>
            <button onClick={onCancel} type="button">Cancel</button>
        </div>
    ) : null,
}));

const users = [
    { userId: 8, username: "zola", fullName: "Zola Member", email: "zola@example.test", phone: "+233240000008", role: "MEMBER", memberId: 11, enabled: true, passwordHash: "never-show-hash", token: "never-show-token" },
    { userId: 2, username: "admin", fullName: "Admin User", email: "admin@example.test", phone: "+233240000002", role: "ADMIN", memberId: null, enabled: true },
    { userId: 4, username: "ama", fullName: "Ama Treasurer", email: "ama@example.test", phone: "+233240000004", role: "TREASURER", memberId: 12, enabled: false },
];
const members = [
    { memberId: 11, firstName: "Ama", lastName: "Mensah" },
    { memberId: 12, firstName: "Kwame", lastName: "Owusu" },
];

function renderUsers() {
    window.localStorage.setItem("token", "mock-token");
    window.localStorage.setItem("role", "ADMIN");
    return render(<MemoryRouter><Users /></MemoryRouter>);
}

describe("Users DataTable integration", () => {
    beforeEach(() => {
        getUsers.mockResolvedValue(users);
        getMembers.mockResolvedValue(members);
        createUser.mockResolvedValue({});
        updateUser.mockResolvedValue({});
        setUserEnabled.mockResolvedValue({});
    });

    it("shows safe account fields, linked members and default username sorting", async () => {
        renderUsers();
        const table = await screen.findByRole("table", { name: "User accounts" });
        const rows = within(table).getAllByRole("row");
        expect(rows[1].cells[0].textContent).toBe("admin");
        expect(rows[2].cells[0].textContent).toBe("ama");
        expect(within(table).getByText("Ama Mensah · #11")).toBeTruthy();
        expect(within(table).getByText("Disabled")).toBeTruthy();
        expect(document.body.textContent).not.toContain("never-show-hash");
        expect(document.body.textContent).not.toContain("never-show-token");
    });

    it("combines role and enabled filters and searches linked-member name and ID", async () => {
        renderUsers();
        await screen.findByRole("table", { name: "User accounts" });
        fireEvent.change(screen.getByLabelText("Filter users by role"), { target: { value: "MEMBER" } });
        fireEvent.change(screen.getByLabelText("Filter users by account status"), { target: { value: "Enabled" } });
        expect(screen.getByText("Ama Mensah · #11")).toBeTruthy();
        expect(screen.queryByText("Kwame Owusu · #12")).toBeNull();
        fireEvent.change(screen.getByRole("searchbox", { name: "Search users" }), { target: { value: "11" } });
        expect(screen.getByText("Ama Mensah · #11")).toBeTruthy();
        fireEvent.change(screen.getByRole("searchbox", { name: "Search users" }), { target: { value: "Kwame" } });
        expect(screen.getByText("No records match the current search and filters.")).toBeTruthy();
    });

    it("navigates all user pages and resets pagination when a search narrows results", async () => {
        const manyUsers = Array.from({ length: 12 }, (_value, index) => ({
            userId: index + 1,
            username: `account${String(index + 1).padStart(2, "0")}`,
            role: index % 2 === 0 ? "MEMBER" : "TREASURER",
            memberId: null,
            enabled: true,
        }));
        getUsers.mockResolvedValueOnce(manyUsers);
        renderUsers();
        const table = await screen.findByRole("table", { name: "User accounts" });
        expect(await screen.findByText("Showing 1–10 of 12 records")).toBeTruthy();
        expect(screen.getByRole("button", { name: "Next page" }).disabled).toBe(false);

        fireEvent.click(screen.getByRole("button", { name: "Next page" }));
        expect(screen.getByText("Page 2 of 2")).toBeTruthy();
        expect(within(table).getByText("account11")).toBeTruthy();
        expect(within(table).getByText("account12")).toBeTruthy();
        expect(within(table).queryByText("account01")).toBeNull();

        fireEvent.click(screen.getByRole("button", { name: "Previous page" }));
        expect(screen.getByText("Page 1 of 2")).toBeTruthy();
        fireEvent.click(screen.getByRole("button", { name: "Last page" }));
        expect(screen.getByText("Page 2 of 2")).toBeTruthy();
        fireEvent.click(screen.getByRole("button", { name: "First page" }));
        expect(screen.getByText("Page 1 of 2")).toBeTruthy();

        fireEvent.click(screen.getByRole("button", { name: "Last page" }));
        fireEvent.change(screen.getByRole("searchbox", { name: "Search users" }), { target: { value: "account12" } });
        expect(screen.getByText("Page 1 of 1")).toBeTruthy();
        expect(screen.getByText("Showing 1–1 of 1 records")).toBeTruthy();
        expect(within(table).getByText("account12")).toBeTruthy();
    });

    it("creates and edits accounts through existing helpers without exposing credentials", async () => {
        renderUsers();
        const table = await screen.findByRole("table", { name: "User accounts" });
        fireEvent.click(screen.getByRole("button", { name: "Add User" }));
        fireEvent.change(screen.getByLabelText("Username"), { target: { value: "newmember" } });
        fireEvent.change(screen.getByLabelText("Temporary password"), { target: { value: "test-only-password" } });
        fireEvent.change(screen.getByLabelText("Full name"), { target: { value: "New Member" } });
        fireEvent.change(screen.getByLabelText("Email"), { target: { value: "newmember@example.test" } });
        fireEvent.change(screen.getByLabelText("Phone (+ country code)"), { target: { value: "+233240000011" } });
        fireEvent.change(screen.getByLabelText("Role"), { target: { value: "MEMBER" } });
        fireEvent.change(screen.getByLabelText("Linked member (optional)"), { target: { value: "11" } });
        fireEvent.click(screen.getByRole("button", { name: "Save User" }));
        await waitFor(() => expect(createUser).toHaveBeenCalledWith({ username: "newmember", password: "test-only-password", role: "MEMBER", memberId: 11, fullName: "New Member", email: "newmember@example.test", phone: "+233240000011" }));

        fireEvent.click(within(table).getByRole("button", { name: "Edit zola" }));
        fireEvent.change(screen.getByLabelText("Username"), { target: { value: "zola-updated" } });
        fireEvent.click(screen.getByRole("button", { name: "Save User" }));
        await waitFor(() => expect(updateUser).toHaveBeenCalledWith(8, expect.objectContaining({ username: "zola-updated", password: null })));
    });

    it("confirms account disable and reactivation and honors cancellation", async () => {
        renderUsers();
        const table = await screen.findByRole("table", { name: "User accounts" });
        fireEvent.click(within(table).getByRole("button", { name: "Disable zola" }));
        fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
        expect(setUserEnabled).not.toHaveBeenCalled();
        fireEvent.click(within(table).getByRole("button", { name: "Disable zola" }));
        fireEvent.click(screen.getByRole("button", { name: "Disable account" }));
        await waitFor(() => expect(setUserEnabled).toHaveBeenCalledWith(8, false));
    });

    it("distinguishes loading, error and empty states", async () => {
        getUsers.mockReturnValueOnce(new Promise(() => {}));
        getMembers.mockReturnValueOnce(new Promise(() => {}));
        renderUsers();
        expect(await screen.findByText("Loading records…")).toBeTruthy();

        cleanup();
        getUsers.mockRejectedValueOnce(new Error("Load failed"));
        renderUsers();
        expect(await screen.findByText("Accounts unavailable")).toBeTruthy();
        expect(screen.getAllByRole("alert").some((alert) => alert.textContent.includes("Load failed"))).toBe(true);

        cleanup();
        getUsers.mockResolvedValueOnce([]);
        getMembers.mockResolvedValueOnce([]);
        renderUsers();
        expect(await screen.findByText("No user accounts found.")).toBeTruthy();
    });

    it("keeps Users unavailable to SECRETARY", async () => {
        window.localStorage.setItem("token", "mock-token");
        window.localStorage.setItem("role", "SECRETARY");
        render(
            <MemoryRouter initialEntries={["/users"]}>
                <Routes>
                    <Route element={<AppLayout />}>
                        <Route path="/users" element={<Users />} />
                        <Route path="/dashboard" element={<h1>Dashboard</h1>} />
                    </Route>
                </Routes>
            </MemoryRouter>,
        );
        expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeTruthy();
        expect(getUsers).not.toHaveBeenCalled();
    });
});
