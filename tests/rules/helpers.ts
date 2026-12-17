import { readFileSync } from "node:fs";
import { initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { serverTimestamp, Timestamp, type FieldValue } from "firebase/firestore";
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

/** Код запрошення нового домогосподарства з `newHousehold`. */
export const NEW_INVITE_CODE = "EFGH6789";

export const newHousehold = (uid: string, inviteCode = NEW_INVITE_CODE) => ({
  name: "Новий дім",
  ownerId: uid,
  memberIds: [uid],
  inviteCode,
  createdAt: serverTimestamp(),
  ...stamp(uid),
});

/** Builds profile fields for seeded documents and atomic join/create batches in rules tests. */
export const createUserProfileData = (
  uid: string,
  householdId: string,
  displayName = "Оля",
): { displayName: string; householdId: string; updatedAt: FieldValue; updatedBy: string } => ({
  displayName,
  householdId,
  ...stamp(uid),
});

export const newInvite = (uid: string, householdId: string) => ({ householdId, ...stamp(uid) });

/** Домогосподарство, де `uid` — власник і єдиний учасник, записане раніше: для `seed`. */
export const household = (uid: string, inviteCode = "ABCD2345") => ({
  ...newHousehold(uid, inviteCode),
  createdAt: past,
  updatedAt: past,
});

/** Профіль учасника `householdId`, записаний раніше: для `seed`. */
export const profile = (uid: string, householdId: string) => ({
  ...createUserProfileData(uid, householdId),
  updatedAt: past,
});

/**
 * Документи batch створення домогосподарства (ADR-029). Поле з об'єктом замінює документ,
 * `null` — пропускає його; `inviteCode` — id документа запрошення.
 */
interface HouseholdBatch {
  household?: object;
  invite?: object | null;
  profile?: object | null;
  inviteCode?: string;
}

/** Batch від імені `uid`: `households/{householdId}`, `invites/{code}` і `users/{uid}`. */
export function createHousehold(uid: string, householdId: string, docs: HouseholdBatch = {}) {
  const client = db(uid);
  const batch = client.batch();
  const inviteCode = docs.inviteCode ?? NEW_INVITE_CODE;
  batch.set(client.doc(`households/${householdId}`), docs.household ?? newHousehold(uid));
  if (docs.invite !== null) {
    batch.set(client.doc(`invites/${inviteCode}`), docs.invite ?? newInvite(uid, householdId));
  }
  if (docs.profile !== null) {
    batch.set(client.doc(`users/${uid}`), docs.profile ?? createUserProfileData(uid, householdId));
  }
  return batch.commit();
}
