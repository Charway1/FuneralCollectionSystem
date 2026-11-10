import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Profile from "./Profile";
import { getMyProfile, requestContactVerification, updateMyProfile, verifyContact } from "../services/api";

vi.mock("../services/api", () => ({
    getMyProfile: vi.fn(), requestContactVerification: vi.fn(), updateMyProfile: vi.fn(), verifyContact: vi.fn(),
}));

const profile = {
    userId: 2, username: "admin", role: "ADMIN", memberId: null, enabled: true,
    fullName: "Awa Example", email: "awa@example.test", phone: "+233240000001",
    emailVerified: false, phoneVerified: false,
};

function renderProfile() {
    return render(<MemoryRouter><Profile /></MemoryRouter>);
}

describe("Profile", () => {
    beforeEach(() => {
        getMyProfile.mockResolvedValue(profile);
        requestContactVerification.mockResolvedValue({ message: "A verification code has been sent." });
        updateMyProfile.mockResolvedValue(profile);
        verifyContact.mockResolvedValue({ message: "Contact verified." });
    });

    it("updates allowed profile fields with current-password confirmation", async () => {
        renderProfile();
        await screen.findByDisplayValue("awa@example.test");
        fireEvent.change(screen.getByLabelText("Full name"), { target: { value: "Awa Newname" } });
        fireEvent.change(screen.getByLabelText("Current password to confirm changes"), { target: { value: "current-password" } });
        fireEvent.click(screen.getByRole("button", { name: "Save profile" }));
        await waitFor(() => expect(updateMyProfile).toHaveBeenCalledWith({
            fullName: "Awa Newname", email: "awa@example.test", phone: "+233240000001", currentPassword: "current-password",
        }));
    });

    it("requests and confirms a contact verification code", async () => {
        renderProfile();
        await screen.findByDisplayValue("awa@example.test");
        fireEvent.click(screen.getByRole("button", { name: "Send phone code" }));
        await waitFor(() => expect(requestContactVerification).toHaveBeenCalledWith("PHONE"));
        fireEvent.change(screen.getByLabelText("6-digit code"), { target: { value: "123456" } });
        fireEvent.click(screen.getByRole("button", { name: "Verify contact" }));
        await waitFor(() => expect(verifyContact).toHaveBeenCalledWith("PHONE", "123456"));
        expect(await screen.findByText("Contact verified.")).toBeTruthy();
    });
});
