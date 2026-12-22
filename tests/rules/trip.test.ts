import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { serverTimestamp, type FieldValue } from "firebase/firestore";
import { beforeEach, describe, it } from "vitest";
import { ITEM_QUANTITY_MAX } from "../../src/shared/consts/item.ts";
import { db, household, past, seed, setupTestEnv, stamp } from "./helpers.ts";

setupTestEnv();

const lists = "households/h1/tripLists";
const entries = "households/h1/tripEntries";

const newList = (
  uid: string,
): { name: string; archivedAt: null; updatedAt: FieldValue; updatedBy: string } => ({
  name: "Море",
  archivedAt: null,
  ...stamp(uid),
});

const newEntry = (
  uid: string,
  listId = "l1",
  itemId = "i1",
): {
  listId: string;
  itemId: string;
  status: string;
  quantity: number;
  updatedAt: FieldValue;
  updatedBy: string;
} => ({ listId, itemId, status: "toTake", quantity: 1, ...stamp(uid) });

const item = {
  name: "Кросівки",
  module: "clothes",
  category: "shoes",
  updatedAt: past,
  updatedBy: "alice",
};

const list = (uid = "alice", id = "l1"): ReturnType<ReturnType<typeof db>["doc"]> =>
  db(uid).doc(`${lists}/${id}`);
const entry = (uid = "alice", id = "l1_i1"): ReturnType<ReturnType<typeof db>["doc"]> =>
  db(uid).doc(`${entries}/${id}`);

// h1: учасниця alice, активний список l1, архівний a1, позиції i1 і i2, запис l1_i1 і a1_i1.
// bob — учасник іншого домогосподарства h2.
beforeEach((): Promise<void> =>
  seed({
    "households/h1": household("alice"),
    "households/h2": household("bob"),
    "households/h1/items/i1": item,
    "households/h1/items/i2": { ...item, name: "Шапка" },
    [`${lists}/l1`]: { ...newList("alice"), updatedAt: past },
    [`${lists}/a1`]: { ...newList("alice"), name: "Гори", archivedAt: past, updatedAt: past },
    [`${entries}/l1_i1`]: { ...newEntry("alice"), updatedAt: past },
    [`${entries}/a1_i1`]: { ...newEntry("alice", "a1"), status: "packed", updatedAt: past },
  }),
);

