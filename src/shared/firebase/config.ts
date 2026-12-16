/**
 * Читає конфіг Firebase зі змінних середовища (`import.meta.env`, REQ-SEC-02).
 * Якщо якоїсь змінної бракує, кидає помилку з її назвою, щоб у конфіг не потрапило `undefined`.
 */
export function readFirebaseEnv(env: Readonly<Record<string, unknown>>) {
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
        "Локально: скопіюйте .env.example у .env.local і заповніть його " +
        "або запустіть `npm run dev:emulators` (docs/GUIDE.md).",
    );
  }

  return config;
}
