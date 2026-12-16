import { initializeApp } from "firebase/app";
import { type Auth, connectAuthEmulator, getAuth } from "firebase/auth";
import {
  type Firestore,
  connectFirestoreEmulator,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from "firebase/firestore";
import { readFirebaseEnv } from "./config.ts";

export interface FirebaseServices {
  db: Firestore;
  auth: Auth;
}

let services: FirebaseServices | undefined;

function initFirebase(): FirebaseServices {
  const app = initializeApp(readFirebaseEnv(import.meta.env));
  // Офлайн-кеш в IndexedDB, спільний для кількох вкладок (REQ-OFF-03).
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });
  const auth = getAuth(app);

  // Лише в режимі Vite `emulators` (ADR-017). Vite підставляє MODE під час збірки, тож у
  // production-збірці цієї гілки немає.
  if (import.meta.env.MODE === "emulators") {
    // Порти — як у firebase.json.
    connectFirestoreEmulator(db, "127.0.0.1", 8080);
    // Auth — через `localhost`, як і застосунок (ADR-022). Без disableWarnings Auth показує
    // внизу банер емулятора, що закриває навігацію.
    connectAuthEmulator(auth, "http://localhost:9099", { disableWarnings: true });
  }

  return { db, auth };
}

/**
 * Firestore і Auth застосунку (ADR-017). Єдине місце, де ініціалізується Firebase;
 * шари `api/` беруть звідси `db` і `auth`. Перший виклик (під час старту, `main.tsx`)
 * перевіряє змінні середовища й підключає емулятори, наступні повертають ті самі екземпляри.
 */
export function getFirebase(): FirebaseServices {
  services ??= initFirebase();
  return services;
}
