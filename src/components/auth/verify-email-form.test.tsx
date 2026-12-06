// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { authClient } from "@/lib/auth/client";
import { VerifyEmailForm } from "./verify-email-form";

const router = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/auth/client", () => ({
  authClient: {
    emailOtp: { sendVerificationOtp: vi.fn(), verifyEmail: vi.fn() },
  },
}));

const { sendVerificationOtp, verifyEmail } = vi.mocked(authClient.emailOtp);

beforeEach(() => {
  sendVerificationOtp.mockResolvedValue({ data: null, error: null } as never);
  verifyEmail.mockResolvedValue({ data: null, error: null } as never);
});

async function sendCode() {
  const user = userEvent.setup();
  render(<VerifyEmailForm email="ada@example.com" next="/book-clubs" />);
  await user.click(
    screen.getByRole("button", { name: "Send verification code" }),
  );
  return user;
}

describe("VerifyEmailForm", () => {
  it("sends a code and then asks for it", async () => {
    await sendCode();
    expect(sendVerificationOtp).toHaveBeenCalledWith({
      email: "ada@example.com",
      type: "email-verification",
    });
    expect(screen.getByRole("status").textContent).toBe(
      "A verification code was sent to ada@example.com.",
    );
    expect(screen.getByRole("button", { name: "Resend code" })).toBeTruthy();
    expect(screen.getByLabelText("Verification code")).toBeTruthy();
  });

  it("shows the service's error when sending fails", async () => {
    sendVerificationOtp.mockResolvedValue({
      data: null,
      error: { message: "Too many requests" },
    } as never);
    await sendCode();
    expect(screen.getByRole("alert").textContent).toBe("Too many requests");
    expect(screen.queryByLabelText("Verification code")).toBeNull();
  });

  it("shows a fallback error when the request throws", async () => {
    sendVerificationOtp.mockRejectedValue(new Error("Failed to fetch"));
    await sendCode();
    expect(screen.getByRole("alert").textContent).toBe(
      "Could not send the code. Please try again.",
    );
  });

  it("verifies the trimmed code and continues to the app", async () => {
    const user = await sendCode();
    await user.type(screen.getByLabelText("Verification code"), " 123456 ");
    await user.click(screen.getByRole("button", { name: "Verify email" }));
    expect(verifyEmail).toHaveBeenCalledWith({
      email: "ada@example.com",
      otp: "123456",
    });
    expect(router.replace).toHaveBeenCalledWith("/book-clubs");
  });

  it("stays on the page when the code is wrong", async () => {
    verifyEmail.mockResolvedValue({
      data: null,
      error: { message: "Invalid OTP" },
    } as never);
    const user = await sendCode();
    await user.type(screen.getByLabelText("Verification code"), "000000");
    await user.click(screen.getByRole("button", { name: "Verify email" }));
    expect(screen.getByRole("alert").textContent).toBe("Invalid OTP");
    expect(router.replace).not.toHaveBeenCalled();
  });
});
