import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { deleteField } from "firebase/firestore";
import { beforeEach, describe, it } from "vitest";
import { CHEMICAL_CATEGORIES } from "../../src/modules/chemicals/index.ts";
import { ITEM_NAME_MAX_LENGTH } from "../../src/shared/consts/item.ts";
import { STATUSES } from "../../src/shared/consts/status.ts";
import { db, household, past, seed, setupTestEnv, stamp } from "./helpers.ts";

setupTestEnv();

const itemPath = "households/h1/items/i1";
const newItemPath = "households/h1/items/i2";

const newItem = (uid: string) => ({
  name: "Пральний порошок",
  module: "chemicals",
  category: "laundry",
  status: "ok",
  ...stamp(uid),
});

// Наявна позиція i1 і створення нової позиції i2 від імені uid (типово alice).
const ref = (uid = "alice") => db(uid).doc(itemPath);
const create = (data: object, uid = "alice") => db(uid).doc(newItemPath).set(data);

// Домогосподарство h1: учасниця alice з позицією i1; bob — учасник іншого домогосподарства h2.
beforeEach(async () => {
  await seed({
    "households/h1": household("alice"),
    "households/h2": household("bob"),
    [itemPath]: { ...newItem("alice"), updatedAt: past },
  });
});

describe("items: читання", () => {
  it("учасник читає позицію і запитує позиції свого модуля", async () => {
    await assertSucceeds(ref().get());
    await assertSucceeds(
      db("alice").collection("households/h1/items").where("module", "==", "chemicals").get(),
    );
  });

  it("чужий користувач не читає позицію і список", async () => {
    await assertFails(ref("bob").get());
    await assertFails(db("bob").collection("households/h1/items").get());
  });

  it("неавтентифікований користувач не читає позицію", async () => {
    await assertFails(db().doc(itemPath).get());
  });
});

describe("items: створення", () => {
  it("учасник створює позицію", async () => {
    await assertSucceeds(create(newItem("alice")));
  });

  it("чужий і неавтентифікований користувач не створюють позицію", async () => {
    await assertFails(create(newItem("bob"), "bob"));
    await assertFails(db().doc(newItemPath).set(newItem("alice")));
  });

  // Перелік у правилах має збігатися з кодом: нове значення в коді без правил тест зловить.
  it.each(STATUSES)("статус %s з STATUSES дозволений", async (status) => {
    await assertSucceeds(create({ ...newItem("alice"), status }));
  });

  it.each(CHEMICAL_CATEGORIES)("категорія %s з CHEMICAL_CATEGORIES дозволена", async (category) => {
    await assertSucceeds(create({ ...newItem("alice"), category }));
  });

  it("невідомий статус заборонений", async () => {
    await assertFails(create({ ...newItem("alice"), status: "empty" }));
    await assertFails(create({ ...newItem("alice"), status: 1 }));
  });

  it("module — лише дозволений, категорія — з переліку модуля", async () => {
    await assertFails(create({ ...newItem("alice"), module: "pharmacy" }));
    await assertFails(create({ ...newItem("alice"), category: "garage" }));
    await assertFails(create({ ...newItem("alice"), category: "" }));
  });

  it("назва — непорожній рядок до ITEM_NAME_MAX_LENGTH символів", async () => {
    const longest = "п".repeat(ITEM_NAME_MAX_LENGTH);
    await assertSucceeds(create({ ...newItem("alice"), name: longest }));
    await assertFails(create({ ...newItem("alice"), name: `${longest}п` }));
    await assertFails(create({ ...newItem("alice"), name: "" }));
    await assertFails(create({ ...newItem("alice"), name: "   " }));
    await assertFails(create({ ...newItem("alice"), name: 42 }));
  });

  it("потрібні updatedBy = автор і серверний час", async () => {
    await assertFails(create({ ...newItem("alice"), updatedBy: "bob" }));
    await assertFails(create({ ...newItem("alice"), updatedAt: past }));
  });

  it("не можна додати зайве поле чи пропустити обов'язкове", async () => {
    await assertFails(create({ ...newItem("alice"), quantity: 2 }));
    const { category: _, ...withoutCategory } = newItem("alice");
    await assertFails(create(withoutCategory));
  });
});

describe("items: оновлення і видалення", () => {
  it("учасник оновлює лише змінені поля: статус, назву чи категорію", async () => {
    await assertSucceeds(ref().update({ status: "urgent", ...stamp("alice") }));
    await assertSucceeds(ref().update({ name: "Гель для прання", ...stamp("alice") }));
    await assertSucceeds(ref().update({ category: "bathroom", ...stamp("alice") }));
  });

  it("оновлення без updatedBy = автор і серверного часу заборонене", async () => {
    await assertFails(ref().update({ status: "low" }));
    await assertFails(ref().update({ status: "low", ...stamp("bob") }));
  });

  it("оновлення не псує документ: статус, назва, зайве чи видалене поле", async () => {
    await assertFails(ref().update({ status: "empty", ...stamp("alice") }));
    await assertFails(ref().update({ name: "", ...stamp("alice") }));
    await assertFails(ref().update({ category: "garage", ...stamp("alice") }));
    await assertFails(ref().update({ note: "Знижка", ...stamp("alice") }));
    await assertFails(ref().update({ category: deleteField(), ...stamp("alice") }));
  });

  it("чужий і неавтентифікований користувач не змінюють позицію", async () => {
    await assertFails(ref("bob").update({ status: "urgent", ...stamp("bob") }));
    await assertFails(db().doc(itemPath).update({ status: "urgent" }));
  });

  it("видалення поки заборонене навіть учаснику (додасть CHEM-08)", async () => {
    await assertFails(ref().delete());
    await assertFails(ref("bob").delete());
  });
});
