import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { deleteField } from "firebase/firestore";
import { beforeEach, describe, it } from "vitest";
// oxlint-disable-next-line no-restricted-imports -- index.ts модуля тягне екран (React, CSS), а тут потрібна лише константа.
import { DEFAULT_SECTION_IDS } from "../../src/modules/catalog/consts/defaultSections.ts";
// oxlint-disable-next-line no-restricted-imports -- константа внутрішня для модуля: index.ts її не віддає.
import { CATEGORY_TONES } from "../../src/modules/catalog/consts/categoryTones.ts";
// oxlint-disable-next-line no-restricted-imports -- константи внутрішні для модуля: index.ts їх не віддає.
import * as limits from "../../src/modules/catalog/consts/limits.ts";
// oxlint-disable-next-line no-restricted-imports -- константа внутрішня для модуля: index.ts її не віддає.
import { CATALOG_PAGES } from "../../src/modules/catalog/consts/pages.ts";
import {
  autoId,
  BELONGING_SECTION,
  CATEGORY,
  catalogSeed,
  categories,
  newCategory,
  newSection,
  sections,
  STOCK_SECTION,
} from "./catalogDocs.ts";
import { db, past, seed, setupTestEnv, stamp } from "./helpers.ts";

setupTestEnv();

type DocRef = ReturnType<ReturnType<typeof db>["doc"]>;

const NEW_ID = autoId("New");
const ORDER_MAX = 1_000_000_000;

const section = (id = STOCK_SECTION, uid = "alice"): DocRef => db(uid).doc(`${sections}/${id}`);
const category = (id = `${STOCK_SECTION}_${CATEGORY}`, uid = "alice"): DocRef =>
  db(uid).doc(`${categories}/${id}`);
/** Запис лише змінених полів: створює документ, якщо його ще немає. */
const merge = (ref: DocRef, changes: object): Promise<void> =>
  ref.set({ ...changes, ...stamp("alice") }, { merge: true });

const without = (doc: object, field: string): object =>
  Object.fromEntries(Object.entries(doc).filter(([key]): boolean => key !== field));

beforeEach((): Promise<void> => seed(catalogSeed()));

describe("sections і categories: доступ", (): void => {
  it("учасник читає обидві колекції; чужий і неавтентифікований — ні", async (): Promise<void> => {
    for (const path of [sections, categories]) {
      await assertSucceeds(db("alice").collection(path).get());
      await assertFails(db("bob").collection(path).get());
      await assertFails(db().collection(path).get());
    }
    await assertFails(section(STOCK_SECTION, "bob").get());
    await assertFails(category(undefined, "bob").get());
  });

  it("чужий користувач не створює, не змінює і не видаляє", async (): Promise<void> => {
    await assertFails(section(NEW_ID, "bob").set(newSection("bob")));
    await assertFails(section("chemicals", "bob").set({ name: "Хімія", ...stamp("bob") }));
    await assertFails(section(STOCK_SECTION, "bob").update({ name: "Моє", ...stamp("bob") }));
    await assertFails(section(STOCK_SECTION, "bob").delete());
    await assertFails(category(`${STOCK_SECTION}_${NEW_ID}`, "bob").set(newCategory("bob")));
    await assertFails(category(undefined, "bob").update({ name: "Моє", ...stamp("bob") }));
    await assertFails(category(undefined, "bob").delete());
  });

  it("неавтентифікований користувач не пише", async (): Promise<void> => {
    await assertFails(db().doc(`${sections}/${NEW_ID}`).set(newSection("alice")));
    await assertFails(
      db().doc(`${categories}/${STOCK_SECTION}_${NEW_ID}`).set(newCategory("alice")),
    );
  });
});

describe("sections: власний розділ", (): void => {
  it.each(CATALOG_PAGES)("створюється на сторінці %s", async (page): Promise<void> => {
    await assertSucceeds(section(NEW_ID).set(newSection("alice", page)));
  });

  it("обов'язкові сторінка, назва й іконка; порядок і hidden — ні", async (): Promise<void> => {
    for (const field of ["page", "name", "icon"]) {
      await assertFails(section(NEW_ID).set(without(newSection("alice"), field)));
      await assertFails(section().update({ [field]: deleteField(), ...stamp("alice") }));
    }
    await assertSucceeds(
      section(NEW_ID).set(without(without(newSection("alice"), "order"), "hidden")),
    );
  });

  it("id — лише автоматичний id Firestore", async (): Promise<void> => {
    for (const id of ["garage", "Garden_0000000000000", `${NEW_ID}0`]) {
      await assertFails(section(id).set(newSection("alice")));
    }
  });

  it("сторінка незмінна й лише з переліку", async (): Promise<void> => {
    await assertFails(section(NEW_ID).set(newSection("alice", "trip")));
    await assertFails(section().update({ page: "belongings", ...stamp("alice") }));
  });

  it("учасник змінює окремі поля й видаляє розділ", async (): Promise<void> => {
    for (const changes of [{ name: "Сад" }, { icon: "tree" }, { order: -0.25 }, { hidden: true }]) {
      await assertSucceeds(section().update({ ...changes, ...stamp("alice") }));
    }
    await assertSucceeds(section().delete());
  });
});

