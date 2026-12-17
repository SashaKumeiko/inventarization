import { describe, expect, it } from "vitest";
import { readFirebaseEnv } from "../config.ts";

const fullEnv = {
  VITE_FIREBASE_API_KEY: "key",
  VITE_FIREBASE_AUTH_DOMAIN: "example.firebaseapp.com",
  VITE_FIREBASE_PROJECT_ID: "example",
  VITE_FIREBASE_APP_ID: "1:2:web:3",
};

describe("readFirebaseEnv", (): void => {
  it("збирає конфіг Firebase зі змінних VITE_FIREBASE_*", (): void => {
    expect(readFirebaseEnv(fullEnv)).toEqual({
      apiKey: "key",
      authDomain: "example.firebaseapp.com",
      projectId: "example",
      appId: "1:2:web:3",
    });
  });

  it("називає в помилці кожну відсутню чи порожню змінну", (): void => {
    const env = { ...fullEnv, VITE_FIREBASE_API_KEY: "", VITE_FIREBASE_APP_ID: undefined };
    expect((): void => {
      readFirebaseEnv(env);
    }).toThrow(/бракує змінних середовища VITE_FIREBASE_API_KEY, VITE_FIREBASE_APP_ID\./);
  });
});
