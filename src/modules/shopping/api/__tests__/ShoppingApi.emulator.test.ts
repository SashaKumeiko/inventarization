import { deleteApp, initializeApp } from "firebase/app";
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth } from "firebase/auth";
import {
  connectFirestoreEmulator,
  doc,
  getFirestore,
  serverTimestamp,
  setDoc,
  writeBatch,
} from "firebase/firestore";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { RawItems } from "../../../../shared/types/rawItems.ts";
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

beforeAll(async (): Promise<void> => {
  const email = `${crypto.randomUUID()}@example.com`;
  uid = (await createUserWithEmailAndPassword(auth, email, "secret123")).user.uid;
  householdId = crypto.randomUUID();
  const inviteCode = "SHPAPX22";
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
  it("підписка бачить лише «мало» й «немає» з усіх модулів і стежить за зміною статусу", async (): Promise<void> => {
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
    const snapshots: RawItems[] = [];
    const onError = vi.fn<(error: unknown) => void>();
    const unsubscribe = api.subscribe(
      householdId,
      (snapshot): void => void snapshots.push(snapshot),
      onError,
    );
    const ids = (): string[] =>
      (snapshots.at(-1)?.documents ?? []).map(({ id }): string => id).toSorted();
    try {
      await vi.waitFor((): void => expect(ids()).toEqual(["low", "pharmacy", "urgent"]));

      await api.setStatus(householdId, "low", "ok", uid);
      await vi.waitFor((): void => expect(ids()).toEqual(["pharmacy", "urgent"]));

      await api.setStatus(householdId, "ok", "urgent", uid);
      await vi.waitFor((): void => expect(ids()).toEqual(["ok", "pharmacy", "urgent"]));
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
