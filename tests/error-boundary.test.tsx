// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { ErrorBoundary } from "../src/components/ui/ErrorBoundary";

afterEach(() => cleanup());

function BrokenWorkspace(): never {
  throw new Error("render failure from test");
}

describe("ErrorBoundary", () => {
  it("renders its children during normal operation", () => {
    render(<ErrorBoundary><p>Workspace ready</p></ErrorBoundary>);
    expect(screen.getByText("Workspace ready")).toBeTruthy();
  });

  it("shows a recoverable alert when a child throws during render", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    render(<ErrorBoundary><BrokenWorkspace /></ErrorBoundary>);
    expect(screen.getByRole("alert").textContent).toContain("FUZE hit an unexpected problem");
    expect(screen.getByRole("button", { name: "Reload FUZE" })).toBeTruthy();
    errorSpy.mockRestore();
  });
});
