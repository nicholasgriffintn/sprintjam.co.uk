// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CopyField } from "@/components/ui/CopyField";

const { copyText, toastSuccess, toastError } = vi.hoisted(() => ({
  copyText: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@/lib/clipboard", () => ({ copyText }));
vi.mock("@/components/ui/Toast", () => ({
  toast: { success: toastSuccess, error: toastError },
}));

const renderField = () =>
  render(
    <CopyField
      label="Prompt"
      value="Join SprintJam room ABC123"
      copyLabel="Copy prompt"
      successMessage="Prompt copied"
      errorMessage="Couldn't copy prompt"
    />,
  );

describe("CopyField", () => {
  afterEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockRestore();
  });

  it("copies the value and confirms success", async () => {
    copyText.mockResolvedValue(undefined);
    renderField();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy prompt" }));
    });

    expect(copyText).toHaveBeenCalledWith("Join SprintJam room ABC123");
    expect(toastSuccess).toHaveBeenCalledWith("Prompt copied");
    expect(toastError).not.toHaveBeenCalled();
  });

  it("reports an error when the clipboard rejects", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    copyText.mockRejectedValue(new Error("denied"));
    renderField();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy prompt" }));
    });

    expect(toastError).toHaveBeenCalledWith("Couldn't copy prompt");
    expect(toastSuccess).not.toHaveBeenCalled();
  });
});