describe("sections: вбудований розділ", (): void => {
  it.each([...DEFAULT_SECTION_IDS.stocks, ...DEFAULT_SECTION_IDS.belongings])(
    "%s: кожне поле записується окремо, починаючи без документа",
    async (id): Promise<void> => {
      for (const changes of [{ hidden: true }, { name: "Нова" }, { icon: "tree" }, { order: 2 }]) {
        await assertSucceeds(merge(section(id), changes));
      }
    },
  );

  it("сторінка, якщо записана, — лише справжня сторінка розділу", async (): Promise<void> => {
    await assertSucceeds(merge(section("chemicals"), { page: "stocks" }));
    await assertSucceeds(merge(section("toys"), { page: "belongings" }));
    await assertFails(merge(section("chemicals"), { page: "belongings" }));
    await assertFails(merge(section("clothes"), { page: "stocks" }));
  });

  it("видалення документа повертає типові значення", async (): Promise<void> => {
    await assertSucceeds(merge(section("chemicals"), { hidden: true }));
    await assertSucceeds(section("chemicals").delete());
  });
});

describe("sections: значення полів", (): void => {
  it.each([
    ["name", "   "],
    ["name", 42],
    ["name", "н".repeat(limits.SECTION_NAME_MAX_LENGTH + 1)],
    ["icon", ""],
    ["icon", null],
    ["icon", "i".repeat(limits.SECTION_ICON_MAX_LENGTH + 1)],
    ["order", "1"],
    ["order", Number.NaN],
    ["order", ORDER_MAX + 1],
    ["order", -ORDER_MAX - 1],
    ["hidden", "true"],
    ["hidden", null],
    ["color", "blue"],
    ["updatedBy", "bob"],
    ["updatedAt", past],
  ])("%s = %j відхиляється", async (field, value): Promise<void> => {
    await assertFails(section(NEW_ID).set({ ...newSection("alice"), [field]: value }));
    await assertFails(section().update({ ...stamp("alice"), [field]: value }));
    await assertFails(section("chemicals").set({ ...stamp("alice"), [field]: value }));
  });

  it("назва й іконка найбільшої довжини проходять", async (): Promise<void> => {
    const longest = {
      name: "н".repeat(limits.SECTION_NAME_MAX_LENGTH),
      icon: "i".repeat(limits.SECTION_ICON_MAX_LENGTH),
    };
    await assertSucceeds(section(NEW_ID).set({ ...newSection("alice"), ...longest }));
  });

  it("зміна без штампа відхиляється", async (): Promise<void> => {
    await assertFails(section().update({ name: "Сад" }));
    await assertFails(category().update({ name: "Сад" }));
  });
});

describe("categories: власна категорія", (): void => {
  it.each(["chemicals", "toys", STOCK_SECTION, BELONGING_SECTION])(
    "створюється в розділі %s",
    async (sectionId): Promise<void> => {
      await assertSucceeds(category(`${sectionId}_${NEW_ID}`).set(newCategory("alice", sectionId)));
    },
  );

  it("обов'язкові розділ і назва; колір, порядок і hidden — ні", async (): Promise<void> => {
    for (const field of ["sectionId", "name"]) {
      await assertFails(
        category(`${STOCK_SECTION}_${NEW_ID}`).set(without(newCategory("alice"), field)),
      );
      await assertFails(category().update({ [field]: deleteField(), ...stamp("alice") }));
    }
    await assertSucceeds(
      category(`${STOCK_SECTION}_${NEW_ID}`).set({
        sectionId: STOCK_SECTION,
        name: "Насіння",
        ...stamp("alice"),
      }),
    );
  });

  it("id — sectionId, `_` й автоматичний id", async (): Promise<void> => {
    for (const id of [
      NEW_ID,
      `toys_${NEW_ID}`,
      `${STOCK_SECTION}_pool`,
      `${STOCK_SECTION}_laundry`,
      `${STOCK_SECTION}_${NEW_ID}_1`,
    ]) {
      await assertFails(category(id).set(newCategory("alice")));
    }
    await assertFails(category().update({ sectionId: "toys", ...stamp("alice") }));
  });

  it("лише в наявному розділі, зокрема створеному тим самим batch", async (): Promise<void> => {
    await assertFails(category(`${NEW_ID}_${CATEGORY}`).set(newCategory("alice", NEW_ID)));
    await assertFails(category(`garage_${CATEGORY}`).set(newCategory("alice", "garage")));
    const client = db("alice");
    const batch = client.batch();
    batch.set(client.doc(`${sections}/${NEW_ID}`), newSection("alice"));
    batch.set(client.doc(`${categories}/${NEW_ID}_${CATEGORY}`), newCategory("alice", NEW_ID));
    await assertSucceeds(batch.commit());
  });

  it("учасник змінює окремі поля й видаляє категорію", async (): Promise<void> => {
    for (const changes of [{ name: "Сад" }, { tone: "pink" }, { order: 0.5 }, { hidden: true }]) {
      await assertSucceeds(category().update({ ...changes, ...stamp("alice") }));
    }
    await assertSucceeds(category().delete());
  });
});

