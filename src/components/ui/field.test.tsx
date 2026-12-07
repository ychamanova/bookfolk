// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Field, FormError } from "./field";

describe("Field", () => {
  it("labels the input, using its name as the id", () => {
    render(<Field label="Email" name="email" type="email" />);
    const input = screen.getByLabelText("Email");
    expect(input.id).toBe("email");
    expect(input.getAttribute("type")).toBe("email");
  });

  it("keeps an explicit id", () => {
    render(<Field label="Email" id="invite-email" name="email" />);
    expect(screen.getByLabelText("Email").id).toBe("invite-email");
  });
});

describe("FormError", () => {
  it("renders nothing without a message", () => {
    const { container } = render(<FormError>{undefined}</FormError>);
    expect(container.innerHTML).toBe("");
  });

  it("announces the message", () => {
    render(<FormError>Something broke</FormError>);
    expect(screen.getByRole("alert").textContent).toBe("Something broke");
  });
});
