import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import type { FieldValue } from "firebase/firestore";
import { beforeEach, describe, it } from "vitest";
// oxlint-disable-next-line no-restricted-imports -- index.ts модуля тягне екран (React, CSS), а тут потрібна лише константа.
import { BELONGING_CATEGORIES } from "../../src/modules/belongings/consts/categories.ts";
// oxlint-disable-next-line no-restricted-imports -- index.ts модуля тягне екран (React, CSS), а тут потрібна лише константа.
import { BELONGING_SECTIONS } from "../../src/modules/belongings/consts/sections.ts";
import { ITEM_NAME_MAX_LENGTH } from "../../src/shared/consts/item.ts";
import { db, household, past, seed, setupTestEnv, stamp } from "./helpers.ts";

setupTestEnv();

const belongingPath = "households/h1/items/b1";
const newBelongingPath = "households/h1/items/b2";

const newBelonging = (
  uid: string,
): {
  updatedAt: FieldValue;
  updatedBy: string;
  name: string;
  module: string;
  category: string;
} => ({
  name: "Кросівки",
  module: "clothes",
  category: "shoes",
  ...stamp(uid),
});

const ref = (uid = "alice"): ReturnType<ReturnType<typeof db>["doc"]> => db(uid).doc(belongingPath);
const create = (data: object, uid = "alice"): Promise<void> =>
  db(uid).doc(newBelongingPath).set(data);

// Домогосподарство h1: учасниця alice з річчю b1; bob — учасник іншого домогосподарства h2.
beforeEach((): Promise<void> =>
  seed({
    "households/h1": household("alice"),
    "households/h2": household("bob"),
    [belongingPath]: { ...newBelonging("alice"), updatedAt: past },
  }),
);

describe("речі: читання", (): void => {
  it("учасник читає річ і запитує речі всіх розділів", async (): Promise<void> => {
    await assertSucceeds(ref().get());
    await assertSucceeds(
      db("alice")
        .collection("households/h1/items")
        .where("module", "in", [...BELONGING_SECTIONS])
        .get(),
    );
  });

  it("чужий і неавтентифікований користувач не читають речі", async (): Promise<void> => {
    await assertFails(ref("bob").get());
    await assertFails(
      db("bob")
        .collection("households/h1/items")
        .where("module", "in", [...BELONGING_SECTIONS])
        .get(),
    );
    await assertFails(db().doc(belongingPath).get());
  });
});

describe("речі: створення", (): void => {
  it("учасник створює річ лише з назвою, розділом і категорією", async (): Promise<void> => {
    await assertSucceeds(create(newBelonging("alice")));
  });

  it("чужий і неавтентифікований користувач не створюють річ", async (): Promise<void> => {
    await assertFails(create(newBelonging("bob"), "bob"));
    await assertFails(db().doc(newBelongingPath).set(newBelonging("alice")));
  });

  // Перелік у правилах має збігатися з кодом: нове значення в коді без правил тест зловить.
  it.each(BELONGING_SECTIONS)(
    "кожна категорія розділу %s з BELONGING_CATEGORIES дозволена",
    async (module): Promise<void> => {
      for (const category of BELONGING_CATEGORIES[module]) {
        await assertSucceeds(create({ ...newBelonging("alice"), module, category }));
      }
    },
  );

  it("розділ — лише з переліку, категорія — зі свого розділу", async (): Promise<void> => {
    await assertFails(create({ ...newBelonging("alice"), module: "garage", category: "other" }));
    await assertFails(create({ ...newBelonging("alice"), category: "plush" }));
    await assertFails(create({ ...newBelonging("alice"), category: "laundry" }));
    await assertFails(create({ ...newBelonging("alice"), category: "" }));
  });

  it.each([
    ["status", "ok"],
    ["priority", "necessary"],
    ["quantity", 1],
    ["shoppingQuantity", 0],
    ["inCart", false],
  ])("поле запасів %s у речі заборонене", async (field, value): Promise<void> => {
    await assertFails(create({ ...newBelonging("alice"), [field]: value }));
  });

  it("річ із полями запасів не проходить і як позиція запасів", async (): Promise<void> => {
    await assertFails(
      create({ ...newBelonging("alice"), status: "low", priority: "necessary", inCart: false }),
    );
  });

  it("не можна додати зайве поле чи пропустити обов'язкове", async (): Promise<void> => {
    await assertFails(create({ ...newBelonging("alice"), owner: "Оля" }));
    const { category: _, ...withoutCategory } = newBelonging("alice");
    await assertFails(create(withoutCategory));
  });

  it("назва — непорожній рядок до ITEM_NAME_MAX_LENGTH символів", async (): Promise<void> => {
    const longest = "п".repeat(ITEM_NAME_MAX_LENGTH);
    await assertSucceeds(create({ ...newBelonging("alice"), name: longest }));
    await assertFails(create({ ...newBelonging("alice"), name: `${longest}п` }));
    await assertFails(create({ ...newBelonging("alice"), name: "   " }));
    await assertFails(create({ ...newBelonging("alice"), name: 42 }));
  });

  it("потрібні updatedBy = автор і серверний час", async (): Promise<void> => {
    await assertFails(create({ ...newBelonging("alice"), updatedBy: "bob" }));
    await assertFails(create({ ...newBelonging("alice"), updatedAt: past }));
  });
});

describe("речі: зміна і видалення", (): void => {
  it("учасник змінює назву й категорію", async (): Promise<void> => {
    await assertSucceeds(ref().update({ name: "Кеди", ...stamp("alice") }));
    await assertSucceeds(ref().update({ category: "sport", ...stamp("alice") }));
  });

  it("чужий користувач не змінює і не видаляє річ", async (): Promise<void> => {
    await assertFails(ref("bob").update({ name: "Кеди", ...stamp("bob") }));
    await assertFails(ref("bob").delete());
  });

  it("розділ незмінний, категорія — лише зі свого розділу", async (): Promise<void> => {
    await assertFails(ref().update({ module: "toys", category: "other", ...stamp("alice") }));
    await assertFails(ref().update({ module: "chemicals", category: "other", ...stamp("alice") }));
    await assertFails(ref().update({ category: "plush", ...stamp("alice") }));
  });

  it("річ не можна перетворити на позицію запасів", async (): Promise<void> => {
    await assertFails(ref().update({ status: "low", ...stamp("alice") }));
    await assertFails(ref().update({ inCart: true, ...stamp("alice") }));
    await assertFails(ref().update({ quantity: 2, ...stamp("alice") }));
  });

  it("зміна потребує автора й серверного часу", async (): Promise<void> => {
    await assertFails(ref().update({ name: "Кеди", updatedBy: "alice" }));
    await assertFails(ref().update({ name: "Кеди", ...stamp("alice"), updatedBy: "bob" }));
  });

  it("учасник видаляє річ", async (): Promise<void> => {
    await assertSucceeds(ref().delete());
  });
});
