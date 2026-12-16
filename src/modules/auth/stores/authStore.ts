import { create } from "zustand";
import type { AuthUser } from "../../../shared/models/authUser.ts";
import type { SignInError } from "../../../shared/models/signInError.ts";
import { getAuthApi } from "../api/authApi.ts";

/**
 * `loading` — Firebase ще відновлює збережену сесію; `signedIn` — користувач увійшов
 * (`user` заповнено); `signedOut` — не увійшов.
 */
export type AuthStatus = "loading" | "signedIn" | "signedOut";

interface AuthState {
  status: AuthStatus;
  user: AuthUser | null;
  /** Вхід почався: сторінка переходить на Google. */
  signingIn: boolean;
  /**
   * Чому не вдалася остання спроба входу (зокрема та, з якою застосунок повернувся з Google);
   * `null` — помилки немає, зокрема якщо користувач скасував вхід.
   */
  signInError: SignInError | null;
  /** Відписка від api; є, коли `start` уже підписався. */
  unsubscribe: (() => void) | null;
  /**
   * Підписується на стан входу на весь час роботи застосунку і забирає помилку входу, з якою
   * застосунок повернувся з Google; повторний виклик нічого не робить. Викликається один раз
   * із `main.tsx`. Вихід прийде через ту саму підписку.
   */
  start: () => void;
  /** Вхід через Google; повторне натискання, поки вхід триває, нічого не робить. */
  signInWithGoogle: () => Promise<void>;
  /** Вихід з акаунта; `signedOut` прийде через підписку `start`. */
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()((set, get) => ({
  status: "loading",
  user: null,
  signingIn: false,
  signInError: null,
  unsubscribe: null,

  start: () => {
    if (get().unsubscribe) {
      return;
    }
    const api = getAuthApi();
    const unsubscribe = api.subscribe((user) => {
      set(user ? { status: "signedIn", user } : { status: "signedOut", user: null });
    });
    set({ unsubscribe });
    void api.getRedirectError().then((signInError) => {
      // Нова спроба, почата раніше, ніж прийшла відповідь, важливіша за стару помилку.
      if (signInError && !get().signingIn) {
        set({ signInError });
      }
    });
  },

  signInWithGoogle: async () => {
    if (get().signingIn) {
      return;
    }
    set({ signingIn: true, signInError: null });
    const signInError = await getAuthApi().signInWithGoogle();
    set({ signingIn: false, signInError });
  },

  signOut: () => getAuthApi().signOut(),
}));
