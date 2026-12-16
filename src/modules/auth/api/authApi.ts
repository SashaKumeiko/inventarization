import { type Auth, onAuthStateChanged, type User } from "firebase/auth";
import { getFirebase } from "../../../shared/firebase/firebase.ts";
import type { AuthUser } from "../../../shared/models/authUser.ts";

export interface AuthApi {
  /**
   * Стан входу: перший виклик — коли Firebase відновив збережену сесію (або її немає), далі —
   * при кожному вході й виході. Повертає функцію відписки.
   */
  subscribe: (onChange: (user: AuthUser | null) => void) => () => void;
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
  };
}

let instance: AuthApi | undefined;

/** Api застосунку над `getFirebase().auth`; створюється під час першого виклику, а не імпорту. */
export function getAuthApi(): AuthApi {
  instance ??= createAuthApi(getFirebase().auth);
  return instance;
}
