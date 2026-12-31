import { deleteApp, initializeApp } from "firebase/app";
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth } from "firebase/auth";
import {
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  disableNetwork,
  doc,
  enableNetwork,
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

/** Позиції розділу «Хімія» в категорії `category`. */
const seedItems = async (ids: readonly string[], category: string): Promise<void> => {
  const batch = writeBatch(db);
  for (const id of ids) {
    batch.set(doc(db, "households", householdId, "items", id), {
      name: "Губки",
      module: "chemicals",
      category,
      status: "ok",
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  }
  await batch.commit();
};
const itemCategories = async (): Promise<unknown[]> =>
  (await getDocs(collection(db, "households", householdId, "items"))).docs.map(
    (item): unknown => item.data().category,
  );
const category = (id: string): ReturnType<typeof doc> =>
  doc(db, "households", householdId, "categories", id);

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

  it("категорія: створення з автоматичним id, перейменування власної й вбудованої", async (): Promise<void> => {
    const api = new CatalogApi(db);
    const created = { sectionId: "chemicals", name: "Басейн", tone: "brown", order: 5.5 };
    await api.createCategory(householdId, { ...created, updatedBy: uid });
    const [custom] = (await getDocs(collection(db, "households", householdId, "categories"))).docs;
    const id = /^chemicals_([A-Za-z0-9]{20})$/.exec(custom?.id ?? "")?.[1] ?? "";
    const stamp = { updatedAt: expect.any(Timestamp), updatedBy: uid };
    expect(custom?.data()).toEqual({ ...created, ...stamp });

    await api.updateCategory(householdId, "chemicals", id, { name: "Сад" }, uid);
    await api.mergeCategory(householdId, "chemicals", "other", { name: "Решта" }, uid);

    expect((await getDoc(category(`chemicals_${id}`))).data()).toEqual({
      ...created,
      name: "Сад",
      ...stamp,
    });
    expect((await getDoc(category("chemicals_other"))).data()).toEqual({
      sectionId: "chemicals",
      name: "Решта",
      ...stamp,
    });
  });

  it("видалення категорії з найбільшою кількістю позицій: усі в «Інше», вбудована прихована", async (): Promise<void> => {
    const api = new CatalogApi(db);
    const itemIds = Array.from({ length: 499 }, (_, index): string => `i${index}`);
    await seedItems(itemIds, "kitchen");
    await api.removeCategory(
      householdId,
      { sectionId: "chemicals", categoryId: "kitchen", builtIn: true, itemIds },
      uid,
    );

    const moved = await itemCategories();
    expect(moved).toHaveLength(499);
    expect(new Set(moved)).toEqual(new Set(["other"]));
    expect((await getDoc(category("chemicals_kitchen"))).data()).toMatchObject({ hidden: true });
  });

  it("сервер відхилив видалення — лишаються і власна категорія, і категорії позицій", async (): Promise<void> => {
    const api = new CatalogApi(db);
    await api.createCategory(householdId, {
      sectionId: "chemicals",
      name: "Басейн",
      tone: "brown",
      order: 5.5,
      updatedBy: uid,
    });
    const [custom] = (await getDocs(collection(db, "households", householdId, "categories"))).docs;
    const categoryId = custom?.id.split("_")[1] ?? "";
    await seedItems(["i1", "i2"], categoryId);
    const removal = { sectionId: "chemicals", categoryId, builtIn: false };

    // Позиції «missing» немає: її зміна неможлива, тож не виконується весь batch.
    await expect(
      api.removeCategory(householdId, { ...removal, itemIds: ["i1", "i2", "missing"] }, uid),
    ).rejects.toMatchObject({ code: expect.stringMatching(/not-found|permission-denied/) });
    expect(await itemCategories()).toEqual([categoryId, categoryId]);
    expect((await getDoc(category(`chemicals_${categoryId}`))).exists()).toBe(true);

    await api.removeCategory(householdId, { ...removal, itemIds: ["i1", "i2"] }, uid);
    expect(await itemCategories()).toEqual(["other", "other"]);
    expect((await getDoc(category(`chemicals_${categoryId}`))).exists()).toBe(false);
  });

  it("порядок: merge для вбудованих, наявні документи власних; «Інше» власного розділу теж", async (): Promise<void> => {
    const api = new CatalogApi(db);
    const input = {
      page: "stocks",
      name: "Дача",
      icon: "sprout",
      order: 3,
      updatedBy: uid,
    } as const;
    await api.createSection(householdId, input);
    const [custom] = (await getDocs(collection(db, "households", householdId, "sections"))).docs;
    const id = custom?.id ?? "";
    await api.setSectionOrders(
      householdId,
      [
        { id: "pharmacy", order: 0, builtIn: true },
        { id, order: 1, builtIn: false },
      ],
      uid,
    );
    await api.setCategoryOrders(householdId, id, [{ id: "other", order: 1, builtIn: true }], uid);

    const section = (sectionId: string): ReturnType<typeof doc> =>
      doc(db, "households", householdId, "sections", sectionId);
    const stamp = { updatedAt: expect.any(Timestamp), updatedBy: uid };
    expect((await getDoc(section("pharmacy"))).data()).toEqual({ order: 0, ...stamp });
    expect((await getDoc(section(id))).data()).toEqual({ ...input, order: 1, ...stamp });
    expect((await getDoc(category(`${id}_other`))).data()).toEqual({
      sectionId: id,
      order: 1,
      ...stamp,
    });

    // Власного розділу вже немає: не змінюється порядок жодного.
    await api.deleteSection(householdId, id, [`${id}_other`]);
    expect((await getDoc(section(id))).exists()).toBe(false);
    expect((await getDoc(category(`${id}_other`))).exists()).toBe(false);
    await expect(
      api.setSectionOrders(
        householdId,
        [
          { id: "pharmacy", order: 7, builtIn: true },
          { id, order: 8, builtIn: false },
        ],
        uid,
      ),
    ).rejects.toMatchObject({ code: expect.stringMatching(/not-found|permission-denied/) });
    expect((await getDoc(section("pharmacy"))).data()).toMatchObject({ order: 0 });
  });

  it("fromCache позицій: власні записи онлайн його не вмикають, а втрата й повернення мережі — видно", async (): Promise<void> => {
    const api = new CatalogApi(db);
    await seedItems(["i1", "i2"], "kitchen");
    const snapshots: RawDocuments[] = [];
    const unsubscribe = api.subscribeItems(
      householdId,
      (snapshot): void => void snapshots.push(snapshot),
      (): void => {},
    );
    const last = (): RawDocuments | undefined => snapshots.at(-1);
    try {
      await vi.waitFor((): void => expect(last()?.fromCache).toBe(false));

      snapshots.length = 0;
      await seedItems(["i3"], "kitchen");
      await api.removeCategory(
        householdId,
        { sectionId: "chemicals", categoryId: "kitchen", builtIn: true, itemIds: ["i1", "i3"] },
        uid,
      );
      await api.deleteItem(householdId, "i2");
      await api.waitForPendingWrites();
      await vi.waitFor((): void => {
        expect(last()?.documents.map(({ id }): string => id)).toEqual(["i1", "i3"]);
      });
      expect(snapshots.filter(({ fromCache }): boolean => fromCache)).toEqual([]);

      // Документи не змінюються: приходить лише зміна метаданих.
      await disableNetwork(db);
      await vi.waitFor((): void => expect(last()?.fromCache).toBe(true));
      await enableNetwork(db);
      await vi.waitFor((): void => expect(last()?.fromCache).toBe(false));
      expect(last()?.documents).toHaveLength(2);
    } finally {
      await enableNetwork(db);
      unsubscribe();
    }
  });

  it("позиція видаляється", async (): Promise<void> => {
    await seedItems(["i1", "i2"], "kitchen");
    await new CatalogApi(db).deleteItem(householdId, "i1");

    expect(await itemCategories()).toEqual(["kitchen"]);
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
