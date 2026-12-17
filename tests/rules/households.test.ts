import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { arrayUnion, serverTimestamp, type FieldValue } from "firebase/firestore";
import { beforeEach, describe, it } from "vitest";
import {
  createHousehold,
  db,
  joinHousehold,
  memberHousehold,
  newHousehold,
  newInvite,
  newProfile,
  past,
  seed,
  setupTestEnv,
  stamp,
} from "./helpers.ts";

setupTestEnv();

// Домогосподарство h1 з кодом ABCD2345: учасниця alice з профілем і запрошенням; bob — чужий
// без профілю.
beforeEach(async (): Promise<void> => {
  await seed({
    ...memberHousehold("alice", "h1"),
  });
});

describe("households: читання", (): void => {
  it("учасник читає своє домогосподарство", async (): Promise<void> => {
    await assertSucceeds(db("alice").doc("households/h1").get());
  });

  it("чужий користувач не читає домогосподарство", async (): Promise<void> => {
    await assertFails(db("bob").doc("households/h1").get());
  });

  it("чужий користувач не шукає домогосподарства запитом", async (): Promise<void> => {
    await assertFails(
      db("bob").collection("households").where("inviteCode", "==", "ABCD2345").get(),
    );
  });

  it("неавтентифікований користувач не читає домогосподарство", async (): Promise<void> => {
    await assertFails(db().doc("households/h1").get());
  });
});

// bob створює нове домогосподарство h2 одним batch із запрошенням і профілем (ADR-029).
const create = (docs?: Parameters<typeof createHousehold>[2]): Promise<void> =>
  createHousehold("bob", "h2", docs);
const withHousehold = (
  fields: object,
): {
  household: {
    updatedAt: FieldValue;
    updatedBy: string;
    name: string;
    ownerId: string;
    memberIds: string[];
    inviteCode: string;
    createdAt: FieldValue;
  };
} => ({ household: { ...newHousehold("bob"), ...fields } });
// Поля оновлення h1 від bob: додає себе й ставить штамп, плюс `fields`.
const joinFields = (fields: object): object => ({
  memberIds: arrayUnion("bob"),
  ...stamp("bob"),
  ...fields,
});

describe("households: створення", (): void => {
  it("користувач без профілю створює домогосподарство, запрошення й профіль одним batch", async (): Promise<void> => {
    await assertSucceeds(create());
  });

  it("домогосподарство без запрошення чи профілю в тому ж batch не створюється", async (): Promise<void> => {
    await assertFails(db("bob").doc("households/h2").set(newHousehold("bob")));
    await assertFails(create({ invite: null }));
    await assertFails(create({ profile: null }));
  });

  it("запрошення й профіль мають вести саме до нового домогосподарства", async (): Promise<void> => {
    await assertFails(create({ invite: newInvite("bob", "h1") }));
    await assertFails(create({ profile: newProfile("bob", "h1") }));
    // Запрошення не за кодом домогосподарства.
    await assertFails(create({ inviteCode: "ZZZZ9999" }));
  });

  it("користувач з профілем не створює друге домогосподарство (OUT-02)", async (): Promise<void> => {
    await assertFails(createHousehold("alice", "h2"));
    await assertFails(
      createHousehold("alice", "h2", { household: newHousehold("alice"), profile: null }),
    );
  });

  it("зайнятий код запрошення — відмова всього batch", async (): Promise<void> => {
    await assertFails(
      create({ ...withHousehold({ inviteCode: "ABCD2345" }), inviteCode: "ABCD2345" }),
    );
    // set() на зайнятий код — це update запрошення: ні з новим, ні з наявним householdId.
    await assertFails(
      create({
        ...withHousehold({ inviteCode: "ABCD2345" }),
        inviteCode: "ABCD2345",
        invite: newInvite("bob", "h1"),
      }),
    );
  });

  it("не можна створити домогосподарство з чужим uid у memberIds", async (): Promise<void> => {
    await assertFails(create(withHousehold({ memberIds: ["bob", "alice"] })));
    await assertFails(create(withHousehold({ memberIds: ["alice"] })));
  });

  it("не можна створити домогосподарство з чужим ownerId", async (): Promise<void> => {
    await assertFails(create(withHousehold({ ownerId: "alice" })));
  });

  it("потрібні updatedBy = автор і серверний час", async (): Promise<void> => {
    await assertFails(create(withHousehold({ updatedBy: "alice" })));
    await assertFails(create(withHousehold({ createdAt: past })));
    await assertFails(create(withHousehold({ updatedAt: past })));
  });

  it("не можна додати зайве поле чи пропустити обов'язкове", async (): Promise<void> => {
    await assertFails(create(withHousehold({ role: "admin" })));
    const { name: _, ...withoutName } = newHousehold("bob");
    await assertFails(create({ household: withoutName }));
  });

  it("назва — непорожній рядок до 60 символів", async (): Promise<void> => {
    await assertSucceeds(create(withHousehold({ name: "д".repeat(60) })));
    // Тепер у bob є профіль: решту перевіряємо з порожньої бази.
    await seed({});
    await assertFails(create(withHousehold({ name: "д".repeat(61) })));
    await assertFails(create(withHousehold({ name: "" })));
    await assertFails(create(withHousehold({ name: "   " })));
  });

  it.each(["ABCD234O", "ABCD2341", "ABCDI234", "abcd2345", "ABCD234", "ABCD23456"])(
    "код запрошення %s не відповідає формату (8 символів без 0/O, 1/I)",
    async (inviteCode): Promise<void> => {
      await assertFails(create({ ...withHousehold({ inviteCode }), inviteCode }));
    },
  );

  it("неавтентифікований користувач не створює домогосподарство", async (): Promise<void> => {
    await assertFails(db().doc("households/h2").set(newHousehold("bob")));
  });
});

