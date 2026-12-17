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
