import { deleteApp, initializeApp } from "firebase/app";
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth } from "firebase/auth";
import {
  connectFirestoreEmulator,
  doc,
  getDocsFromServer,
  collection,
  getFirestore,
  serverTimestamp,
  setDoc,
  Timestamp,
  writeBatch,
} from "firebase/firestore";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { RawDocuments } from "../../../../shared/types/rawDocuments.ts";
import { TripApi } from "../TripApi.ts";

declare const process: { env: Record<string, string | undefined> };

const projectId = process.env.GCLOUD_PROJECT ?? "";
const firestoreHost = process.env.FIRESTORE_EMULATOR_HOST ?? "";
const app = initializeApp({ apiKey: "demo-api-key", projectId }, "trip-api");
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

/** Сирі документи колекції домогосподарства з сервера за id. */
async function read(name: string): Promise<Record<string, Record<string, unknown>>> {
  const snapshot = await getDocsFromServer(collection(db, "households", householdId, name));
  return Object.fromEntries(
    snapshot.docs.map((item): [string, Record<string, unknown>] => [item.id, item.data()]),
  );
}

/** Позиція в `items`, на яку можуть посилатися записи списків. */
async function addItem(id: string): Promise<void> {
  await setDoc(doc(db, "households", householdId, "items", id), {
    name: "Кросівки",
    module: "clothes",
    category: "shoes",
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  });
}