describe("households: оновлення і видалення", (): void => {
  it("учасник змінює назву", async (): Promise<void> => {
    await assertSucceeds(
      db("alice")
        .doc("households/h1")
        .update({ name: "Квартира", ...stamp("alice") }),
    );
  });

  it("учасник не змінює ownerId, memberIds, inviteCode і createdAt", async (): Promise<void> => {
    const ref = db("alice").doc("households/h1");
    await assertFails(ref.update({ ownerId: "bob", ...stamp("alice") }));
    await assertFails(ref.update({ memberIds: ["alice", "bob"], ...stamp("alice") }));
    await assertFails(ref.update({ inviteCode: "ZZZZ9999", ...stamp("alice") }));
    await assertFails(ref.update({ createdAt: serverTimestamp(), ...stamp("alice") }));
  });

  it("учасник не додає зайве поле і не псує назву", async (): Promise<void> => {
    const ref = db("alice").doc("households/h1");
    await assertFails(ref.update({ role: "admin", ...stamp("alice") }));
    await assertFails(ref.update({ name: 42, ...stamp("alice") }));
    await assertFails(ref.update({ name: "", ...stamp("alice") }));
    await assertFails(ref.update({ name: "д".repeat(61), ...stamp("alice") }));
  });

  it("оновлення без updatedBy = автор і серверного часу заборонене", async (): Promise<void> => {
    const ref = db("alice").doc("households/h1");
    await assertFails(ref.update({ name: "Квартира" }));
    await assertFails(ref.update({ name: "Квартира", ...stamp("bob") }));
  });

  it("чужий користувач не змінює домогосподарство і не додає себе в учасники", async (): Promise<void> => {
    const ref = db("bob").doc("households/h1");
    await assertFails(ref.update({ name: "Моє", ...stamp("bob") }));
    await assertFails(ref.update({ memberIds: arrayUnion("bob"), ...stamp("bob") }));
  });

  it("неавтентифікований користувач не змінює домогосподарство", async (): Promise<void> => {
    await assertFails(db().doc("households/h1").update({ name: "Моє" }));
  });

  it("видалення заборонене навіть учаснику", async (): Promise<void> => {
    await assertFails(db("alice").doc("households/h1").delete());
  });
});

describe("households: приєднання за кодом (ADR-029)", (): void => {
  // Ще h2 з кодом HJKL2345: учасниця carol.
  beforeEach(async (): Promise<void> => {
    await seed({
      ...memberHousehold("alice", "h1"),
      ...memberHousehold("carol", "h2", "HJKL2345"),
      "households/h1/items/i1": { name: "Порошок" },
    });
  });

  it("з правильним кодом додає лише самого користувача разом із його профілем", async (): Promise<void> => {
    await assertFails(db("bob").doc("households/h1/items/i1").get());
    await assertSucceeds(joinHousehold("bob", "h1", { profile: newProfile("bob", "h1", "Тарас") }));
    await assertSucceeds(db("bob").doc("households/h1").get());
    await assertSucceeds(db("bob").doc("users/bob").get());
    await assertSucceeds(db("bob").doc("households/h1/items/i1").get());
  });

  it("знання householdId без коду не пускає: без штампа запрошення чи зі штампом чужого коду", async (): Promise<void> => {
    await assertFails(joinHousehold("bob", "h1", { inviteCode: null }));
    await assertFails(joinHousehold("bob", "h1", { inviteCode: "HJKL2345" }));
    await assertFails(joinHousehold("bob", "h1", { inviteCode: "ZZZZ9999" }));
  });

  it("штамп запрошення має бути від автора і з серверним часом", async (): Promise<void> => {
    await assertFails(joinHousehold("bob", "h1", { invite: stamp("alice") }));
    await assertFails(joinHousehold("bob", "h1", { invite: { ...stamp("bob"), updatedAt: past } }));
    await assertFails(joinHousehold("bob", "h1", { household: joinFields(stamp("alice")) }));
    await assertFails(joinHousehold("bob", "h1", { household: joinFields({ updatedAt: past }) }));
  });

  it("без атомарного профілю чи з профілем іншого домогосподарства — відмова", async (): Promise<void> => {
    await assertFails(joinHousehold("bob", "h1", { profile: null }));
    await assertFails(joinHousehold("bob", "h1", { profile: newProfile("bob", "h2") }));
  });

  it.each([
    { name: "Моє" },
    { ownerId: "bob" },
    { inviteCode: "ZZZZ9999" },
    { createdAt: serverTimestamp() },
  ])("приєднання не змінює інших полів: %o", async (fields): Promise<void> => {
    await assertFails(joinHousehold("bob", "h1", { household: joinFields(fields) }));
  });

  it("не можна замінити чи додати інших учасників", async (): Promise<void> => {
    await assertFails(
      joinHousehold("bob", "h1", { household: joinFields({ memberIds: ["bob", "carol"] }) }),
    );
    await assertFails(
      joinHousehold("bob", "h1", { household: joinFields({ memberIds: ["alice", "carol"] }) }),
    );
    await assertFails(
      joinHousehold("bob", "h1", {
        household: joinFields({ memberIds: ["alice", "bob", "carol"] }),
      }),
    );
  });

  it("учасник не приєднується повторно, а з профілем — до другого домогосподарства (OUT-02)", async (): Promise<void> => {
    await assertFails(joinHousehold("alice", "h1"));
    await assertFails(joinHousehold("alice", "h1", { profile: null }));
    await assertFails(joinHousehold("alice", "h2", { inviteCode: "HJKL2345" }));
  });

  it("неавтентифікований користувач не приєднується", async (): Promise<void> => {
    await assertFails(joinHousehold(undefined, "h1"));
  });
});
