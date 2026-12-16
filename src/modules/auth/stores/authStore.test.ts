import { afterEach, describe, expect, it, vi } from "vitest";
import type { AuthUser } from "../../../shared/models/authUser.ts";
import type { AuthApi } from "../api/authApi.ts";
import { useAuthStore } from "./authStore.ts";

// Firebase у тесті не потрібен: підміняємо api і викликаємо його колбек самі.
const subscribe = vi.hoisted(() => vi.fn<AuthApi["subscribe"]>(() => () => {}));
const signOut = vi.hoisted(() => vi.fn<AuthApi["signOut"]>(() => Promise.resolve()));
vi.mock("../api/authApi.ts", () => ({ getAuthApi: () => ({ subscribe, signOut }) }));

const olia: AuthUser = { uid: "u1", email: "olia@example.com", displayName: "Оля" };

/** Запускає store і повертає колбек, яким api повідомляє про стан входу. */
function startStore(): (user: AuthUser | null) => void {
  useAuthStore.getState().start();
  const onChange = subscribe.mock.calls[0]?.[0];
  if (!onChange) {
    throw new Error("store не підписався на api");
  }
  return onChange;
}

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

    expect(subscribe).toHaveBeenCalledTimes(1);
  });

  it("signOut викликає вихід в api", async () => {
    await useAuthStore.getState().signOut();

    expect(signOut).toHaveBeenCalledTimes(1);
  });
});
