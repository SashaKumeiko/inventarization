import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { uk } from "../../../shared/i18n/uk.ts";
import {
  useUpdatePromptViewModel,
  type UpdatePromptViewModel,
} from "../viewmodels/useUpdatePromptViewModel.ts";
import { UpdatePrompt } from "./UpdatePrompt.tsx";

vi.mock("../viewmodels/useUpdatePromptViewModel.ts", () => ({
  useUpdatePromptViewModel: vi.fn<() => UpdatePromptViewModel>(),
}));

function mockViewModel(overrides: Partial<UpdatePromptViewModel> = {}): UpdatePromptViewModel {
  const viewModel: UpdatePromptViewModel = {
    visible: true,
    isUpdating: false,
    message: uk.update.available,
    updateLabel: uk.update.action,
    dismissLabel: uk.update.dismiss,
    onUpdate: vi.fn<() => void>(),
    onDismiss: vi.fn<() => void>(),
    ...overrides,
  };
  vi.mocked(useUpdatePromptViewModel).mockReturnValue(viewModel);
  return viewModel;
}

describe("UpdatePrompt", () => {
  it("дотик до «Оновити» викликає onUpdate", () => {
    const viewModel = mockViewModel();
    render(<UpdatePrompt aboveBottomNav={false} />);

    screen.getByText(uk.update.available);
    fireEvent.click(screen.getByRole("button", { name: uk.update.action }));

    expect(viewModel.onUpdate).toHaveBeenCalledTimes(1);
    expect(viewModel.onDismiss).not.toHaveBeenCalled();
  });

  it("прихована підказка не має кнопок", () => {
    mockViewModel({ visible: false });
    render(<UpdatePrompt aboveBottomNav={false} />);

    expect(screen.queryByRole("button")).toBeNull();
  });
});
