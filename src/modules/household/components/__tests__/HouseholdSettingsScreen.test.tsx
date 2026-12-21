import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import { ViewModelContainerContext } from "../../../../shared/viewmodel/ViewModelContainer.ts";
import { createTestHouseholdSettings } from "../../viewmodels/__tests__/testHouseholdSettings.ts";
import { HouseholdSettingsScreen } from "../HouseholdSettingsScreen.tsx";

describe("HouseholdSettingsScreen", (): void => {
  it("показує код групами, а «Копіювати» копіює код і оголошує «Скопійовано»", async (): Promise<void> => {
    const { copyText, container } = createTestHouseholdSettings(true);
    render(
      <ViewModelContainerContext value={container}>
        <HouseholdSettingsScreen />
      </ViewModelContainerContext>,
    );

    screen.getByRole("heading", { level: 1, name: uk.household.settingsTitle });
    screen.getByText("ABCD");
    screen.getByText("2345");
    const notice = screen.getByRole("status");
    expect(notice.textContent).toBe("");

    await act(async (): Promise<void> => {
      fireEvent.click(screen.getByRole("button", { name: uk.household.copy }));
    });

    expect(copyText).toHaveBeenCalledExactlyOnceWith("ABCD2345");
    expect(notice.textContent).toBe(uk.household.inviteCopied);
    screen.getByRole("button", { name: uk.household.share });
  });
});
