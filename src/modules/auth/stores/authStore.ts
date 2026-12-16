import { create } from "zustand";
import type { AuthUser } from "../../../shared/models/authUser.ts";
import { getAuthApi } from "../api/authApi.ts";

/**
 * `loading` — Firebase ще відновлює збережену сесію; `signedIn` — користувач увійшов
 * (`user` заповнено); `signedOut` — не увійшов.
 */
export type AuthStatus = "loading" | "signedIn" | "signedOut";

interface AuthState {
  status: AuthStatus;
  user: AuthUser | null;
  /** Відписка від api; є, коли `start` уже підписався. */
  unsubscribe: (() => void) | null;
  /**
   * Підписується на стан входу на весь час роботи застосунку; повторний виклик нічого не робить.
   * Викликається один раз із `main.tsx`. Вихід (AUTH-05) прийде через ту саму підписку.
   */
  start: () => void;
}

export const useAuthStore = create<AuthState>()((set, get) => ({
  status: "loading",
  user: null,
  unsubscribe: null,

  start: () => {
    if (get().unsubscribe) {
      return;
    }
    const unsubscribe = getAuthApi().subscribe((user) => {
      set(user ? { status: "signedIn", user } : { status: "signedOut", user: null });
    });
    set({ unsubscribe });
  },
}));
