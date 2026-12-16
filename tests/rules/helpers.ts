import { readFileSync } from "node:fs";
import { initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { serverTimestamp, Timestamp } from "firebase/firestore";
import { afterAll, beforeAll } from "vitest";

let testEnv: RulesTestEnvironment;

/**
 * Піднімає тестове середовище правил для файлу тестів. projectId (GCLOUD_PROJECT) і адресу
 * емулятора (FIRESTORE_EMULATOR_HOST) задає `firebase emulators:exec` у `npm run test:rules` (ADR-017).
 */
export function setupTestEnv(): void {
  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      firestore: { rules: readFileSync("firestore.rules", "utf8") },
    });
  });
  afterAll(async () => {
    await testEnv.cleanup();
  });
}

/** Очищає Firestore і записує документи в обхід правил. */
export async function seed(docs: Record<string, object>): Promise<void> {
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (context) => {
    for (const [path, data] of Object.entries(docs)) {
      await context.firestore().doc(path).set(data);
    }
  });
}

/** Клієнт від імені користувача `uid`; без `uid` — неавтентифікований. */
export const db = (uid?: string) =>
  (uid ? testEnv.authenticatedContext(uid) : testEnv.unauthenticatedContext()).firestore();

export const past = Timestamp.fromDate(new Date("2026-12-01T10:00:00Z"));

export const stamp = (uid: string) => ({ updatedAt: serverTimestamp(), updatedBy: uid });

export const newHousehold = (uid: string) => ({
  name: "Новий дім",
  ownerId: uid,
  memberIds: [uid],
  inviteCode: "EFGH6789",
  createdAt: serverTimestamp(),
  ...stamp(uid),
});

/** Домогосподарство, де `uid` — власник і єдиний учасник, записане раніше: для `seed`. */
export const household = (uid: string) => ({
  ...newHousehold(uid),
  createdAt: past,
  updatedAt: past,
});