/** Останній знімок підписки від сервера: документи за id. */
function watch(
  subscribe: (
    onChange: (snapshot: RawDocuments) => void,
    onError: (error: unknown) => void,
  ) => () => void,
): { latest: () => Record<string, unknown>; unsubscribe: () => void } {
  const snapshots: RawDocuments[] = [];
  const unsubscribe = subscribe(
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

describe("TripApi на емуляторах", (): void => {
  it("створює, перейменовує, архівує й розархівовує список", async (): Promise<void> => {
    const api = new TripApi(db);
    const listId = api.newListId(householdId);
    await api.createList(householdId, listId, { name: "Море", archivedAt: null, updatedBy: uid });
    expect((await read("tripLists"))[listId]).toEqual({
      name: "Море",
      archivedAt: null,
      updatedAt: expect.any(Timestamp),
      updatedBy: uid,
    });

    await api.renameList(householdId, listId, "Гори", uid);
    await api.archiveList(householdId, listId, uid, null);
    expect((await read("tripLists"))[listId]).toMatchObject({
      name: "Гори",
      archivedAt: expect.any(Timestamp),
    });

    await api.unarchiveList(householdId, listId, uid);
    expect((await read("tripLists"))[listId]).toMatchObject({ archivedAt: null });
  });

  it("копіює список разом із записами одним batch", async (): Promise<void> => {
    const api = new TripApi(db);
    await addItem("i1");
    const copyId = api.newListId(householdId);
    await api.copyList(
      householdId,
      copyId,
      { name: "Море (копія)", archivedAt: null, updatedBy: uid },
      [{ listId: copyId, itemId: "i1", status: "toTake", quantity: 3, updatedBy: uid }],
    );

    expect((await read("tripLists"))[copyId]).toMatchObject({
      name: "Море (копія)",
      archivedAt: null,
      updatedBy: uid,
    });
    expect((await read("tripEntries"))[`${copyId}_i1`]).toMatchObject({
      listId: copyId,
      itemId: "i1",
      status: "toTake",
      quantity: 3,
      updatedBy: uid,
    });
  });

  it("додає позицію в кілька списків, змінює статус, кількість, «очищає» й прибирає", async (): Promise<void> => {
    const api = new TripApi(db);
    await addItem("i1");
    await api.createList(householdId, "l1", { name: "Море", archivedAt: null, updatedBy: uid });
    await api.createList(householdId, "l2", { name: "Гори", archivedAt: null, updatedBy: uid });

    await api.setEntries(householdId, [
      { listId: "l1", itemId: "i1", status: "toTake", quantity: 1, updatedBy: uid },
      { listId: "l2", itemId: "i1", status: "toTake", quantity: 4, updatedBy: uid },
    ]);
    await api.updateEntry(householdId, "l1_i1", { status: "packed" }, uid);
    await api.updateEntry(householdId, "l2_i1", { quantity: 3 }, uid);
    let entries = await read("tripEntries");
    expect(entries["l1_i1"]).toEqual({
      listId: "l1",
      itemId: "i1",
      status: "packed",
      quantity: 1,
      updatedAt: expect.any(Timestamp),
      updatedBy: uid,
    });
    expect(entries["l2_i1"]).toMatchObject({ status: "toTake", quantity: 3 });

    await api.setEntriesStatus(householdId, ["l1_i1"], "toTake", uid);
    expect((await read("tripEntries"))["l1_i1"]).toMatchObject({ status: "toTake" });

    await api.deleteEntry(householdId, "l2_i1");
    entries = await read("tripEntries");
    expect(Object.keys(entries)).toEqual(["l1_i1"]);
  });

  it("видаляє список з його записами; архівування замінює найстаріший тим самим batch", async (): Promise<void> => {
    const api = new TripApi(db);
    await addItem("i1");
    await api.createList(householdId, "old", { name: "Старий", archivedAt: null, updatedBy: uid });
    await api.createList(householdId, "l1", { name: "Море", archivedAt: null, updatedBy: uid });
    await api.createList(householdId, "l2", { name: "Гори", archivedAt: null, updatedBy: uid });
    await api.setEntries(householdId, [
      { listId: "old", itemId: "i1", status: "packed", quantity: 1, updatedBy: uid },
      { listId: "l1", itemId: "i1", status: "packed", quantity: 1, updatedBy: uid },
      { listId: "l2", itemId: "i1", status: "packed", quantity: 1, updatedBy: uid },
    ]);
    await api.archiveList(householdId, "old", uid, null);

    await api.archiveList(householdId, "l1", uid, { listId: "old", entryIds: ["old_i1"] });
    expect(Object.keys(await read("tripLists")).toSorted()).toEqual(["l1", "l2"]);
    expect(Object.keys(await read("tripEntries")).toSorted()).toEqual(["l1_i1", "l2_i1"]);

    await api.deleteList(householdId, { listId: "l2", entryIds: ["l2_i1"] });
    expect(Object.keys(await read("tripLists"))).toEqual(["l1"]);
    expect(Object.keys(await read("tripEntries"))).toEqual(["l1_i1"]);
  });

  it("підписки віддають сирі списки, записи й усі позиції items", async (): Promise<void> => {
    const api = new TripApi(db);
    await addItem("b1");
    await setDoc(doc(db, "households", householdId, "items", "s1"), {
      name: "Пластир",
      module: "pharmacy",
      category: "dressings",
      status: "urgent",
      inCart: false,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
    await api.createList(householdId, "l1", { name: "Море", archivedAt: null, updatedBy: uid });
    await api.setEntries(householdId, [
      { listId: "l1", itemId: "b1", status: "toTake", quantity: 2, updatedBy: uid },
    ]);
    const items = watch((onChange, onError): (() => void) =>
      api.subscribeItems(householdId, onChange, onError),
    );
    const lists = watch((onChange, onError): (() => void) =>
      api.subscribeLists(householdId, onChange, onError),
    );
    const entries = watch((onChange, onError): (() => void) =>
      api.subscribeEntries(householdId, onChange, onError),
    );
    try {
      await vi.waitFor((): void => {
        expect(Object.keys(items.latest()).toSorted()).toEqual(["b1", "s1"]);
        expect(lists.latest()).toEqual({ l1: expect.objectContaining({ name: "Море" }) });
        expect(entries.latest()).toEqual({
          l1_b1: expect.objectContaining({ listId: "l1", itemId: "b1", quantity: 2 }),
        });
      });
    } finally {
      items.unsubscribe();
      lists.unsubscribe();
      entries.unsubscribe();
    }
  });

  it("підписку на чуже домогосподарство відхиляють правила", async (): Promise<void> => {
    const onError = vi.fn<(error: unknown) => void>();
    const unsubscribe = new TripApi(db).subscribeLists(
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
