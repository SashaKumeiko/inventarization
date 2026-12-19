import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { deleteField, type FieldValue } from "firebase/firestore";
import { beforeEach, describe, it } from "vitest";
// oxlint-disable-next-line no-restricted-imports -- index.ts модуля тягне екран (React, CSS), а тут потрібна лише константа.
import { CHEMICAL_CATEGORIES } from "../../src/modules/chemicals/consts/categories.ts";
// oxlint-disable-next-line no-restricted-imports -- index.ts модуля тягне екран (React, CSS), а тут потрібна лише константа.
import { GROCERY_CATEGORIES } from "../../src/modules/groceries/consts/categories.ts";
// oxlint-disable-next-line no-restricted-imports -- index.ts модуля тягне екран (React, CSS), а тут потрібна лише константа.
import { PHARMACY_CATEGORIES } from "../../src/modules/pharmacy/consts/categories.ts";
import { ITEM_NAME_MAX_LENGTH, MODULE_IDS } from "../../src/shared/consts/item.ts";
import { PRIORITIES } from "../../src/shared/consts/priority.ts";
import { STATUSES } from "../../src/shared/consts/status.ts";
import { db, household, past, seed, setupTestEnv, stamp } from "./helpers.ts";

setupTestEnv();

const itemPath = "households/h1/items/i1";
const newItemPath = "households/h1/items/i2";

const newItem = (
  uid: string,
): {
  updatedAt: FieldValue;
  updatedBy: string;
  name: string;
  module: string;
  category: string;
  status: string;
  inCart: boolean;
} => ({
  name: "Пральний порошок",
  module: "chemicals",
  category: "laundry",
  status: "ok",
  inCart: false,
  ...stamp(uid),
});

// Наявна позиція i1 і створення нової позиції i2 від імені uid (типово alice).
const ref = (uid = "alice"): ReturnType<ReturnType<typeof db>["doc"]> => db(uid).doc(itemPath);
const create = (data: object, uid = "alice"): Promise<void> => db(uid).doc(newItemPath).set(data);

// Домогосподарство h1: учасниця alice з позицією i1; bob — учасник іншого домогосподарства h2.
// Типово i1 — newItem("alice") (статус ok, не в кошику); тест, якому потрібна інша i1, сам
// викликає seedItem.
const seedItem = (item: object): Promise<void> =>
  seed({
    "households/h1": household("alice"),
    "households/h2": household("bob"),
    [itemPath]: { ...item, updatedAt: past },
  });

beforeEach((): Promise<void> => seedItem(newItem("alice")));

describe("items: читання", (): void => {
  it("учасник читає позицію і запитує позиції свого модуля", async (): Promise<void> => {
    await assertSucceeds(ref().get());
    await assertSucceeds(
      db("alice").collection("households/h1/items").where("module", "==", "chemicals").get(),
    );
  });

  it("чужий користувач не читає позицію і список", async (): Promise<void> => {
    await assertFails(ref("bob").get());
    await assertFails(db("bob").collection("households/h1/items").get());
  });

  it("неавтентифікований користувач не читає позицію", async (): Promise<void> => {
    await assertFails(db().doc(itemPath).get());
  });
});

