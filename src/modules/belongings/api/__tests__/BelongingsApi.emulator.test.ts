import { deleteApp, initializeApp } from "firebase/app";
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth } from "firebase/auth";
import {
  connectFirestoreEmulator,
  doc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  Timestamp,
  writeBatch,
} from "firebase/firestore";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { RawDocuments } from "../../../../shared/types/rawDocuments.ts";
import { BelongingsApi } from "../BelongingsApi.ts";

declare const process: { env: Record<string, string | undefined> };

const projectId = process.env.GCLOUD_PROJECT ?? "";
const firestoreHost = process.env.FIRESTORE_EMULATOR_HOST ?? "";
const app = initializeApp({ apiKey: "demo-api-key", projectId }, "belongings-api");
const auth = getAuth(app);
connectAuthEmulator(auth, `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}`);
const db = getFirestore(app);
const [host, port] = firestoreHost.split(":");
connectFirestoreEmulator(db, host ?? "", Number(port));

let uid = "";
let householdId = "";

/** Новий користувач і його домогосподарство тим самим batch, що й у застосунку (ADR-029). */
beforeEach(async (): Promise<void> => {
  const email = `${crypto.randomUUID()}@example.com`;
  uid = (await createUserWithEmailAndPassword(auth, email, "secret123")).user.uid;
  householdId = crypto.randomUUID();
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const inviteCode = Array.from(
    { length: 8 },
    (): string => alphabet[Math.floor(Math.random() * alphabet.length)] ?? "A",
  ).join("");
  const stamp = { updatedAt: serverTimestamp(), updatedBy: uid };
  const batch = writeBatch(db);
  batch.set(doc(db, "households", householdId), {
    name: "Наш дім",
    ownerId: uid,
    memberIds: [uid],
    inviteCode,
    createdAt: serverTimestamp(),
    ...stamp,
  });
  batch.set(doc(db, "invites", inviteCode), { householdId, ...stamp });
  batch.set(doc(db, "users", uid), { displayName: "Оля", householdId, ...stamp });
  await batch.commit();
});

afterAll(async (): Promise<void> => {
  await deleteApp(app);
});

/** Знімки підписки речей; `latest` — документи останнього знімка від сервера за id. */
function watch(api: BelongingsApi): {
  latest: () => Record<string, unknown>;
  unsubscribe: () => void;
} {
  const snapshots: RawDocuments[] = [];
  const unsubscribe = api.subscribe(
    householdId,
    (snapshot): void => void snapshots.push(snapshot),
    (error): void => {
      throw error;
    },
  );
  return {
    latest: (): Record<string, unknown> => {
      const snapshot = snapshots.findLast(({ fromCache }): boolean => !fromCache);
      return Object.fromEntries(
        snapshot?.documents.map(({ id, raw }): [string, unknown] => [id, raw]) ?? [],
      );
    },
    unsubscribe,
  };
}

describe("BelongingsApi на емуляторах", (): void => {
  it("додає річ лише з її полями й серверним часом, підписка віддає всі items: речі всіх розділів і запаси", async (): Promise<void> => {
    const api = new BelongingsApi(db);
    await api.add(householdId, {
      name: "Кросівки",
      module: "clothes",
      category: "shoes",
      updatedBy: uid,
    });
    await api.add(householdId, {
      name: "Зарядка",
      module: "electronics",
      category: "chargers",
      updatedBy: uid,
    });
    await setDoc(doc(db, "households", householdId, "items", "stock"), {
      name: "Мило",
      module: "chemicals",
      category: "bathroom",
      status: "low",
      inCart: false,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
    const watcher = watch(api);
    try {
      await vi.waitFor((): void => {
        const documents = Object.values(watcher.latest());
        expect(documents).toHaveLength(3);
        expect(documents).toEqual(
          expect.arrayContaining([
            {
              name: "Кросівки",
              module: "clothes",
              category: "shoes",
              updatedAt: expect.any(Timestamp),
              updatedBy: uid,
            },
            expect.objectContaining({ name: "Зарядка", module: "electronics" }),
            expect.objectContaining({ name: "Мило", module: "chemicals", status: "low" }),
          ]),
        );
      });
    } finally {
      watcher.unsubscribe();
    }
  });

  it("змінює лише передані поля й видаляє річ", async (): Promise<void> => {
    const api = new BelongingsApi(db);
    const ref = doc(db, "households", householdId, "items", "b1");
    await setDoc(ref, {
      name: "Паспорт",
      module: "documents",
      category: "other",
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });

    await api.updateItem(householdId, "b1", { category: "identity" }, uid);
    expect((await getDocFromServer(ref)).data()).toMatchObject({
      name: "Паспорт",
      module: "documents",
      category: "identity",
      updatedBy: uid,
    });

    await api.deleteItem(householdId, "b1");
    expect((await getDocFromServer(ref)).exists()).toBe(false);
  });

  it("підписку на чуже домогосподарство відхиляють правила", async (): Promise<void> => {
    const onError = vi.fn<(error: unknown) => void>();
    const unsubscribe = new BelongingsApi(db).subscribe(
      crypto.randomUUID(),
      (): void => {},
      onError,
    );
    await vi.waitFor((): void =>
      expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: "permission-denied" })),
    );
    unsubscribe();
  });
});