describe("categories: вбудована категорія й other", (): void => {
  it.each([
    ["chemicals", "laundry"],
    ["toys", "plush"],
  ])("%s_%s: кожне поле записується окремо", async (sectionId, id): Promise<void> => {
    for (const changes of [{ hidden: true }, { name: "Нова" }, { tone: "blue" }, { order: 2 }]) {
      await assertSucceeds(merge(category(`${sectionId}_${id}`), { sectionId, ...changes }));
    }
  });

  it("категорія чужого розділу не вбудована", async (): Promise<void> => {
    await assertFails(merge(category("toys_laundry"), { sectionId: "toys", name: "Пральня" }));
  });

  it.each(["chemicals", "toys", STOCK_SECTION])(
    "other розділу %s перейменовується, але не ховається; видалення повертає типову назву",
    async (sectionId): Promise<void> => {
      const other = category(`${sectionId}_other`);
      await assertFails(merge(other, { sectionId, hidden: true }));
      await assertSucceeds(merge(other, { sectionId, name: "Різне" }));
      await assertFails(merge(other, { sectionId, hidden: true }));
      await assertSucceeds(merge(other, { sectionId, hidden: false }));
      await assertSucceeds(other.delete());
    },
  );
});

describe("categories: значення полів", (): void => {
  it.each(CATEGORY_TONES)("колір %s з CATEGORY_TONES дозволений", async (tone): Promise<void> => {
    await assertSucceeds(category().update({ tone, ...stamp("alice") }));
  });

  it.each([
    ["name", " "],
    ["name", "н".repeat(limits.CATEGORY_NAME_MAX_LENGTH + 1)],
    ["name", null],
    ["tone", "red"],
    ["tone", null],
    ["order", "1"],
    ["order", ORDER_MAX + 1],
    ["hidden", 1],
    ["icon", "tree"],
    ["updatedBy", "bob"],
    ["updatedAt", past],
  ])("%s = %j відхиляється", async (field, value): Promise<void> => {
    const created = { ...newCategory("alice"), [field]: value };
    await assertFails(category(`${STOCK_SECTION}_${NEW_ID}`).set(created));
    await assertFails(category().update({ ...stamp("alice"), [field]: value }));
    await assertFails(
      category("chemicals_laundry").set({
        sectionId: "chemicals",
        ...stamp("alice"),
        [field]: value,
      }),
    );
  });

  it("назва найбільшої довжини проходить", async (): Promise<void> => {
    const name = "н".repeat(limits.CATEGORY_NAME_MAX_LENGTH);
    await assertSucceeds(category().update({ name, ...stamp("alice") }));
  });
});

it("власний розділ видаляється одним batch з документами його категорій", async (): Promise<void> => {
  await assertSucceeds(
    merge(category(`${STOCK_SECTION}_other`), { sectionId: STOCK_SECTION, name: "Різне" }),
  );
  const client = db("alice");
  const batch = client.batch();
  batch.delete(client.doc(`${sections}/${STOCK_SECTION}`));
  batch.delete(client.doc(`${categories}/${STOCK_SECTION}_${CATEGORY}`));
  batch.delete(client.doc(`${categories}/${STOCK_SECTION}_other`));
  await assertSucceeds(batch.commit());
});

it("усі сусіди перенумеровуються одним batch: розділи сторінки й категорії власного розділу", async (): Promise<void> => {
  const client = db("alice");
  const batch = client.batch();
  for (const [order, id] of DEFAULT_SECTION_IDS.stocks.entries()) {
    batch.set(client.doc(`${sections}/${id}`), { order, ...stamp("alice") }, { merge: true });
  }
  batch.update(client.doc(`${sections}/${STOCK_SECTION}`), { order: 3, ...stamp("alice") });
  batch.update(client.doc(`${categories}/${STOCK_SECTION}_${CATEGORY}`), {
    order: 0,
    ...stamp("alice"),
  });
  batch.set(
    client.doc(`${categories}/${STOCK_SECTION}_other`),
    { sectionId: STOCK_SECTION, order: 1, ...stamp("alice") },
    { merge: true },
  );
  await assertSucceeds(batch.commit());
});
