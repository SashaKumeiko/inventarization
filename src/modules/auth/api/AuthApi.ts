import {
  type Auth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithRedirect,
  signOut,
} from "firebase/auth";
import type { AuthUserDto } from "../dto/authUser.ts";

/**
 * Доступ до Firebase Auth (ADR-021, ADR-027, ADR-028): лише виклики SDK над переданим
 * екземпляром Auth (застосунок передає `getFirebase().auth`, тест — свій). Користувача й помилки
 * віддає як є, у доменні типи їх перетворює `AuthMapper`.
 */
export class AuthApi {
  private readonly auth: Auth;

  constructor(auth: Auth) {
    this.auth = auth;
  }

  /**
   * Стан входу: перший виклик — коли Firebase відновив збережену сесію (або її немає), далі —
   * при кожному вході й виході. Повертає функцію відписки.
   */
  subscribe(onChange: (user: AuthUserDto | null) => void): () => void {
    return onAuthStateChanged(this.auth, onChange);
  }

  /**
   * Переводить сторінку на вхід Google (redirect). Після входу застосунок завантажується заново,
   * а користувача повідомить `subscribe`. Проміс завершується, лише якщо вхід не почався
   * (відхиляється помилкою Firebase) або користувач повернувся «Назад» зі сторінки Google
   * (виконується).
   */
  signInWithGoogle(): Promise<void> {
    return new Promise((resolve, reject): void => {
      // «Назад» зі сторінки Google відновлює цю сторінку з bfcache, а проміс redirect так і
      // не завершується: без цього кнопка лишилася б у стані завантаження.
      const pageshow = new AbortController();
      window.addEventListener(
        "pageshow",
        (event): void => {
          if (event.persisted) {
            resolve();
          }
        },
        { once: true, signal: pageshow.signal },
      );
      signInWithRedirect(this.auth, new GoogleAuthProvider()).catch((error: unknown): void => {
        pageshow.abort();
        reject(error);
      });
    });
  }

  /** Результат входу, з яким застосунок повернувся з Google: відхиляється помилкою Firebase. */
  async completeRedirect(): Promise<void> {
    await getRedirectResult(this.auth);
  }

  /**
   * Перевіряє сесію на сервері: примусово оновлює токен поточного користувача (AUTH-06).
   * Відхиляється помилкою Firebase як є: недійсна сесія (`auth/invalid-refresh-token`,
   * `auth/user-disabled`…) чи мережа (`auth/network-request-failed`). Без користувача нічого
   * не робить.
   */
  async verifySession(): Promise<void> {
    await this.auth.currentUser?.getIdToken(true);
  }

  /** Вихід з акаунта; новий стан (`null`) приходить через `subscribe`. */
  signOut(): Promise<void> {
    return signOut(this.auth);
  }
}
