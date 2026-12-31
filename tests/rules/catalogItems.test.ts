import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { deleteField, increment } from "firebase/firestore";
import { beforeEach, describe, it } from "vitest";
import {
  autoId,
  BELONGING_SECTION,
  CATEGORY,
  catalogSeed,
  categories,
  items,
  newBelonging,
  newCategory,
  newSection,
  newStock,
  sections,
  STOCK_SECTION,
} from "./catalogDocs.ts";
import { db, past, seed, setupTestEnv, stamp } from "./helpers.ts";

setupTestEnv();

type DocRef = ReturnType<ReturnType<typeof db>["doc"]>;

const MISSING = autoId("Missing");
/** Понад 20 — ліміт читань документів у правилах на один batch. */
const MANY = Array.from({ length: 30 }, (_, index): string => autoId(`Many${index}x`));

const item = (id = "new", uid = "alice"): DocRef => db(uid).doc(`${items}/${id}`);

/** Позиції MANY розділу `module`, а в ньому — власна категорія на кожну з них. */
const seedMany = (module: string, categoryOf: (id: string) => string): Promise<void> =>
  seed({
    ...catalogSeed(),
    ...Object.fromEntries(
      MANY.flatMap((id): [string, object][] => [
        [`${categories}/${module}_${id}`, { ...newCategory("alice", module), updatedAt: past }],
        [
          `${items}/${id}`,
          { ...newStock("alice", module, categoryOf(id)), inCart: true, updatedAt: past },
        ],
      ]),
    ),
  });

/** Один batch створення позицій `chemicals`, кожна — у власній категорії з тим самим id. */
const createItems = (ids: string[]): Promise<void> => {
  const client = db("alice");
  const batch = client.batch();
  for (const id of ids) {
    batch.set(client.doc(`${items}/new-${id}`), newStock("alice", "chemicals", id));
  }
  return batch.commit();
};

// i1 — запас, b1 — річ у власних розділах; gone — запас, власну категорію якого вже видалено.
beforeEach((): Promise<void> =>
  seed({
    ...catalogSeed(),
    [`${items}/i1`]: { ...newStock("alice"), updatedAt: past },
    [`${items}/b1`]: { ...newBelonging("alice"), updatedAt: past },
    [`${items}/gone`]: { ...newStock("alice", "chemicals", MISSING), updatedAt: past },
  }),
);

describe("items у власних розділах і категоріях: створення", (): void => {
  it("запас і річ — у власному розділі з власною категорією чи other", async (): Promise<void> => {
    for (const category of [CATEGORY, "other"]) {
      await assertSucceeds(item().set(newStock("alice", STOCK_SECTION, category)));
      await assertSucceeds(item("new2").set(newBelonging("alice", BELONGING_SECTION, category)));
    }
  });

  it("власна категорія вбудованого розділу", async (): Promise<void> => {
    await assertSucceeds(item().set(newStock("alice", "chemicals")));
  });

  it("чужий користувач не створює", async (): Promise<void> => {
    await assertFails(item("new", "bob").set(newStock("bob")));
  });

  it("неіснуючий розділ відхиляється навіть з other", async (): Promise<void> => {
    await assertFails(item().set(newStock("alice", MISSING, "other")));
    await assertFails(item().set(newBelonging("alice", MISSING, "other")));
  });

  it("неіснуюча категорія чи категорія іншого розділу відхиляється", async (): Promise<void> => {
    await assertFails(item().set(newStock("alice", STOCK_SECTION, MISSING)));
    await assertFails(item().set(newStock("alice", "chemicals", MISSING)));
    await assertFails(item().set(newStock("alice", "pharmacy", CATEGORY)));
    await assertFails(item().set(newStock("alice", STOCK_SECTION, "laundry")));
    await assertFails(item().set({ ...newStock("alice"), category: 1 }));
  });

  it("форма не своєї сторінки відхиляється", async (): Promise<void> => {
    await assertFails(item().set(newStock("alice", BELONGING_SECTION)));
    await assertFails(item().set(newBelonging("alice", STOCK_SECTION)));
    await assertFails(item().set(newStock("alice", "clothes", "other")));
    await assertFails(item().set(newBelonging("alice", "chemicals", "other")));
  });

  it("не в розділ чи категорію, які видаляє той самий batch", async (): Promise<void> => {
    for (const path of [
      `${sections}/${STOCK_SECTION}`,
      `${categories}/${STOCK_SECTION}_${CATEGORY}`,
    ]) {
      const client = db("alice");
      const batch = client.batch();
      batch.delete(client.doc(path));
      batch.set(client.doc(`${items}/new`), newStock("alice"));
      await assertFails(batch.commit());
    }
  });

  it("розділ, категорія й позиція створюються одним batch", async (): Promise<void> => {
    const client = db("alice");
    const batch = client.batch();
    batch.set(client.doc(`${sections}/${MISSING}`), newSection("alice"));
    batch.set(client.doc(`${categories}/${MISSING}_${CATEGORY}`), newCategory("alice", MISSING));
    batch.set(client.doc(`${items}/new`), newStock("alice", MISSING));
    await assertSucceeds(batch.commit());
  });
});

