import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { uk } from "../../../shared/i18n/uk.ts";
import type { SignInError } from "../../../shared/models/signInError.ts";
import { useAuthStore } from "../stores/authStore.ts";
import { useLoginViewModel } from "./useLoginViewModel.ts";

// Справжній store над підміненим api. Сам api не імпортуємо — viewmodel не залежить від api
// навіть у тестах (ADR-019), тож мок створюється у vi.hoisted.
const api = vi.hoisted(() => ({
  subscribe: vi.fn<(onChange: (user: null) => void) => () => void>(),
  signInWithGoogle: vi.fn<() => Promise<SignInError | null>>(),
  getRedirectError: vi.fn<() => Promise<SignInError | null>>(),
}));
vi.mock("../api/authApi.ts", () => ({ getAuthApi: () => api }));

/** Вхід, що триває, доки тест не викличе `finish`. */
function pendingSignIn(): (error: SignInError | null) => void {
  let finish!: (error: SignInError | null) => void;
  api.signInWithGoogle.mockReturnValue(new Promise((resolve) => (finish = resolve)));
  return finish;
}

beforeEach(() => {
  api.subscribe.mockReturnValue(() => {});
  api.getRedirectError.mockResolvedValue(null);
});

afterEach(() => {
  useAuthStore.setState(useAuthStore.getInitialState(), true);
  vi.clearAllMocks();
});

describe("useLoginViewModel", () => {
  it("до входу — активна кнопка «Увійти через Google» без помилки", () => {
    const { result } = renderHook(() => useLoginViewModel());

    expect(result.current).toMatchObject({
      signInLabel: uk.auth.signInWithGoogle,
      isSigningIn: false,
      error: null,
    });
  });

  it("поки вхід триває, кнопка неактивна й показує стан завантаження; натискання не дублюють вхід", () => {
    pendingSignIn();
    const { result } = renderHook(() => useLoginViewModel());

    act(result.current.onSignIn);
    act(result.current.onSignIn);

    expect(api.signInWithGoogle).toHaveBeenCalledTimes(1);
    expect(result.current).toMatchObject({ signInLabel: uk.auth.signingIn, isSigningIn: true });
  });

  it("помилка входу показується українською, а кнопка знову активна", async () => {
    const finish = pendingSignIn();
    const { result } = renderHook(() => useLoginViewModel());

    act(result.current.onSignIn);
    finish("network");

    await waitFor(() => {
      expect(result.current.isSigningIn).toBe(false);
    });
    expect(result.current.error).toBe(uk.auth.signInErrors.network);
    expect(result.current.signInLabel).toBe(uk.auth.signInWithGoogle);
  });

  it("скасування входу користувачем — не помилка", async () => {
    const finish = pendingSignIn();
    const { result } = renderHook(() => useLoginViewModel());

    act(result.current.onSignIn);
    finish(null);

    await waitFor(() => {
      expect(result.current.isSigningIn).toBe(false);
    });
    expect(result.current.error).toBeNull();
  });

  it("помилка з результату redirect показується після повернення з Google", async () => {
    api.getRedirectError.mockResolvedValue("storageUnavailable");
    useAuthStore.getState().start();

    const { result } = renderHook(() => useLoginViewModel());

    await waitFor(() => {
      expect(result.current.error).toBe(uk.auth.signInErrors.storageUnavailable);
    });
  });

  it("нова спроба прибирає помилку попередньої", async () => {
    const finish = pendingSignIn();
    const { result } = renderHook(() => useLoginViewModel());
    act(result.current.onSignIn);
    finish("unknown");
    await waitFor(() => {
      expect(result.current.error).toBe(uk.auth.signInErrors.unknown);
    });

    pendingSignIn();
    act(result.current.onSignIn);

    expect(result.current.error).toBeNull();
  });
});
