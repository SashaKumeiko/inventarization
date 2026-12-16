import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { beforeEach, describe, it } from "vitest";
import { db, newHousehold, past, seed, setupTestEnv, stamp } from "./helpers.ts";

setupTestEnv();

const household = (uid: string) => ({
  ...newHousehold(uid),
  createdAt: past,
  updatedAt: past,
});

const profile = (uid: string, householdId: string) => ({
  displayName: "Оля",
  householdId,
  ...stamp(uid),
});

// alice — учасниця h1 і має профіль; bob — учасник hb без профілю.
beforeEach(async () => {
  await seed({
    "households/h1": household("alice"),
    "households/hb": household("bob"),
    "users/alice": { ...profile("alice", "h1"), updatedAt: past },
  });
});

describe("users: читання", () => {
  it("користувач читає свій профіль", async () => {
    await assertSucceeds(db("alice").doc("users/alice").get());
  });

  it("чужий користувач не читає профіль іншого", async () => {
    await assertFails(db("bob").doc("users/alice").get());
  });

  it("неавтентифікований користувач не читає профіль", async () => {
    await assertFails(db().doc("users/alice").get());
  });
});

describe("users: запис", () => {
  it("користувач створює профіль з домогосподарством, де він учасник", async () => {
    await assertSucceeds(db("bob").doc("users/bob").set(profile("bob", "hb")));
  });

  it("користувач змінює своє ім'я", async () => {
    await assertSucceeds(
      db("alice")
        .doc("users/alice")
        .update({ displayName: "Олена", ...stamp("alice") }),
    );
  });

  it("householdId не можна встановити на чуже чи неіснуюче домогосподарство", async () => {
    await assertFails(db("bob").doc("users/bob").set(profile("bob", "h1")));
    await assertFails(db("bob").doc("users/bob").set(profile("bob", "missing")));
    await assertFails(
      db("alice")
        .doc("users/alice")
        .update({ householdId: "hb", ...stamp("alice") }),
    );
  });

  it("чужий користувач не пише профіль іншого", async () => {
    await assertFails(db("bob").doc("users/alice").set(profile("bob", "hb")));
    await assertFails(
      db("bob")
        .doc("users/alice")
        .update({ displayName: "Хтось", ...stamp("bob") }),
    );
  });

  it("неавтентифікований користувач не пише профіль", async () => {
    await assertFails(db().doc("users/bob").set(profile("bob", "hb")));
    await assertFails(db().doc("users/alice").update({ displayName: "Хтось" }));
  });

  it("профіль без серверного часу, з порожнім чи задовгим ім'ям або зайвим полем заборонений", async () => {
    const ref = db("bob").doc("users/bob");
    await assertFails(ref.set({ ...profile("bob", "hb"), updatedAt: past }));
    await assertFails(ref.set({ ...profile("bob", "hb"), displayName: "" }));
    await assertFails(ref.set({ ...profile("bob", "hb"), displayName: "я".repeat(41) }));
    await assertFails(ref.set({ ...profile("bob", "hb"), role: "admin" }));
    await assertSucceeds(ref.set({ ...profile("bob", "hb"), displayName: "я".repeat(40) }));
  });

  it("видалення профілю заборонене", async () => {
    await assertFails(db("alice").doc("users/alice").delete());
  });
});

describe("створення домогосподарства і профілю одним batch (HOUSE-02)", () => {
  it("новий користувач створює домогосподарство й профіль з посиланням на нього", async () => {
    const carol = db("carol");
    const batch = carol.batch();
    batch.set(carol.doc("households/hc"), newHousehold("carol"));
    batch.set(carol.doc("users/carol"), profile("carol", "hc"));
    await assertSucceeds(batch.commit());
  });

  it("batch з профілем на чуже домогосподарство відхиляється цілком", async () => {
    const carol = db("carol");
    const batch = carol.batch();
    batch.set(carol.doc("households/hc"), newHousehold("carol"));
    batch.set(carol.doc("users/carol"), profile("carol", "h1"));
    await assertFails(batch.commit());
  });
});
