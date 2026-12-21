import { beforeEach, describe, expect, it } from "vitest";
import type { AuthUserDto } from "../../dto/authUser.ts";
import { createTestAuthStore, type FakeAuthApi, firebaseError } from "./fakeAuthApi.ts";
import type { AuthStore } from "../AuthStore.ts";

// Firebase у тесті не потрібен: store отримує підмінений api і справжній маппер (ADR-027, ADR-028).
const olia: AuthUserDto = { uid: "u1", email: "olia@example.com", displayName: "Оля" };
let api: FakeAuthApi;
let store: AuthStore;

/** Запускає store і повертає колбек, яким api повідомляє про стан входу. */
function startStore(): (user: AuthUserDto | null) => void {
  store.start();
  const onChange = api.subscribe.mock.calls[0]?.[0];
  if (!onChange) {
    throw new Error("store не підписався на api");
  }
  return onChange;
}

/** Дає store завершити дії, що чекають на проміси api. */
function settle(): Promise<void> {
  return new Promise((resolve): void => {
    setTimeout(resolve, 0);
  });
}

beforeEach((): void => {
  ({ api, store } = createTestAuthStore());
});

describe("AuthStore", (): void => {
  it("до відповіді api — loading без користувача", (): void => {
    startStore();

    expect(store.state.getState()).toMatchObject({ status: "loading", user: null });
  });

  it("loading → signedIn (користувач — простий об'єкт від маппера) → signedOut", (): void => {
    const onChange = startStore();

    // Як Firebase User: крім полів AuthUserDto, має й інші.
    onChange(Object.assign({ providerId: "firebase" }, olia));
    expect(store.state.getState().status).toBe("signedIn");
    expect(store.state.getState().user).toStrictEqual(olia);

    onChange(null);
    expect(store.state.getState()).toMatchObject({ status: "signedOut", user: null });
  });

  it("повторний start не підписується вдруге", (): void => {
    startStore();
    store.start();

    expect(api.subscribe).toHaveBeenCalledTimes(1);
    expect(api.completeRedirect).toHaveBeenCalledTimes(1);
  });

  it("помилка з результату redirect не затирає нову спробу входу, почату раніше", async (): Promise<void> => {
    const redirect = Promise.reject(firebaseError("auth/timeout"));
    api.completeRedirect.mockReturnValue(redirect);
    api.signInWithGoogle.mockReturnValue(new Promise((): void => {}));

    startStore();
    void store.signInWithGoogle();
    await redirect.catch((): undefined => undefined);

    expect(store.state.getState()).toMatchObject({ signingIn: true, signInError: null });
  });

  it("signOut викликає вихід в api: поки триває — signingOut, після — успіх", async (): Promise<void> => {
    const result = store.signOut();
    expect(store.state.getState().signingOut).toBe(true);

    await expect(result).resolves.toBe(true);
    expect(api.signOut).toHaveBeenCalledTimes(1);
    expect(store.state.getState()).toMatchObject({ signingOut: false, signOutFailed: false });
  });

  it("невдалий signOut не кидає, а позначає signOutFailed; нова спроба скидає позначку", async (): Promise<void> => {
    api.signOut.mockRejectedValueOnce(new Error("мережа"));

    await expect(store.signOut()).resolves.toBe(false);
    expect(store.state.getState()).toMatchObject({ signingOut: false, signOutFailed: true });

    const retry = store.signOut();
    expect(store.state.getState().signOutFailed).toBe(false);
    await retry;
  });
});

describe("AuthStore: недійсна сесія (AUTH-06)", (): void => {
  it("перевіряє сесію після кожного входу, зокрема відновленого на старті", (): void => {
    const onChange = startStore();

    onChange(olia);

    expect(api.verifySession).toHaveBeenCalledTimes(1);
  });

  it.each([
    "auth/invalid-refresh-token",
    "auth/user-token-expired",
    "auth/user-disabled",
    "auth/user-not-found",
    "auth/invalid-user-token",
  ])(
    "%s — вихід з поясненням: спершу signedOut, потім signOut в api",
    async (code): Promise<void> => {
      api.verifySession.mockRejectedValue(firebaseError(code));
      let statusWhenSigningOut: string | undefined;
      api.signOut.mockImplementation(async (): Promise<void> => {
        statusWhenSigningOut = store.state.getState().status;
      });
      const onChange = startStore();

      onChange(olia);
      await settle();
      onChange(null);

      expect(statusWhenSigningOut).toBe("signedOut");
      expect(api.signOut).toHaveBeenCalledTimes(1);
      expect(store.state.getState()).toMatchObject({
        status: "signedOut",
        user: null,
        sessionEnded: true,
      });
    },
  );

  it.each(["auth/network-request-failed", "auth/timeout", "auth/internal-error"])(
    "%s (офлайн чи збій) — не вихід",
    async (code): Promise<void> => {
      api.verifySession.mockRejectedValue(firebaseError(code));
      const onChange = startStore();

      onChange(olia);
      await settle();

      expect(api.signOut).not.toHaveBeenCalled();
      expect(store.state.getState()).toMatchObject({
        status: "signedIn",
        user: olia,
        sessionEnded: false,
      });
    },
  );

  it("verifySession без користувача нічого не перевіряє", async (): Promise<void> => {
    startStore();

    await store.verifySession();

    expect(api.verifySession).not.toHaveBeenCalled();
  });

  it("відповідь перевірки для попереднього користувача не виводить нового", async (): Promise<void> => {
    let reject!: (error: unknown) => void;
    api.verifySession.mockReturnValueOnce(
      new Promise<void>((_resolve, rejectPromise): void => {
        reject = rejectPromise;
      }),
    );
    const onChange = startStore();
    onChange(olia);

    await store.signOut();
    onChange(null);
    onChange({ uid: "u2", email: "petro@example.com", displayName: "Петро" });
    reject(firebaseError("auth/invalid-refresh-token"));
    await settle();

    expect(api.signOut).toHaveBeenCalledTimes(1);
    expect(store.state.getState()).toMatchObject({ status: "signedIn", sessionEnded: false });
  });

  it("Firebase вийшов сам (не через signOut) — сесія завершилася", (): void => {
    const onChange = startStore();
    onChange(olia);

    onChange(null);

    expect(store.state.getState()).toMatchObject({ status: "signedOut", sessionEnded: true });
  });

  it("вихід кнопкою «Вийти» — без пояснення", async (): Promise<void> => {
    const onChange = startStore();
    onChange(olia);

    await store.signOut();
    onChange(null);

    expect(store.state.getState()).toMatchObject({ status: "signedOut", sessionEnded: false });
  });

  it("нова спроба входу прибирає пояснення", (): void => {
    api.signInWithGoogle.mockReturnValue(new Promise((): void => {}));
    const onChange = startStore();
    onChange(olia);
    onChange(null);
    expect(store.state.getState().sessionEnded).toBe(true);

    void store.signInWithGoogle();

    expect(store.state.getState().sessionEnded).toBe(false);
  });

  it("новий вхід прибирає пояснення", async (): Promise<void> => {
    api.verifySession.mockRejectedValueOnce(firebaseError("auth/invalid-refresh-token"));
    const onChange = startStore();
    onChange(olia);
    await settle();
    onChange(null);
    expect(store.state.getState().sessionEnded).toBe(true);

    onChange(olia);

    expect(store.state.getState()).toMatchObject({ status: "signedIn", sessionEnded: false });
  });
});
