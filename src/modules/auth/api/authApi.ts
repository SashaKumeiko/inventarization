import {
  type Auth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithRedirect,
  signOut,
  type User,
} from "firebase/auth";
import { getFirebase } from "../../../shared/firebase/firebase.ts";
import type { AuthUser } from "../../../shared/models/authUser.ts";
import type { SignInError } from "../../../shared/models/signInError.ts";
import { toSignInError } from "./signInError.ts";

export interface AuthApi {
  /**
   * Стан входу: перший виклик — коли Firebase відновив збережену сесію (або її немає), далі —
   * при кожному вході й виході. Повертає функцію відписки.
   */
  subscribe: (onChange: (user: AuthUser | null) => void) => () => void;
  /**
   * Переводить сторінку на вхід Google (redirect). Після входу застосунок завантажується заново,
   * а користувача повідомить `subscribe`. Проміс завершується, лише якщо вхід не почався
   * (код помилки) або користувач скасував вхід, зокрема «Назад» зі сторінки Google (`null`).
   */
  signInWithGoogle: () => Promise<SignInError | null>;
  /** Помилка входу, з яким застосунок повернувся з Google, або `null` (входу не було, він вдався чи скасований). */
  getRedirectError: () => Promise<SignInError | null>;
  /**
   * Вихід з акаунта; новий стан (`null`) приходить через `subscribe`. Відхиляється невизначеною
   * помилкою Firebase, яку викликач показує загальним текстом (свідомий виняток із доменних типів).
   */
  signOut: () => Promise<void>;
}

function toAuthUser(user: User): AuthUser {
  return { uid: user.uid, email: user.email, displayName: user.displayName };
}

/** Api над переданим екземпляром Auth: тест на емуляторі передає свій (ADR-021). */
export function createAuthApi(auth: Auth): AuthApi {
  return {
    subscribe: (onChange) =>
      onAuthStateChanged(auth, (user) => {
        onChange(user ? toAuthUser(user) : null);
      }),

    signInWithGoogle: () =>
      new Promise((resolve) => {
        // «Назад» зі сторінки Google відновлює цю сторінку з bfcache, а проміс redirect так і
        // не завершується: без цього кнопка лишилася б у стані завантаження.
        const pageshow = new AbortController();
        window.addEventListener(
          "pageshow",
          (event) => {
            if (event.persisted) {
              resolve(null);
            }
          },
          { once: true, signal: pageshow.signal },
        );
        signInWithRedirect(auth, new GoogleAuthProvider()).catch((error: unknown) => {
          pageshow.abort();
          resolve(toSignInError(error));
        });
      }),

    getRedirectError: () =>
      getRedirectResult(auth).then(
        () => null,
        (error: unknown) => toSignInError(error),
      ),

    signOut: () => signOut(auth),
  };
}

let instance: AuthApi | undefined;

/** Api застосунку над `getFirebase().auth`; створюється під час першого виклику, а не імпорту. */
export function getAuthApi(): AuthApi {
  instance ??= createAuthApi(getFirebase().auth);
  return instance;
}