describe("items у власних розділах і категоріях: зміна", (): void => {
  it("категорія змінюється лише на наявну", async (): Promise<void> => {
    await assertSucceeds(item("i1").update({ category: "other", ...stamp("alice") }));
    await assertSucceeds(item("i1").update({ category: CATEGORY, ...stamp("alice") }));
    await assertFails(item("i1").update({ category: MISSING, ...stamp("alice") }));
    await assertFails(item("b1").update({ category: "shoes", ...stamp("alice") }));
  });

  it("розділ незмінний", async (): Promise<void> => {
    await assertFails(item("i1").update({ module: "chemicals", ...stamp("alice") }));
  });

  it("запас не стає річчю, а річ — запасом", async (): Promise<void> => {
    await assertFails(item("i1").update({ status: deleteField(), ...stamp("alice") }));
    await assertFails(item("b1").update({ status: "low", ...stamp("alice") }));
    await assertFails(item("b1").update({ status: "low", category: "other", ...stamp("alice") }));
  });

  it("позиція з уже видаленою категорією змінюється, купується й переходить в other", async (): Promise<void> => {
    await assertSucceeds(item("gone").update({ inCart: true, ...stamp("alice") }));
    await assertSucceeds(item("gone").update({ status: "ok", inCart: false, ...stamp("alice") }));
    await assertSucceeds(item("gone").update({ name: "Гель", ...stamp("alice") }));
    await assertSucceeds(item("gone").update({ category: "other", ...stamp("alice") }));
    await assertFails(item("gone").update({ category: MISSING, ...stamp("alice") }));
  });
});

// Телефон зі старою версією й офлайн-черга не знають, що розділ чи категорію сховано (REQ-CAT-07).
describe("items: попередня версія застосунку", (): void => {
  beforeEach((): Promise<void> => {
    const hidden = { hidden: true, updatedAt: past, updatedBy: "alice" };
    return seed({
      ...catalogSeed(),
      [`${sections}/chemicals`]: hidden,
      [`${sections}/clothes`]: hidden,
      [`${categories}/chemicals_laundry`]: { sectionId: "chemicals", ...hidden },
      [`${categories}/clothes_shoes`]: { sectionId: "clothes", ...hidden },
      [`${items}/old`]: { ...newStock("alice", "chemicals", "laundry"), updatedAt: past },
    });
  });

  it("нова позиція у схованих вбудованих розділі й категорії приймається", async (): Promise<void> => {
    await assertSucceeds(item().set(newStock("alice", "chemicals", "laundry")));
    await assertSucceeds(item("new2").set(newBelonging("alice", "clothes", "shoes")));
  });

  it("старий документ без необов'язкових полів змінюється", async (): Promise<void> => {
    await assertSucceeds(item("old").update({ status: "urgent", ...stamp("alice") }));
    await assertSucceeds(item("old").update({ category: "kitchen", ...stamp("alice") }));
    await assertSucceeds(item("old").update({ category: "laundry", ...stamp("alice") }));
  });
});

describe("batch понад 20 документів", (): void => {
  it.each(["chemicals", STOCK_SECTION])(
    "«Завершити покупки»: позиції розділу %s з різними власними категоріями",
    async (module): Promise<void> => {
      await seedMany(module, (id): string => id);
      const client = db("alice");
      const batch = client.batch();
      for (const id of MANY) {
        batch.update(client.doc(`${items}/${id}`), {
          status: "ok",
          inCart: false,
          quantity: increment(2),
          shoppingQuantity: 0,
          ...stamp("alice"),
        });
      }
      await assertSucceeds(batch.commit());
    },
  );

  it.each(["chemicals", STOCK_SECTION])(
    "видалення власної категорії розділу %s разом із переведенням позицій в other",
    async (module): Promise<void> => {
      await seedMany(module, (): string => CATEGORY);
      const client = db("alice");
      const batch = client.batch();
      batch.delete(client.doc(`${categories}/${module}_${CATEGORY}`));
      for (const id of MANY) {
        batch.update(client.doc(`${items}/${id}`), { category: "other", ...stamp("alice") });
      }
      await assertSucceeds(batch.commit());
    },
  );

  it("приховування вбудованої категорії разом із переведенням позицій в other", async (): Promise<void> => {
    await seedMany("chemicals", (): string => "laundry");
    const client = db("alice");
    const batch = client.batch();
    batch.set(
      client.doc(`${categories}/chemicals_laundry`),
      { sectionId: "chemicals", hidden: true, ...stamp("alice") },
      { merge: true },
    );
    for (const id of MANY) {
      batch.update(client.doc(`${items}/${id}`), { category: "other", ...stamp("alice") });
    }
    await assertSucceeds(batch.commit());
  });

  // Контроль: емулятор справді рахує читання, тож тести вище доводять, що ліміту не досягнуто.
  it("нові позиції з різними власними категоріями: 10 проходять, понад 20 перевищують ліміт", async (): Promise<void> => {
    await seedMany("chemicals", (id): string => id);
    await assertSucceeds(createItems(MANY.slice(0, 10)));
    await assertFails(createItems(MANY));
  });
});
