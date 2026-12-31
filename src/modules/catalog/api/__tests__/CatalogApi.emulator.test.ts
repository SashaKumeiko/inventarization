import { deleteApp, initializeApp } from "firebase/app";
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth } from "firebase/auth";
import {
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  serverTimestamp,
  setDoc,
  Timestamp,
  writeBatch,
} from "firebase/firestore";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { RawDocuments } from "../../../../shared/types/rawDocuments.ts";
import { CatalogApi } from "../CatalogApi.ts";

declare const process: { env: Record<string, string | undefined> };

const projectId = process.env.GCLOUD_PROJECT ?? "";
const firestoreHost = process.env.FIRESTORE_EMULATOR_HOST ?? "";
const app = initializeApp({ apiKey: "demo-api-key", projectId }, "catalog-api");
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

describe("CatalogApi на емуляторах", (): void => {
  it("підписки віддають сирі документи своїх колекцій", async (): Promise<void> => {
    const stamp = { updatedAt: serverTimestamp(), updatedBy: uid };
    await setDoc(doc(db, "households", householdId, "sections", "chemicals"), {
      name: "Побут",
      ...stamp,
    });
    await setDoc(doc(db, "households", householdId, "categories", "chemicals_laundry"), {
      sectionId: "chemicals",
      hidden: true,
      ...stamp,
    });
    const api = new CatalogApi(db);
    const onSections = vi.fn<(snapshot: RawDocuments) => void>();
    const onCategories = vi.fn<(snapshot: RawDocuments) => void>();
    const onError = vi.fn<(error: unknown) => void>();
    const unsubscribeSections = api.subscribeSections(householdId, onSections, onError);
    const unsubscribeCategories = api.subscribeCategories(householdId, onCategories, onError);
    try {
      await vi.waitFor((): void => {
        expect(onSections).toHaveBeenLastCalledWith({
          documents: [
            {
              id: "chemicals",
              raw: { name: "Побут", updatedAt: expect.any(Timestamp), updatedBy: uid },
            },
          ],
          fromCache: false,
        });
        expect(onCategories).toHaveBeenLastCalledWith({
          documents: [
            {
              id: "chemicals_laundry",
              raw: {
                sectionId: "chemicals",
                hidden: true,
                updatedAt: expect.any(Timestamp),
                updatedBy: uid,
              },
            },
          ],
          fromCache: false,
        });
      });
      expect(onError).not.toHaveBeenCalled();
    } finally {
      unsubscribeSections();
      unsubscribeCategories();
    }
  });

  it("новий розділ: автоматичний id і штамп; позиція в ньому видна в підписці", async (): Promise<void> => {
    const api = new CatalogApi(db);
    await api.createSection(householdId, {
      page: "belongings",
      name: "Дача",
      icon: "sprout",
      order: 6,
      updatedBy: uid,
    });
    const [section] = (await getDocs(collection(db, "households", householdId, "sections"))).docs;

    expect(section?.id).toMatch(/^[A-Za-z0-9]{20}$/);
    expect(section?.data()).toEqual({
      page: "belongings",
      name: "Дача",
      icon: "sprout",
      order: 6,
      updatedAt: expect.any(Timestamp),
      updatedBy: uid,
    });

    const item = { name: "Лопата", module: section?.id, category: "other", updatedBy: uid };
    await setDoc(doc(db, "households", householdId, "items", "i1"), {
      ...item,
      updatedAt: serverTimestamp(),
    });
    const onItems = vi.fn<(snapshot: RawDocuments) => void>();
    const unsubscribe = api.subscribeItems(householdId, onItems, (): void => {});
    await vi.waitFor((): void => {
      expect(onItems).toHaveBeenLastCalledWith({
        documents: [{ id: "i1", raw: { ...item, updatedAt: expect.any(Timestamp) } }],
        fromCache: false,
      });
    });
    unsubscribe();
  });

  it("зміни вбудованого накладаються на документ, якого могло не бути", async (): Promise<void> => {
    const api = new CatalogApi(db);
    await api.mergeSection(householdId, "pharmacy", { name: "Ліки" }, uid);
    await api.mergeSection(householdId, "pharmacy", { icon: "pill" }, uid);

    const document = await getDoc(doc(db, "households", householdId, "sections", "pharmacy"));
    expect(document.data()).toEqual({
      name: "Ліки",
      icon: "pill",
      updatedAt: expect.any(Timestamp),
      updatedBy: uid,
    });
  });

  it("зміни власного не воскрешають видаленого розділу", async (): Promise<void> => {
    const api = new CatalogApi(db);
    const section = doc(collection(db, "households", householdId, "sections"));
    await setDoc(section, {
      page: "stocks",
      name: "Дача",
      icon: "sprout",
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
    await api.updateSection(householdId, section.id, { name: "Город" }, uid);
    expect((await getDoc(section)).data()).toMatchObject({ name: "Город", icon: "sprout" });

    await deleteDoc(section);
    await expect(
      api.updateSection(householdId, section.id, { name: "Сад" }, uid),
    ).rejects.toMatchObject({ code: expect.stringMatching(/not-found|permission-denied/) });
    expect((await getDoc(section)).exists()).toBe(false);
  });

  it("підписки на чуже домогосподарство відхиляють правила", async (): Promise<void> => {
    const api = new CatalogApi(db);
    const onSectionsError = vi.fn<(error: unknown) => void>();
    const onCategoriesError = vi.fn<(error: unknown) => void>();
    const foreignId = crypto.randomUUID();
    const unsubscribes = [
      api.subscribeSections(foreignId, (): void => {}, onSectionsError),
      api.subscribeCategories(foreignId, (): void => {}, onCategoriesError),
    ];
    const denied = expect.objectContaining({ code: "permission-denied" });
    await vi.waitFor((): void => {
      expect(onSectionsError).toHaveBeenCalledWith(denied);
      expect(onCategoriesError).toHaveBeenCalledWith(denied);
    });
    for (const unsubscribe of unsubscribes) {
      unsubscribe();
    }
  });
});