describe("items: створення", (): void => {
  it("учасник створює позицію", async (): Promise<void> => {
    await assertSucceeds(create(newItem("alice")));
  });

  it("чужий і неавтентифікований користувач не створюють позицію", async (): Promise<void> => {
    await assertFails(create(newItem("bob"), "bob"));
    await assertFails(db().doc(newItemPath).set(newItem("alice")));
  });

  // Перелік у правилах має збігатися з кодом: нове значення в коді без правил тест зловить.
  it.each(STATUSES)("статус %s з STATUSES дозволений", async (status): Promise<void> => {
    await assertSucceeds(create({ ...newItem("alice"), status }));
  });

  it.each(CHEMICAL_CATEGORIES)(
    "категорія %s з CHEMICAL_CATEGORIES дозволена",
    async (category): Promise<void> => {
      await assertSucceeds(create({ ...newItem("alice"), category }));
    },
  );

  it("невідомий статус заборонений", async (): Promise<void> => {
    await assertFails(create({ ...newItem("alice"), status: "empty" }));
    await assertFails(create({ ...newItem("alice"), status: 1 }));
  });

  it.each(MODULE_IDS)("модуль %s дозволений", async (module): Promise<void> => {
    await assertSucceeds(create({ ...newItem("alice"), module, category: "other" }));
  });

  it.each(PHARMACY_CATEGORIES)(
    "категорія %s з PHARMACY_CATEGORIES дозволена",
    async (category): Promise<void> => {
      await assertSucceeds(create({ ...newItem("alice"), module: "pharmacy", category }));
    },
  );

  it.each(GROCERY_CATEGORIES)(
    "категорія %s з GROCERY_CATEGORIES дозволена",
    async (category): Promise<void> => {
      await assertSucceeds(create({ ...newItem("alice"), module: "groceries", category }));
    },
  );

  it("module — лише дозволений, категорія — з переліку модуля", async (): Promise<void> => {
    await assertFails(create({ ...newItem("alice"), module: "maintenance" }));
    await assertFails(create({ ...newItem("alice"), module: "pharmacy", category: "laundry" }));
    await assertFails(create({ ...newItem("alice"), module: "groceries", category: "pain" }));
    await assertFails(create({ ...newItem("alice"), category: "garage" }));
    await assertFails(create({ ...newItem("alice"), category: "" }));
  });

  it("назва — непорожній рядок до ITEM_NAME_MAX_LENGTH символів", async (): Promise<void> => {
    const longest = "п".repeat(ITEM_NAME_MAX_LENGTH);
    await assertSucceeds(create({ ...newItem("alice"), name: longest }));
    await assertFails(create({ ...newItem("alice"), name: `${longest}п` }));
    await assertFails(create({ ...newItem("alice"), name: "" }));
    await assertFails(create({ ...newItem("alice"), name: "   " }));
    await assertFails(create({ ...newItem("alice"), name: 42 }));
  });

  it("потрібні updatedBy = автор і серверний час", async (): Promise<void> => {
    await assertFails(create({ ...newItem("alice"), updatedBy: "bob" }));
    await assertFails(create({ ...newItem("alice"), updatedAt: past }));
  });

  it("не можна додати зайве поле чи пропустити обов'язкове", async (): Promise<void> => {
    await assertFails(create({ ...newItem("alice"), note: "Зайве" }));
    const { category: _, ...withoutCategory } = newItem("alice");
    await assertFails(create(withoutCategory));
  });

  it.each(PRIORITIES)("пріоритет %s з PRIORITIES дозволений", async (priority): Promise<void> => {
    await assertSucceeds(create({ ...newItem("alice"), priority }));
  });

  it("невідомий пріоритет заборонений", async (): Promise<void> => {
    await assertFails(create({ ...newItem("alice"), priority: "high" }));
    await assertFails(create({ ...newItem("alice"), priority: null }));
    await assertFails(create({ ...newItem("alice"), priority: 1 }));
  });

  it("quantity і shoppingQuantity — необов'язкові, null або невід'ємне число", async (): Promise<void> => {
    await assertSucceeds(create({ ...newItem("alice"), quantity: null, shoppingQuantity: 0 }));
    await assertSucceeds(
      create({ ...newItem("alice"), quantity: 2.5, shoppingQuantity: 1.5, status: "low" }),
    );
    await assertSucceeds(
      create({ ...newItem("alice"), quantity: 0, shoppingQuantity: null, status: "ok" }),
    );
    await assertFails(create({ ...newItem("alice"), quantity: -1 }));
    await assertFails(create({ ...newItem("alice"), shoppingQuantity: -0.5 }));
    await assertFails(create({ ...newItem("alice"), quantity: "2" }));
    await assertFails(create({ ...newItem("alice"), shoppingQuantity: "1" }));
    await assertFails(create({ ...newItem("alice"), quantity: 1_000_000_001 }));
    await assertFails(create({ ...newItem("alice"), shoppingQuantity: 1_000_000_001 }));
  });
});

