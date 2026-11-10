import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PasswordRecovery from "./PasswordRecovery";
import { completePasswordRecovery, requestPasswordRecovery } from "../services/api";

vi.mock("../services/api", () => ({ completePasswordRecovery: vi.fn(), requestPasswordRecovery: vi.fn() }));

describe("PasswordRecovery", () => {
    beforeEach(() => {
        requestPasswordRecovery.mockResolvedValue({ message: "If the account matches, a code will be sent." });
        completePasswordRecovery.mockResolvedValue(null);
    });

    it("uses the selected channel and submits a one-time code without requiring login", async () => {
        render(<MemoryRouter><PasswordRecovery /></MemoryRouter>);
        fireEvent.change(screen.getByLabelText("Email or phone"), { target: { value: "awa@example.test" } });
        fireEvent.change(screen.getByLabelText("Send code by"), { target: { value: "EMAIL" } });
        fireEvent.click(screen.getByRole("button", { name: "Send recovery code" }));
        await waitFor(() => expect(requestPasswordRecovery).toHaveBeenCalledWith("awa@example.test", "EMAIL"));
        fireEvent.change(await screen.findByLabelText("6-digit code"), { target: { value: "654321" } });
        fireEvent.change(screen.getByLabelText("New password"), { target: { value: "strong-new-password" } });
        fireEvent.click(screen.getByRole("button", { name: "Update password" }));
        await waitFor(() => expect(completePasswordRecovery).toHaveBeenCalledWith(
            "awa@example.test", "EMAIL", "654321", "strong-new-password",
        ));
        expect(await screen.findByText("Password updated. You can now sign in with the new password.")).toBeTruthy();
    });
});
