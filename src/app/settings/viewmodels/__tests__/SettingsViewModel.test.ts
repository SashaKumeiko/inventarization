import { beforeEach, describe, expect, it, vi } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import type { RouterNavigation } from "../../../../shared/types/router.ts";
import { createFakeAppStores } from "../../../composition/__tests__/fakeAppStores.ts";
import { LOGIN_PATH } from "../../../paths.ts";
import type { AppModule } from "../../../registry/types.ts";
import { SettingsViewModel } from "../SettingsViewModel.ts";

// Без React: viewmodel над справжнім store з підміненим api, роутер — підмінений (ADR-028).
const calls: string[] = [];
const signOut = vi.fn<() => Promise<void>>();
const router = { navigate: vi.fn<RouterNavigation["navigate"]>() };
const modules: AppModule[] = [
  { id: "profile", routes: [], settingsSection: () => "Секція профілю" },
  { id: "items", routes: [], reset: () => calls.push("reset items") },
];
let vm: SettingsViewModel;

beforeEach(() => {
  calls.length = 0;
  vi.clearAllMocks();
  signOut.mockImplementation(async () => {
    calls.push("signOut");
  });
  router.navigate.mockImplementation(async () => {
    calls.push("navigate");
  });
  vm = new SettingsViewModel(createFakeAppStores({ signOut }).stores.auth, router, modules);
});

describe("SettingsViewModel", () => {
  it("секції — лише модулів, що їх оголосили, у порядку реєстрації", () => {
    expect(vm.getSnapshot().sections.map(({ id }) => id)).toEqual(["profile"]);
  });

  it("вихід: спершу скидання модулів, потім signOut, потім /login із заміною історії", async () => {
    vm.signOut();
    expect(vm.getSnapshot().signOut.pending).toBe(true);

    await vi.waitFor(() => {
      expect(calls).toEqual(["reset items", "signOut", "navigate"]);
    });
    expect(router.navigate).toHaveBeenCalledWith(LOGIN_PATH, { replace: true });
  });

  it("невдалий вихід показує помилку, не переходить на вхід і знову дозволяє спробувати", async () => {
    signOut.mockRejectedValueOnce(new Error("мережа"));

    vm.signOut();
    await vi.waitFor(() => {
      expect(vm.getSnapshot().signOut.error).toBe(uk.settings.signOutFailed);
    });

    expect(vm.getSnapshot().signOut.pending).toBe(false);
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