describe("items: відмітка «у кошику»", (): void => {
  it.each(["low", "urgent"])(
    "учасник ставить і знімає відмітку позиції зі статусом %s",
    async (status): Promise<void> => {
      await seedItem({ ...newItem("alice"), status });
      await assertSucceeds(ref().update({ inCart: true, ...stamp("alice") }));
      await assertSucceeds(ref().update({ inCart: false, ...stamp("alice") }));
    },
  );

  it("чужий і неавтентифікований користувач не змінюють відмітку", async (): Promise<void> => {
    await seedItem({ ...newItem("alice"), status: "low" });
    await assertFails(ref("bob").update({ inCart: true, ...stamp("bob") }));
    await assertFails(
      db()
        .doc(itemPath)
        .update({ inCart: true, ...stamp("alice") }),
    );
  });

  it("позиція зі статусом ok не може бути в кошику", async (): Promise<void> => {
    await assertFails(create({ ...newItem("alice"), inCart: true }));
    await assertFails(ref().update({ inCart: true, ...stamp("alice") }));
  });

  it("статус ok для позиції в кошику — лише разом зі зняттям відмітки", async (): Promise<void> => {
    await seedItem({ ...newItem("alice"), status: "low", inCart: true });
    await assertFails(ref().update({ status: "ok", ...stamp("alice") }));
    await assertSucceeds(ref().update({ status: "ok", inCart: false, ...stamp("alice") }));
  });

  it("inCart — лише boolean", async (): Promise<void> => {
    await assertFails(create({ ...newItem("alice"), status: "low", inCart: "true" }));
    await assertFails(create({ ...newItem("alice"), status: "low", inCart: null }));
  });

  it("документ без inCart (записаний до SHOP-01): статус змінюється, відмітка ставиться", async (): Promise<void> => {
    const { inCart: _, ...withoutInCart } = newItem("alice");
    await seedItem({ ...withoutInCart, status: "low" });
    await assertSucceeds(ref().update({ status: "ok", ...stamp("alice") }));
    await assertSucceeds(ref().update({ status: "urgent", ...stamp("alice") }));
    await assertSucceeds(ref().update({ inCart: true, ...stamp("alice") }));
  });
});

describe("items: оновлення і видалення", (): void => {
  it("учасник оновлює лише змінені поля: статус, назву, категорію чи кількість", async (): Promise<void> => {
    await assertSucceeds(ref().update({ status: "urgent", ...stamp("alice") }));
    await assertSucceeds(ref().update({ name: "Гель для прання", ...stamp("alice") }));
    await assertSucceeds(ref().update({ category: "bathroom", ...stamp("alice") }));
    await assertSucceeds(ref().update({ priority: "desirable", ...stamp("alice") }));
    await assertSucceeds(ref().update({ priority: "necessary", ...stamp("alice") }));
    await assertSucceeds(ref().update({ quantity: 3, shoppingQuantity: 2, ...stamp("alice") }));
    await assertSucceeds(ref().update({ quantity: null, shoppingQuantity: 0, ...stamp("alice") }));
  });

  it("не можна змінити module під час оновлення", async (): Promise<void> => {
    await assertFails(ref().update({ module: "pharmacy", category: "other", ...stamp("alice") }));
  });

  it("оновлення без updatedBy = автор і серверного часу заборонене", async (): Promise<void> => {
    await assertFails(ref().update({ status: "low" }));
    await assertFails(ref().update({ status: "low", ...stamp("bob") }));
  });

  it("оновлення не псує документ: статус, назва, кількість, зайве чи видалене поле", async (): Promise<void> => {
    await assertFails(ref().update({ status: "empty", ...stamp("alice") }));
    await assertFails(ref().update({ name: "", ...stamp("alice") }));
    await assertFails(ref().update({ category: "garage", ...stamp("alice") }));
    await assertFails(ref().update({ priority: "urgent", ...stamp("alice") }));
    await assertFails(ref().update({ quantity: -1, ...stamp("alice") }));
    await assertFails(ref().update({ shoppingQuantity: -1, ...stamp("alice") }));
    await assertFails(ref().update({ quantity: "many", ...stamp("alice") }));
    await assertFails(ref().update({ note: "Знижка", ...stamp("alice") }));
    await assertFails(ref().update({ category: deleteField(), ...stamp("alice") }));
  });

  it("чужий і неавтентифікований користувач не змінюють позицію", async (): Promise<void> => {
    await assertFails(ref("bob").update({ status: "urgent", ...stamp("bob") }));
    await assertFails(db().doc(itemPath).update({ status: "urgent" }));
  });

  it("лише учасник домогосподарства видаляє позицію", async (): Promise<void> => {
    await assertFails(ref("bob").delete());
    await assertFails(db().doc(itemPath).delete());
    await assertSucceeds(ref().delete());
  });
});
