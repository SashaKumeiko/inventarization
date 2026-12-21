import { deleteApp, initializeApp } from "firebase/app";
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  signInWithEmailAndPassword,
} from "firebase/auth";
import {
  connectFirestoreEmulator,
  doc,
  getFirestore,
  serverTimestamp,
  setDoc,
  writeBatch,
} from "firebase/firestore";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { RawDocuments } from "../../../../shared/types/rawDocuments.ts";
import { ShoppingApi } from "../ShoppingApi.ts";

declare const process: { env: Record<string, string | undefined> };

const projectId = process.env.GCLOUD_PROJECT ?? "";
const firestoreHost = process.env.FIRESTORE_EMULATOR_HOST ?? "";
const app = initializeApp({ apiKey: "demo-api-key", projectId }, "shopping-api");
const auth = getAuth(app);
connectAuthEmulator(auth, `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}`);
const db = getFirestore(app);
const [host, port] = firestoreHost.split(":");
connectFirestoreEmulator(db, host ?? "", Number(port));

let uid = "";
let householdId = "";
let email = "";

beforeEach(async (): Promise<void> => {
  email = `${crypto.randomUUID()}@example.com`;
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

/** Позиція хімії з потрібним статусом; пишеться через правила, як у застосунку. */
async function writeChemical(id: string, status: string): Promise<void> {
  await setDoc(doc(db, "households", householdId, "items", id), {
    name: id,
    module: "chemicals",
    category: "kitchen",
    status,
    inCart: false,
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  });
}

describe("ShoppingApi на емуляторах", (): void => {
  it("shopping-reload — після нового входу список містить усі чотири позиції", async (): Promise<void> => {
    await writeChemical("reload-low-a", "low");
    await writeChemical("reload-low-b", "low");
    await writeChemical("reload-urgent-a", "urgent");
    await writeChemical("reload-urgent-b", "urgent");
    const freshApp = initializeApp({ apiKey: "demo-api-key", projectId }, "shopping-reload");
    const freshAuth = getAuth(freshApp);
    connectAuthEmulator(freshAuth, `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}`);
    const freshDb = getFirestore(freshApp);
    connectFirestoreEmulator(freshDb, host ?? "", Number(port));
    let unsubscribe: (() => void) | undefined;
    try {
      await signInWithEmailAndPassword(freshAuth, email, "secret123");
      const snapshots: RawDocuments[] = [];
      unsubscribe = new ShoppingApi(freshDb).subscribe(
        householdId,
        (snapshot): void => void snapshots.push(snapshot),
        (error): void => {
          throw error;
        },
      );
      await vi.waitFor((): void => {
        const snapshot = snapshots.at(-1);
        expect(snapshot?.fromCache).toBe(false);
        const ids = snapshot?.documents.map(({ id }): string => id) ?? [];
        expect(ids).toEqual(
          expect.arrayContaining([
            "reload-low-a",
            "reload-low-b",
            "reload-urgent-a",
            "reload-urgent-b",
          ]),
        );
      });
    } finally {
      unsubscribe?.();
      await deleteApp(freshApp);
    }
  });

  it("chemical-status-sync — зміна статусу додає позицію до покупок", async (): Promise<void> => {
    await writeChemical("sync-chemical", "ok");
    const shopping = new ShoppingApi(db);
    const snapshots: RawDocuments[] = [];
    const unsubscribe = shopping.subscribe(
      householdId,
      (snapshot): void => void snapshots.push(snapshot),
      (error): void => {
        throw error;
      },
    );
    try {
      await vi.waitFor((): void => expect(snapshots.length).toBeGreaterThan(0));
      await shopping.setStatus(householdId, "sync-chemical", "low", uid);
      await vi.waitFor((): void => {
        const document = snapshots
          .at(-1)
          ?.documents.find(({ id }): boolean => id === "sync-chemical");
        expect(document?.raw).toMatchObject({ status: "low" });
      });
    } finally {
      unsubscribe();
    }
  });

  it("позначає позиції та завершує покупки одним пакетом", async (): Promise<void> => {
    await writeChemical("cart-a", "low");
    await writeChemical("cart-b", "urgent");
    await writeChemical("cart-c", "low");
    await writeChemical("cart-empty", "low");
    const api = new ShoppingApi(db);
    await api.setInCart(householdId, "cart-a", true, uid);
    await api.setInCart(householdId, "cart-b", true, uid, 1);
    await api.setInCart(householdId, "cart-empty", true, uid);
    await api.updateItem(householdId, "cart-a", { quantity: 4, shoppingQuantity: 2 }, uid);
    await api.updateItem(householdId, "cart-empty", { quantity: null }, uid);
    await api.finishShopping(
      householdId,
      [
        { id: "cart-a", quantity: 2 },
        { id: "cart-b", quantity: 1.5 },
        { id: "cart-empty", quantity: 0 },
      ],
      uid,
    );
    const snapshots: RawDocuments[] = [];
    const unsubscribe = api.subscribe(
      householdId,
      (snapshot): void => void snapshots.push(snapshot),
      (error): void => {
        throw error;
      },
    );
    try {
      await vi.waitFor((): void => {
        const docs = snapshots.at(-1)?.documents ?? [];
        const ids = docs.map(({ id }): string => id);
        expect(ids).toContain("cart-c");
        for (const id of ["cart-a", "cart-b"]) {
          expect(docs.find((document): boolean => document.id === id)?.raw).toMatchObject({
            status: "ok",
            inCart: false,
            shoppingQuantity: 0,
            quantity: id === "cart-a" ? 6 : 1.5,
          });
        }
        expect(docs.find((document): boolean => document.id === "cart-empty")?.raw).toMatchObject({
          status: "ok",
          inCart: false,
          shoppingQuantity: 0,
          quantity: null,
        });
      });
    } finally {
      unsubscribe();
    }
  });

  it("підписка бачить позиції всіх модулів і стежить за зміною статусу", async (): Promise<void> => {
    await writeChemical("ok", "ok");
    await writeChemical("low", "low");
    await writeChemical("urgent", "urgent");
    // Правила інших модулів ще не дозволяють, тож документ пишемо в обхід них.
    const foreign = await fetch(
      `http://${firestoreHost}/v1/projects/${projectId}/databases/(default)/documents/households/${householdId}/items?documentId=pharmacy`,
      {
        method: "POST",
        headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
        body: JSON.stringify({
          fields: { module: { stringValue: "pharmacy" }, status: { stringValue: "low" } },
        }),
      },
    );
    expect(foreign.ok).toBe(true);

    const api = new ShoppingApi(db);
    const snapshots: RawDocuments[] = [];
    const onError = vi.fn<(error: unknown) => void>();
    const unsubscribe = api.subscribe(
      householdId,
      (snapshot): void => void snapshots.push(snapshot),
      onError,
    );
    const ids = (): string[] =>
      (snapshots.at(-1)?.documents ?? []).map(({ id }): string => id).toSorted();
    try {
      await vi.waitFor((): void => expect(ids()).toEqual(["low", "ok", "pharmacy", "urgent"]));

      await api.setStatus(householdId, "low", "ok", uid);
      await vi.waitFor((): void =>
        expect(
          snapshots.at(-1)?.documents.find(({ id }): boolean => id === "low")?.raw,
        ).toMatchObject({ status: "ok" }),
      );

      await api.setStatus(householdId, "ok", "urgent", uid);
      await vi.waitFor((): void =>
        expect(
          snapshots.at(-1)?.documents.find(({ id }): boolean => id === "ok")?.raw,
        ).toMatchObject({ status: "urgent" }),
      );
      expect(onError).not.toHaveBeenCalled();
    } finally {
      unsubscribe();
    }
  });

  it("підписку на чуже домогосподарство відхиляють правила", async (): Promise<void> => {
    const onError = vi.fn<(error: unknown) => void>();
    const unsubscribe = new ShoppingApi(db).subscribe(crypto.randomUUID(), (): void => {}, onError);
    await vi.waitFor((): void =>
      expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: "permission-denied" })),
    );
    unsubscribe();
  });
});