describe("списки валізи", (): void => {
  it("учасник читає списки; чужий і неавтентифікований — ні", async (): Promise<void> => {
    await assertSucceeds(db("alice").collection(lists).get());
    await assertSucceeds(list().get());
    await assertFails(db("bob").collection(lists).get());
    await assertFails(list("bob").get());
    await assertFails(db().collection(lists).get());
  });

  it("учасник створює активний список; чужий — ні", async (): Promise<void> => {
    await assertSucceeds(list("alice", "l2").set(newList("alice")));
    await assertFails(list("bob", "l2").set(newList("bob")));
    await assertFails(db().doc(`${lists}/l2`).set(newList("alice")));
  });

  it("новий список не може бути архівним", async (): Promise<void> => {
    await assertFails(
      list("alice", "l2").set({ ...newList("alice"), archivedAt: serverTimestamp() }),
    );
    await assertFails(list("alice", "l2").set({ ...newList("alice"), archivedAt: past }));
  });

  it("назва — непорожній рядок до 40 символів", async (): Promise<void> => {
    await assertSucceeds(list("alice", "l2").set({ ...newList("alice"), name: "м".repeat(40) }));
    await assertFails(list("alice", "l3").set({ ...newList("alice"), name: "м".repeat(41) }));
    await assertFails(list("alice", "l3").set({ ...newList("alice"), name: "  " }));
    await assertFails(list("alice", "l3").set({ ...newList("alice"), name: 1 }));
  });

  it("рівно чотири поля і штамп автора з серверним часом", async (): Promise<void> => {
    await assertFails(list("alice", "l2").set({ ...newList("alice"), color: "blue" }));
    const { archivedAt: _, ...withoutArchivedAt } = newList("alice");
    await assertFails(list("alice", "l2").set(withoutArchivedAt));
    await assertFails(list("alice", "l2").set({ ...newList("alice"), updatedBy: "bob" }));
    await assertFails(list("alice", "l2").set({ ...newList("alice"), updatedAt: past }));
  });

  it("учасник перейменовує, архівує й розархівовує список; чужий — ні", async (): Promise<void> => {
    await assertSucceeds(list().update({ name: "Ліс", ...stamp("alice") }));
    await assertSucceeds(list().update({ archivedAt: serverTimestamp(), ...stamp("alice") }));
    await assertSucceeds(list().update({ archivedAt: null, ...stamp("alice") }));
    await assertFails(list("bob").update({ name: "Ліс", ...stamp("bob") }));
  });

  it("archivedAt — лише null або момент цього запису", async (): Promise<void> => {
    await assertFails(list().update({ archivedAt: past, ...stamp("alice") }));
    await assertFails(list().update({ archivedAt: "вчора", ...stamp("alice") }));
  });

  it("архівний список не перейменовується, лише розархівовується", async (): Promise<void> => {
    await assertFails(list("alice", "a1").update({ name: "Ліс", ...stamp("alice") }));
    await assertFails(
      list("alice", "a1").update({
        name: "Ліс",
        archivedAt: serverTimestamp(),
        ...stamp("alice"),
      }),
    );
    await assertFails(
      list("alice", "a1").update({ archivedAt: serverTimestamp(), ...stamp("alice") }),
    );
    await assertFails(
      list("alice", "a1").update({ name: "Ліс", archivedAt: null, ...stamp("alice") }),
    );
    await assertSucceeds(list("alice", "a1").update({ archivedAt: null, ...stamp("alice") }));
  });

  it("id нового списку — до 128 символів і без `_`: записи списку шукаються за префіксом", async (): Promise<void> => {
    await assertSucceeds(list("alice", "l".repeat(128)).set(newList("alice")));
    await assertFails(list("alice", "l".repeat(129)).set(newList("alice")));
    await assertFails(list("alice", "l_2").set(newList("alice")));
  });

  it("учасник видаляє список разом із записами одним batch; чужий — ні", async (): Promise<void> => {
    await assertFails(list("bob", "a1").delete());
    const client = db("alice");
    const batch = client.batch();
    batch.delete(client.doc(`${lists}/a1`));
    batch.delete(client.doc(`${entries}/a1_i1`));
    await assertSucceeds(batch.commit());
  });
});

