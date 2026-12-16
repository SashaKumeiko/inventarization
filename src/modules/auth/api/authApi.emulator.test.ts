import { deleteApp, initializeApp } from "firebase/app";
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  signOut,
} from "firebase/auth";
import { afterAll, describe, expect, it, vi } from "vitest";
import type { AuthUser } from "../../../shared/models/authUser.ts";
import { createAuthApi } from "./authApi.ts";

// Тест іде в node, але `src/` типізується без типів node (tsconfig.app.json).
declare const process: { env: Record<string, string | undefined> };

// Тест на емуляторі Auth (`npm run test:rules`, ADR-021): справжній SDK, власний екземпляр Auth
// замість getFirebase(), який читає конфіг застосунку. Проєкт (GCLOUD_PROJECT) і адресу
// емулятора (FIREBASE_AUTH_EMULATOR_HOST) задає `firebase emulators:exec`.
const app = initializeApp(
  { apiKey: "demo-api-key", projectId: process.env.GCLOUD_PROJECT },
  "auth-api",
);
const auth = getAuth(app);
connectAuthEmulator(auth, `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}`);

afterAll(async () => {
  await deleteApp(app);
});

describe("authApi на емуляторі", () => {
  it("subscribe повідомляє вхід і вихід доменним AuthUser, а не об'єктом Firebase", async () => {
    const changes: (AuthUser | null)[] = [];
    const unsubscribe = createAuthApi(auth).subscribe((user) => changes.push(user));

    await vi.waitFor(() => {
      expect(changes).toEqual([null]);
    });

    const email = `${crypto.randomUUID()}@example.com`;
    const { user } = await createUserWithEmailAndPassword(auth, email, "secret123");
    await vi.waitFor(() => {
      expect(changes).toHaveLength(2);
    });
    // toStrictEqual відрізняє простий об'єкт від екземпляра класу Firebase User.
    expect(changes[1]).toStrictEqual({ uid: user.uid, email, displayName: null });

    await signOut(auth);
    await vi.waitFor(() => {
      expect(changes).toHaveLength(3);
    });
    expect(changes[2]).toBeNull();

    unsubscribe();
  });
});
