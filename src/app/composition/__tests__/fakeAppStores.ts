import { type AuthApi, AuthMapper, AuthStore } from "../../../modules/auth/composition.ts";
import { UpdateStore } from "../../pwa/composition.ts";
import type { AppStores } from "../appStores.ts";

type AuthChange = Parameters<Parameters<AuthApi["subscribe"]>[0]>[0];

export interface FakeAppStores {
  stores: AppStores;
  /** Стан входу так, як його повідомила б підписка Firebase; до першого виклику — `loading`. */
  setSignedIn: (signedIn: boolean) => void;
  /** Нова версія чекає, як після події vite-plugin-pwa `onNeedRefresh`. */
  announceUpdate: () => void;
}

/**
 * Запущені stores застосунку над підміненими api без Firebase і service worker (ADR-028). Стан
 * тест задає не напряму, а так, як його повідомили б api: `setSignedIn`, `announceUpdate`.
 * `signOut` замінює вихід в api (за замовчуванням — успіх і `signedOut` через підписку).
 */
export function createFakeAppStores(
  options: { signOut?: () => Promise<void> } = {},
): FakeAppStores {
  let onAuthChange: ((user: AuthChange) => void) | undefined;
  let onNeedRefresh: (() => void) | undefined;
  const setSignedIn = (signedIn: boolean) => {
    onAuthChange?.(signedIn ? { uid: "u1", email: null, displayName: "Оля" } : null);
  };
  const stores: AppStores = {
    auth: new AuthStore(
      {
        subscribe: (onChange) => {
          onAuthChange = onChange;
          return () => {};
        },
        signInWithGoogle: () => new Promise(() => {}),
        completeRedirect: () => Promise.resolve(),
        signOut:
          options.signOut ??
          (async () => {
            setSignedIn(false);
          }),
      },
      new AuthMapper(),
    ),
    update: new UpdateStore({
      register: (callback) => {
        onNeedRefresh = callback;
        return { activateUpdate: () => new Promise(() => {}) };
      },
    }),
  };
  stores.auth.start();
  stores.update.register();
  return { stores, setSignedIn, announceUpdate: () => onNeedRefresh?.() };
}
