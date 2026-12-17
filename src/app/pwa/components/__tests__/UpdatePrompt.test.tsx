import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import type { ViewModelContainer } from "../../../../shared/viewmodel/ViewModelContainer.ts";
import { ViewModelContainerContext } from "../../../../shared/viewmodel/ViewModelContainer.ts";
import { createTestUpdatePromptContainer } from "../../viewmodels/__tests__/testUpdatePrompt.ts";
import { UpdatePrompt } from "../UpdatePrompt.tsx";

function renderPrompt(container: ViewModelContainer): void {
  render(
    <ViewModelContainerContext value={container}>
      <UpdatePrompt aboveBottomNav={false} />
    </ViewModelContainerContext>,
  );
}

describe("UpdatePrompt", (): void => {
  it("«Оновити» активує нову версію й блокує обидві кнопки", (): void => {
    const { container, activateUpdate } = createTestUpdatePromptContainer(true);
    renderPrompt(container);

    screen.getByText(uk.update.available);
    fireEvent.click(screen.getByRole("button", { name: uk.update.action }));

    expect(activateUpdate).toHaveBeenCalledTimes(1);
    const update = screen.getByRole("button", { name: uk.update.action });
    expect(update.getAttribute("aria-busy")).toBe("true");
    for (const button of screen.getAllByRole("button")) {
      expect(button.hasAttribute("disabled")).toBe(true);
    }
  });

  it("«Пізніше» ховає підказку", (): void => {
    renderPrompt(createTestUpdatePromptContainer(true).container);

    fireEvent.click(screen.getByRole("button", { name: uk.update.dismiss }));

    expect(screen.queryByRole("button")).toBeNull();
  });

  it("прихована підказка не має кнопок", (): void => {
    renderPrompt(createTestUpdatePromptContainer(false).container);

    expect(screen.queryByRole("button")).toBeNull();
  });
});