describe("позиції списків валізи", (): void => {
  it("учасник читає записи; чужий і неавтентифікований — ні", async (): Promise<void> => {
    await assertSucceeds(db("alice").collection(entries).get());
    await assertFails(db("bob").collection(entries).get());
    await assertFails(entry("bob").get());
    await assertFails(db().doc(`${entries}/l1_i1`).get());
  });

  it("учасник додає позицію в активний список; чужий — ні", async (): Promise<void> => {
    await assertSucceeds(entry("alice", "l1_i2").set(newEntry("alice", "l1", "i2")));
    await assertFails(entry("bob", "l1_i2").set(newEntry("bob", "l1", "i2")));
  });

  it("одна позиція в кількох списках одним batch", async (): Promise<void> => {
    await assertSucceeds(list("alice", "l2").set(newList("alice")));
    const client = db("alice");
    const batch = client.batch();
    batch.set(client.doc(`${entries}/l1_i2`), newEntry("alice", "l1", "i2"));
    batch.set(client.doc(`${entries}/l2_i2`), { ...newEntry("alice", "l2", "i2"), quantity: 4 });
    await assertSucceeds(batch.commit());
  });

  it("копіювання списку з його записами одним batch (existsAfter/getAfter)", async (): Promise<void> => {
    const client = db("alice");
    const batch = client.batch();
    batch.set(client.doc(`${lists}/copy1`), { ...newList("alice"), name: "Море (копія)" });
    batch.set(client.doc(`${entries}/copy1_i1`), {
      ...newEntry("alice", "copy1", "i1"),
      quantity: 3,
    });
    await assertSucceeds(batch.commit());
  });

  it("не можна створити запис у списку, який у тому ж batch архівується", async (): Promise<void> => {
    const client = db("alice");
    const batch = client.batch();
    batch.update(client.doc(`${lists}/l1`), { archivedAt: serverTimestamp(), ...stamp("alice") });
    batch.set(client.doc(`${entries}/l1_i2`), newEntry("alice", "l1", "i2"));
    await assertFails(batch.commit());
  });

  it("id документа — `${listId}_${itemId}`", async (): Promise<void> => {
    await assertFails(entry("alice", "l1_x").set(newEntry("alice", "l1", "i2")));
    await assertFails(entry("alice", "i2").set(newEntry("alice", "l1", "i2")));
  });

  it("лише в наявний активний список і лише наявну позицію", async (): Promise<void> => {
    await assertFails(entry("alice", "a1_i2").set(newEntry("alice", "a1", "i2")));
    await assertFails(entry("alice", "none_i2").set(newEntry("alice", "none", "i2")));
    await assertFails(entry("alice", "l1_gone").set(newEntry("alice", "l1", "gone")));
  });

  it("статус — toTake або packed, кількість — ціле від 1", async (): Promise<void> => {
    await assertSucceeds(entry().update({ status: "packed", ...stamp("alice") }));
    await assertSucceeds(entry().update({ quantity: ITEM_QUANTITY_MAX, ...stamp("alice") }));
    await assertFails(entry().update({ status: "ok", ...stamp("alice") }));
    await assertFails(entry().update({ quantity: 0, ...stamp("alice") }));
    await assertFails(entry().update({ quantity: 1.5, ...stamp("alice") }));
    await assertFails(entry().update({ quantity: ITEM_QUANTITY_MAX + 1, ...stamp("alice") }));
    await assertFails(entry().update({ quantity: "2", ...stamp("alice") }));
  });

  it("рівно шість полів і штамп автора з серверним часом", async (): Promise<void> => {
    await assertFails(entry("alice", "l1_i2").set({ ...newEntry("alice", "l1", "i2"), note: "" }));
    const { quantity: _, ...withoutQuantity } = newEntry("alice", "l1", "i2");
    await assertFails(entry("alice", "l1_i2").set(withoutQuantity));
    await assertFails(entry().update({ status: "packed", updatedBy: "alice" }));
    await assertFails(entry().update({ status: "packed", ...stamp("alice"), updatedBy: "bob" }));
  });

  it("listId і itemId не змінюються", async (): Promise<void> => {
    await assertFails(entry().update({ itemId: "i2", ...stamp("alice") }));
    await assertFails(entry().update({ listId: "a1", ...stamp("alice") }));
  });

  it("в архівному списку записи не змінюються, але видаляються", async (): Promise<void> => {
    await assertFails(entry("alice", "a1_i1").update({ status: "toTake", ...stamp("alice") }));
    await assertSucceeds(entry("alice", "a1_i1").delete());
  });

  it("чужий користувач не змінює і не видаляє запис", async (): Promise<void> => {
    await assertFails(entry("bob").update({ status: "packed", ...stamp("bob") }));
    await assertFails(entry("bob").delete());
  });

  it("«Очистити» — один batch для багатьох записів списку", async (): Promise<void> => {
    const ids = Array.from({ length: 15 }, (_, index): string => `x${index}`);
    await seed({
      "households/h1": household("alice"),
      [`${lists}/l1`]: { ...newList("alice"), updatedAt: past },
      ...Object.fromEntries(
        ids.flatMap((id): [string, object][] => [
          [`households/h1/items/${id}`, item],
          [
            `${entries}/l1_${id}`,
            { ...newEntry("alice", "l1", id), status: "packed", updatedAt: past },
          ],
        ]),
      ),
    });
    const client = db("alice");
    const batch = client.batch();
    for (const id of ids) {
      batch.update(client.doc(`${entries}/l1_${id}`), { status: "toTake", ...stamp("alice") });
    }
    await assertSucceeds(batch.commit());
  });
});
