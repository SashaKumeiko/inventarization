import { deleteApp, initializeApp } from "firebase/app";
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth } from "firebase/auth";
import {
  connectFirestoreEmulator,
  doc,
  getDocFromCache,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  Timestamp,
  writeBatch,
} from "firebase/firestore";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { RawDocuments } from "../../../../shared/types/rawDocuments.ts";
import { StocksApi } from "../StocksApi.ts";

declare const process: { env: Record<string, string | undefined> };

const projectId = process.env.GCLOUD_PROJECT ?? "";
const firestoreHost = process.env.FIRESTORE_EMULATOR_HOST ?? "";
const app = initializeApp({ apiKey: "demo-api-key", projectId }, "stocks-api");
const auth = getAuth(app);
connectAuthEmulator(auth, `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}`);
const db = getFirestore(app);
const [host, port] = firestoreHost.split(":");
connectFirestoreEmulator(db, host ?? "", Number(port));

const newItem = {
  name: "Мило",
  module: "chemicals",
  category: "bathroom",
  status: "ok",
  inCart: false,
} as const;
let uid = "";
let householdId = "";

/**
 * Новий користувач входить і створює домогосподарство тим самим batch, що й у застосунку
 * (ADR-029); `saved` — підтвердження сервера.
 */
async function createHousehold(
  inviteCode: string,
): Promise<{ uid: string; householdId: string; saved: Promise<void> }> {
  const id = crypto.randomUUID();
  const email = `${crypto.randomUUID()}@example.com`;
  const owner = (await createUserWithEmailAndPassword(auth, email, "secret123")).user.uid;
  const stamp = { updatedAt: serverTimestamp(), updatedBy: owner };
  const batch = writeBatch(db);
  batch.set(doc(db, "households", id), {
    name: "Наш дім",
    ownerId: owner,
    memberIds: [owner],
    inviteCode,
    createdAt: serverTimestamp(),
    ...stamp,
  });
  batch.set(doc(db, "invites", inviteCode), { householdId: id, ...stamp });
  batch.set(doc(db, "users", owner), { displayName: "Оля", householdId: id, ...stamp });
  return { uid: owner, householdId: id, saved: batch.commit() };
}

beforeAll(async (): Promise<void> => {
  const household = await createHousehold("CHEMAP22");
  await household.saved;
  ({ uid, householdId } = household);
});

afterAll(async (): Promise<void> => {
  await deleteApp(app);
});

describe("StocksApi на емуляторах", (): void => {
  it("підписка — на всі `items`: додану позицію видно одразу й після підтвердження, поруч із рештою документів", async (): Promise<void> => {
    // Сирий документ іншого розділу: api його не відкидає, це робить маппер.
    const other = await fetch(
      `http://${firestoreHost}/v1/projects/${projectId}/databases/(default)/documents/households/${householdId}/items`,
      {
        method: "POST",
        headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
        body: JSON.stringify({ fields: { module: { stringValue: "pharmacy" } } }),
      },
    );
    expect(other.ok).toBe(true);
    const otherDocument = { id: expect.any(String), raw: { module: "pharmacy" } };

    const api = new StocksApi(db);
    const snapshots: RawDocuments[] = [];
    const onError = vi.fn<(error: unknown) => void>();
    const unsubscribe = api.subscribe(
      householdId,
      (snapshot): void => void snapshots.push(snapshot),
      onError,
    );
    try {
      await vi.waitFor((): void =>
        expect(snapshots.at(-1)).toEqual({ documents: [otherDocument], fromCache: false }),
      );

      const saved = api.add(householdId, { ...newItem, updatedBy: uid });
      const added = {
        id: expect.any(String),
        raw: { ...newItem, updatedBy: uid, updatedAt: expect.any(Timestamp) },
      };
      const expectBoth = (): void => {
        const { documents = [], fromCache } = snapshots.at(-1) ?? {};
        expect(fromCache).toBe(false);
        expect(documents).toHaveLength(2);
        expect(documents).toEqual(expect.arrayContaining([otherDocument, added]));
      };
      await vi.waitFor(expectBoth);
      await saved;
      expectBoth();
      expect(onError).not.toHaveBeenCalled();
    } finally {
      unsubscribe();
    }
  });

  it("setStatus пише лише статус і службові поля; «є» знімає відмітку «у кошику»", async (): Promise<void> => {
    const api = new StocksApi(db);
    const item = doc(db, "households", householdId, "items", "toggled");
    const original = { ...newItem, status: "low", inCart: true };
    await setDoc(item, { ...original, updatedBy: uid, updatedAt: serverTimestamp() });

    // Не чекаючи підтвердження: записи застосовуються в порядку дотиків.
    const urgent = api.setStatus(householdId, "toggled", "urgent", uid);
    expect((await getDocFromCache(item)).data()).toMatchObject({ status: "urgent", inCart: true });
    const ok = api.setStatus(householdId, "toggled", "ok", uid);
    await Promise.all([urgent, ok]);

    expect((await getDocFromServer(item)).data()).toEqual({
      ...original,
      status: "ok",
      inCart: false,
      updatedBy: uid,
      updatedAt: expect.any(Timestamp),
    });
  });

  it("відмова правил відхиляє add, а підписку на чуже домогосподарство — onError", async (): Promise<void> => {
    const api = new StocksApi(db);
    await expect(
      api.add(householdId, { ...newItem, name: " ", updatedBy: uid }),
    ).rejects.toMatchObject({ code: "permission-denied" });

    const onError = vi.fn<(error: unknown) => void>();
    const unsubscribe = api.subscribe(crypto.randomUUID(), (): void => {}, onError);
    await vi.waitFor((): void =>
      expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: "permission-denied" })),
    );
    unsubscribe();
  });

  it("підписка одразу після створення домогосподарства: після підтвердження записів повтор вдається", async (): Promise<void> => {
    // Останній тест: він входить іншим користувачем.
    const household = await createHousehold("CHEMAP23");
    const api = new StocksApi(db);
    const snapshots: RawDocuments[] = [];
    const retryFailed = vi.fn<(error: unknown) => void>();
    const subscribe = (onError: (error: unknown) => void): (() => void) =>
      api.subscribe(
        household.householdId,
        (snapshot): void => void snapshots.push(snapshot),
        onError,
      );
    let unsubscribe = subscribe((): void => {
      void api.waitForPendingWrites().then((): void => {
        unsubscribe = subscribe(retryFailed);
      });
    });
    try {
      await vi.waitFor((): void =>
        expect(snapshots.at(-1)).toEqual({ documents: [], fromCache: false }),
      );
      await household.saved;
      expect(retryFailed).not.toHaveBeenCalled();
    } finally {
      unsubscribe();
    }
  });
});
