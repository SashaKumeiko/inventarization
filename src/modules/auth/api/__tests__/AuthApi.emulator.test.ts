import { deleteApp, initializeApp } from "firebase/app";
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth } from "firebase/auth";
import { afterAll, describe, expect, it, vi } from "vitest";
import type { AuthUserDto } from "../../dto/authUser.ts";
import { AuthApi } from "../AuthApi.ts";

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

afterAll(async (): Promise<void> => {
  await deleteApp(app);
});

describe("AuthApi на емуляторі", (): void => {
  it("subscribe повідомляє вхід користувачем Firebase і вихід після signOut", async (): Promise<void> => {
    const api = new AuthApi(auth);
    const changes: (AuthUserDto | null)[] = [];
    const unsubscribe = api.subscribe((user): void => {
      changes.push(user);
    });

    await vi.waitFor((): void => {
      expect(changes).toEqual([null]);
    });

    const email = `${crypto.randomUUID()}@example.com`;
    const { user } = await createUserWithEmailAndPassword(auth, email, "secret123");
    await vi.waitFor((): void => {
      expect(changes).toHaveLength(2);
    });
    // Api не перетворює користувача: це робить AuthMapper.
    expect(changes[1]).toMatchObject({ uid: user.uid, email, displayName: null });

    await api.signOut();
    await vi.waitFor((): void => {
      expect(changes).toHaveLength(3);
    });
    expect(changes[2]).toBeNull();

    unsubscribe();
  });

  it("вихід працює, коли акаунта вже немає й токен не оновлюється", async (): Promise<void> => {
    const email = `${crypto.randomUUID()}@example.com`;
    const { user } = await createUserWithEmailAndPassword(auth, email, "secret123");
    const accountsUrl = `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/emulator/v1/projects/${process.env.GCLOUD_PROJECT}/accounts`;
    await fetch(accountsUrl, { method: "DELETE" });

    await expect(user.getIdToken(true)).rejects.toMatchObject({
      code: "auth/invalid-refresh-token",
    });
    expect(auth.currentUser).not.toBeNull();

    await new AuthApi(auth).signOut();
    expect(auth.currentUser).toBeNull();
  });
});
