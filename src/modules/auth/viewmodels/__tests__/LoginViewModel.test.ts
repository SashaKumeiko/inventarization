import { beforeEach, describe, expect, it } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import {
  createTestAuthStore,
  type FakeAuthApi,
  firebaseError,
} from "../../stores/__tests__/fakeAuthApi.ts";
import type { AuthStore } from "../../stores/AuthStore.ts";
import { LoginViewModel } from "../LoginViewModel.ts";

// Без React: справжній store над підміненим api і справжнім маппером (ADR-028).
let api: FakeAuthApi;
let store: AuthStore;
let vm: LoginViewModel;

/** Дає store завершити дії, що чекають на проміси api. */
function settle(): Promise<void> {
  return new Promise((resolve): void => {
    setTimeout(resolve, 0);
  });
}

/**
 * Вхід, що триває, доки тест не викличе `finish` (без коду — скасовано, інакше — помилка
 * Firebase); `finish` чекає, поки store обробить результат.
 */
function pendingSignIn(): (code?: string) => Promise<void> {
  let finish!: (code?: string) => void;
  api.signInWithGoogle.mockReturnValue(
    new Promise<void>((resolve, reject): void => {
      finish = (code): void => (code ? reject(firebaseError(code)) : resolve());
    }),
  );
  return async (code): Promise<void> => {
    finish(code);
    await settle();
  };
}

beforeEach((): void => {
  ({ api, store } = createTestAuthStore());
  vm = new LoginViewModel(store);
});

describe("LoginViewModel", (): void => {
  it("до входу — активна кнопка «Увійти через Google» без помилки", (): void => {
    expect(vm.getSnapshot()).toMatchObject({
      signInLabel: uk.auth.signInWithGoogle,
      isSigningIn: false,
      error: null,
    });
  });

  it("поки вхід триває, кнопка неактивна й показує стан завантаження; натискання не дублюють вхід", (): void => {
    pendingSignIn();

    vm.signIn();
    vm.signIn();

    expect(api.signInWithGoogle).toHaveBeenCalledTimes(1);
    expect(vm.getSnapshot()).toMatchObject({ isSigningIn: true });
  });

  it("помилка входу показується українською, а кнопка знову активна", async (): Promise<void> => {
    const finish = pendingSignIn();

    vm.signIn();
    await finish("auth/network-request-failed");

    expect(vm.getSnapshot()).toMatchObject({
      isSigningIn: false,
      error: uk.auth.signInErrors.network,
      signInLabel: uk.auth.signInWithGoogle,
    });
  });

  it("скасування входу користувачем — не помилка", async (): Promise<void> => {
    const finish = pendingSignIn();

    vm.signIn();
    await finish();

    expect(vm.getSnapshot()).toMatchObject({ isSigningIn: false, error: null });
  });

  it("помилка з результату redirect показується після повернення з Google", async (): Promise<void> => {
    api.completeRedirect.mockRejectedValue(firebaseError("auth/web-storage-unsupported"));

    store.start();
    await settle();

    expect(vm.getSnapshot().error).toBe(uk.auth.signInErrors.storageUnavailable);
  });

  it("до виходу через недійсну сесію пояснення немає", (): void => {
    expect(vm.getSnapshot().notice).toBeNull();
  });

  it("сесія завершилася — пояснення на екрані входу, після нового входу його немає", async (): Promise<void> => {
    api.verifySession.mockRejectedValueOnce(firebaseError("auth/invalid-refresh-token"));
    store.start();
    const onChange = api.subscribe.mock.calls[0]?.[0];
    onChange?.({ uid: "u1", email: "olia@example.com", displayName: "Оля" });
    await settle();
    onChange?.(null);

    expect(vm.getSnapshot().notice).toBe(uk.auth.sessionEnded);

    onChange?.({ uid: "u1", email: "olia@example.com", displayName: "Оля" });

    expect(vm.getSnapshot().notice).toBeNull();
  });

  it("нова спроба прибирає помилку попередньої", async (): Promise<void> => {
    const finish = pendingSignIn();
    vm.signIn();
    await finish("auth/internal-error");
    expect(vm.getSnapshot().error).toBe(uk.auth.signInErrors.unknown);

    pendingSignIn();
    vm.signIn();

    expect(vm.getSnapshot().error).toBeNull();
  });
});
