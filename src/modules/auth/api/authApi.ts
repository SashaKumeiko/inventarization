import { type Auth, onAuthStateChanged, signOut, type User } from "firebase/auth";
import { getFirebase } from "../../../shared/firebase/firebase.ts";
import type { AuthUser } from "../../../shared/models/authUser.ts";

export interface AuthApi {
  /**
   * Стан входу: перший виклик — коли Firebase відновив збережену сесію (або її немає), далі —
   * при кожному вході й виході. Повертає функцію відписки.
   */
  subscribe: (onChange: (user: AuthUser | null) => void) => () => void;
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
    signOut: () => signOut(auth),
  };
}

let instance: AuthApi | undefined;

/** Api застосунку над `getFirebase().auth`; створюється під час першого виклику, а не імпорту. */
export function getAuthApi(): AuthApi {
  instance ??= createAuthApi(getFirebase().auth);
  return instance;
}
