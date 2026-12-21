import { beforeEach, describe, expect, it, vi } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import type { RouterNavigation } from "../../../../shared/types/router.ts";
import {
  createFakeAppStores,
  type FakeAppStores,
} from "../../../composition/__tests__/fakeAppStores.ts";
import { LOGIN_PATH } from "../../../paths.ts";
import type { AppModule } from "../../../registry/types.ts";
import { AccountViewModel } from "../AccountViewModel.ts";

// Без React: viewmodel над справжнім store з підміненим api, роутер — підмінений (ADR-028).
const calls: string[] = [];
const signOut = vi.fn<() => Promise<void>>();
const router = { navigate: vi.fn<RouterNavigation["navigate"]>() };
const modules: AppModule[] = [
  {
    id: "items",
    routes: [],
    reset: (): void => {
      calls.push("reset items");
    },
  },
];
let fake: FakeAppStores;
let vm: AccountViewModel;

beforeEach((): void => {
  calls.length = 0;
  vi.clearAllMocks();
  signOut.mockImplementation(async (): Promise<void> => {
    calls.push("signOut");
  });
  router.navigate.mockImplementation(async (): Promise<void> => {
    calls.push("navigate");
  });
  fake = createFakeAppStores({ signOut });
  vm = new AccountViewModel(fake.stores.auth, fake.stores.household, router, modules);
});

describe("AccountViewModel", (): void => {
  it("показує, хто увійшов: ім'я з профілю й пошту облікового запису", (): void => {
    expect(vm.getSnapshot()).toMatchObject({ displayName: null, email: null });

    fake.setSignedIn(true);

    expect(vm.getSnapshot()).toMatchObject({
      title: uk.settings.account,
      signedInAsLabel: uk.settings.signedInAs,
      displayName: "Оля",
      email: "olia@example.com",
    });
  });

  it("вихід: спершу скидання модулів, потім signOut, потім /login із заміною історії", async (): Promise<void> => {
    vm.signOut();
    expect(vm.getSnapshot().signOut.pending).toBe(true);

    await vi.waitFor((): void => {
      expect(calls).toEqual(["reset items", "signOut", "navigate"]);
    });
    expect(router.navigate).toHaveBeenCalledWith(LOGIN_PATH, { replace: true });
  });

  it("невдалий вихід показує помилку, не переходить на вхід і знову дозволяє спробувати", async (): Promise<void> => {
    signOut.mockRejectedValueOnce(new Error("мережа"));

    vm.signOut();
    await vi.waitFor((): void => {
      expect(vm.getSnapshot().signOut.error).toBe(uk.settings.signOutFailed);
    });

    expect(vm.getSnapshot().signOut.pending).toBe(false);
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
