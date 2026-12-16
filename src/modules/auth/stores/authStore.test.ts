import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthUser } from "../../../shared/models/authUser.ts";
import type { AuthApi } from "../api/authApi.ts";
import { useAuthStore } from "./authStore.ts";

// Firebase у тесті не потрібен: підміняємо api і викликаємо його колбек самі.
const api = vi.hoisted(() => ({
  subscribe: vi.fn<AuthApi["subscribe"]>(),
  signInWithGoogle: vi.fn<AuthApi["signInWithGoogle"]>(),
  getRedirectError: vi.fn<AuthApi["getRedirectError"]>(),
  signOut: vi.fn<AuthApi["signOut"]>(),
}));
vi.mock("../api/authApi.ts", () => ({ getAuthApi: () => api }));

const olia: AuthUser = { uid: "u1", email: "olia@example.com", displayName: "Оля" };

/** Запускає store і повертає колбек, яким api повідомляє про стан входу. */
function startStore(): (user: AuthUser | null) => void {
  useAuthStore.getState().start();
  const onChange = api.subscribe.mock.calls[0]?.[0];
  if (!onChange) {
    throw new Error("store не підписався на api");
  }
  return onChange;
}

beforeEach(() => {
  api.subscribe.mockReturnValue(() => {});
  api.getRedirectError.mockResolvedValue(null);
  api.signOut.mockResolvedValue();
});

afterEach(() => {
  useAuthStore.setState(useAuthStore.getInitialState(), true);
  vi.clearAllMocks();
});

describe("authStore", () => {
  it("до відповіді api — loading без користувача", () => {
    startStore();

    expect(useAuthStore.getState()).toMatchObject({ status: "loading", user: null });
  });

  it("loading → signedIn → signedOut", () => {
    const onChange = startStore();

    onChange(olia);
    expect(useAuthStore.getState()).toMatchObject({ status: "signedIn", user: olia });

    onChange(null);
    expect(useAuthStore.getState()).toMatchObject({ status: "signedOut", user: null });
  });

  it("повторний start не підписується вдруге", () => {
    startStore();
    useAuthStore.getState().start();

    expect(api.subscribe).toHaveBeenCalledTimes(1);
    expect(api.getRedirectError).toHaveBeenCalledTimes(1);
  });

  it("помилка з результату redirect не затирає нову спробу входу, почату раніше", async () => {
    const redirectError = Promise.resolve("network" as const);
    api.getRedirectError.mockReturnValue(redirectError);
    api.signInWithGoogle.mockReturnValue(new Promise(() => {}));

    startStore();
    void useAuthStore.getState().signInWithGoogle();
    await redirectError;

    expect(useAuthStore.getState()).toMatchObject({ signingIn: true, signInError: null });
  });

  it("signOut викликає вихід в api", async () => {
    await useAuthStore.getState().signOut();

    expect(api.signOut).toHaveBeenCalledTimes(1);
  });
});
