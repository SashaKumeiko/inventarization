import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { beforeEach, describe, it } from "vitest";
import {
  createUserProfileData,
  db,
  household,
  past,
  profile,
  seed,
  setupTestEnv,
  stamp,
} from "./helpers.ts";

setupTestEnv();

// alice — учасниця h1 і ha2 (друге — лише щоб перевірити незмінний householdId), має профіль
// з h1; bob — учасник hb без профілю (як після приєднання до batch, HOUSE-03).
beforeEach(async () => {
  await seed({
    "households/h1": household("alice"),
    "households/ha2": household("alice", "HJKL2345"),
    "households/hb": household("bob", "MNPQ2345"),
    "users/alice": profile("alice", "h1"),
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
    await assertSucceeds(db("bob").doc("users/bob").set(createUserProfileData("bob", "hb")));
  });

  it("користувач змінює своє ім'я", async () => {
    await assertSucceeds(
      db("alice")
        .doc("users/alice")
        .update({ displayName: "Олена", ...stamp("alice") }),
    );
  });

  it("householdId не можна встановити на чуже чи неіснуюче домогосподарство", async () => {
    await assertFails(db("bob").doc("users/bob").set(createUserProfileData("bob", "h1")));
    await assertFails(db("bob").doc("users/bob").set(createUserProfileData("bob", "missing")));
  });

  it("householdId не змінюється, навіть на домогосподарство, де користувач учасник (OUT-02)", async () => {
    const ref = db("alice").doc("users/alice");
    await assertFails(ref.update({ householdId: "ha2", ...stamp("alice") }));
    await assertFails(ref.update({ householdId: "hb", ...stamp("alice") }));
    await assertFails(ref.set(createUserProfileData("alice", "ha2")));
  });

  it("чужий користувач не пише профіль іншого", async () => {
    await assertFails(db("bob").doc("users/alice").set(createUserProfileData("bob", "hb")));
    await assertFails(
      db("bob")
        .doc("users/alice")
        .update({ displayName: "Хтось", ...stamp("bob") }),
    );
  });

  it("неавтентифікований користувач не пише профіль", async () => {
    await assertFails(db().doc("users/bob").set(createUserProfileData("bob", "hb")));
    await assertFails(db().doc("users/alice").update({ displayName: "Хтось" }));
  });

  it("профіль без серверного часу, з порожнім чи задовгим ім'ям або зайвим полем заборонений", async () => {
    const ref = db("bob").doc("users/bob");
    await assertFails(ref.set({ ...createUserProfileData("bob", "hb"), updatedAt: past }));
    await assertFails(ref.set({ ...createUserProfileData("bob", "hb"), displayName: "" }));
    await assertFails(ref.set({ ...createUserProfileData("bob", "hb"), displayName: "   " }));
    await assertFails(
      ref.set({ ...createUserProfileData("bob", "hb"), displayName: "я".repeat(41) }),
    );
    await assertFails(ref.set({ ...createUserProfileData("bob", "hb"), role: "admin" }));
    await assertSucceeds(
      ref.set({ ...createUserProfileData("bob", "hb"), displayName: "я".repeat(40) }),
    );
  });

  it("видалення профілю заборонене", async () => {
    await assertFails(db("alice").doc("users/alice").delete());
  });
});
