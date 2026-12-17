// Його імпортує vite.config.ts, тому тут не має бути імпортів (інакше конфіг Vite потягне Firebase SDK).

/** Конфіг Firebase для `initializeApp` і vite.config.ts. */
export type FirebaseEnvConfig = {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
};

/**
 * Читає конфіг Firebase зі змінних середовища `VITE_FIREBASE_*` (REQ-SEC-02).
 * Якщо якоїсь змінної бракує, кидає помилку з її назвою, щоб у конфіг не потрапило `undefined`.
 */
export function readFirebaseEnv(env: Readonly<Record<string, unknown>>): FirebaseEnvConfig {
  const missing: string[] = [];
  const read = (name: string): string => {
    const value = env[name];
    if (typeof value === "string" && value !== "") {
      return value;
    }
    missing.push(name);
    return "";
  };

  const config = {
    apiKey: read("VITE_FIREBASE_API_KEY"),
    authDomain: read("VITE_FIREBASE_AUTH_DOMAIN"),
    projectId: read("VITE_FIREBASE_PROJECT_ID"),
    appId: read("VITE_FIREBASE_APP_ID"),
  };

  if (missing.length > 0) {
    throw new Error(
      `Firebase не налаштовано: бракує змінних середовища ${missing.join(", ")}. ` +
        "Задайте їх у .env.local (docs/GUIDE.md); " +
        "для емуляторів — `npm run dev:emulators`.",
    );
  }

  return config;
}
