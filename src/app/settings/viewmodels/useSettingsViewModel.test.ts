import { act, renderHook } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { useAuthStore } from "../../../modules/auth/index.ts";
import { uk } from "../../../shared/i18n/uk.ts";
import { useSettingsViewModel } from "./useSettingsViewModel.ts";

afterEach(() => {
  useAuthStore.setState(useAuthStore.getInitialState(), true);
});

describe("useSettingsViewModel", () => {
  it("невдалий вихід показує помилку і знову дозволяє спробувати", async () => {
    useAuthStore.setState({ signOut: () => Promise.reject(new Error("мережа")) });
    const { result } = renderHook(useSettingsViewModel, { wrapper: MemoryRouter });

    act(() => result.current.signOutView.onSignOut());
    expect(result.current.signOutView.pending).toBe(true);
    await act(async () => {});

    expect(result.current.signOutView.error).toBe(uk.settings.signOutFailed);
    expect(result.current.signOutView.pending).toBe(false);
  });
});
