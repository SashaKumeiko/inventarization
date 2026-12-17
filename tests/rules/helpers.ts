import { readFileSync } from "node:fs";
import {
  initializeTestEnvironment,
  type RulesTestContext,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { arrayUnion, serverTimestamp, Timestamp, type FieldValue } from "firebase/firestore";
import { afterAll, beforeAll } from "vitest";

let testEnv: RulesTestEnvironment;

/**
 * Піднімає тестове середовище правил для файлу тестів. projectId (GCLOUD_PROJECT) і адресу
 * емулятора (FIRESTORE_EMULATOR_HOST) задає `firebase emulators:exec` у `npm run test:rules` (ADR-017).
 */
export function setupTestEnv(): void {
  beforeAll(async (): Promise<void> => {
    testEnv = await initializeTestEnvironment({
      firestore: { rules: readFileSync("firestore.rules", "utf8") },
    });
  });
  afterAll(async (): Promise<void> => {
    await testEnv.cleanup();
  });
}

/** Очищає Firestore і записує документи в обхід правил. */
export async function seed(docs: Record<string, object>): Promise<void> {
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (context): Promise<void> => {
    for (const [path, data] of Object.entries(docs)) {
      await context.firestore().doc(path).set(data);
    }
  });
}

/** Клієнт від імені користувача `uid`; без `uid` — неавтентифікований. */
export const db = (uid?: string): ReturnType<RulesTestContext["firestore"]> =>
  (uid ? testEnv.authenticatedContext(uid) : testEnv.unauthenticatedContext()).firestore();

export const past = Timestamp.fromDate(new Date("2026-12-01T10:00:00Z"));

export const stamp = (
  uid: string,
): {
  updatedAt: FieldValue;
  updatedBy: string;
} => ({ updatedAt: serverTimestamp(), updatedBy: uid });

/** Код запрошення нового домогосподарства з `newHousehold`. */
export const NEW_INVITE_CODE = "EFGH6789";

export const newHousehold = (
  uid: string,
  inviteCode = NEW_INVITE_CODE,
): {
  updatedAt: FieldValue;
  updatedBy: string;
  name: string;
  ownerId: string;
  memberIds: string[];
  inviteCode: string;
  createdAt: FieldValue;
} => ({
  name: "Новий дім",
  ownerId: uid,
  memberIds: [uid],
  inviteCode,
  createdAt: serverTimestamp(),
  ...stamp(uid),
});

/** Новий профіль з серверним часом: для batch створення й приєднання, а через `profile` — для `seed`. */
export const newProfile = (
  uid: string,
  householdId: string,
  displayName = "Оля",
): { displayName: string; householdId: string; updatedAt: FieldValue; updatedBy: string } => ({
  displayName,
  householdId,
  ...stamp(uid),
});

export const newInvite = (
  uid: string,
  householdId: string,
): {
  updatedAt: FieldValue;
  updatedBy: string;
  householdId: string;
} => ({ householdId, ...stamp(uid) });

/** Домогосподарство, де `uid` — власник і єдиний учасник, записане раніше: для `seed`. */
export const household = (
  uid: string,
  inviteCode = "ABCD2345",
): {
  updatedBy: string;
  name: string;
  ownerId: string;
  memberIds: string[];
  inviteCode: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
} => ({
  ...newHousehold(uid, inviteCode),
  createdAt: past,
  updatedAt: past,
});

/** Профіль учасника `householdId`, записаний раніше: для `seed`. */
export const profile = (
  uid: string,
  householdId: string,
): {
  displayName: string;
  householdId: string;
  updatedBy: string;
  updatedAt: Timestamp;
} => ({
  ...newProfile(uid, householdId),
  updatedAt: past,
});

/**
 * Домогосподарство `householdId` з кодом `inviteCode`, його запрошення й профіль власника `uid`,
 * записані раніше: для `seed`.
 */
export const memberHousehold = (
  uid: string,
  householdId: string,
  inviteCode = "ABCD2345",
): Record<string, object> => ({
  [`households/${householdId}`]: household(uid, inviteCode),
  [`invites/${inviteCode}`]: { ...newInvite(uid, householdId), updatedAt: past },
  [`users/${uid}`]: profile(uid, householdId),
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
export function createHousehold(
  uid: string,
  householdId: string,
  docs: HouseholdBatch = {},
): Promise<void> {
  const client = db(uid);
  const batch = client.batch();
  const inviteCode = docs.inviteCode ?? NEW_INVITE_CODE;
  batch.set(client.doc(`households/${householdId}`), docs.household ?? newHousehold(uid));
  if (docs.invite !== null) {
    batch.set(client.doc(`invites/${inviteCode}`), docs.invite ?? newInvite(uid, householdId));
  }
  if (docs.profile !== null) {
    batch.set(client.doc(`users/${uid}`), docs.profile ?? newProfile(uid, householdId));
  }
  return batch.commit();
}

/**
 * Документи batch приєднання (ADR-029). `household` — поля оновлення домогосподарства;
 * `inviteCode` — код, на запрошення якого ставиться штамп (`null` — без штампа); `invite` —
 * поля цього оновлення; `profile` замінює профіль, `null` — пропускає його.
 */
interface JoinBatch {
  household?: object;
  inviteCode?: string | null;
  invite?: object;
  profile?: object | null;
}

/**
 * Batch приєднання від імені `uid` (без `uid` — неавтентифікований) до `householdId`:
 * додає себе в memberIds, ставить штамп на `invites/{inviteCode}` і створює профіль.
 */
export function joinHousehold(
  uid: string | undefined,
  householdId: string,
  docs: JoinBatch = {},
): Promise<void> {
  const author = uid ?? "anonymous";
  const client = db(uid);
  const batch = client.batch();
  const inviteCode = docs.inviteCode === undefined ? "ABCD2345" : docs.inviteCode;
  batch.update(
    client.doc(`households/${householdId}`),
    docs.household ?? { memberIds: arrayUnion(author), ...stamp(author) },
  );
  if (inviteCode !== null) {
    batch.update(client.doc(`invites/${inviteCode}`), docs.invite ?? stamp(author));
  }
  if (docs.profile !== null) {
    batch.set(client.doc(`users/${author}`), docs.profile ?? newProfile(author, householdId));
  }
  return batch.commit();
}
