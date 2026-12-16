import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { arrayUnion, serverTimestamp } from "firebase/firestore";
import { beforeEach, describe, it } from "vitest";
import { db, newHousehold, past, seed, setupTestEnv, stamp } from "./helpers.ts";

setupTestEnv();

// Домогосподарство h1: учасниця alice, bob — чужий.
beforeEach(async () => {
  await seed({
    "households/h1": {
      name: "Дім",
      ownerId: "alice",
      memberIds: ["alice"],
      inviteCode: "ABCD2345",
      createdAt: past,
      updatedAt: past,
      updatedBy: "alice",
    },
  });
});

describe("households: читання", () => {
  it("учасник читає своє домогосподарство", async () => {
    await assertSucceeds(db("alice").doc("households/h1").get());
  });

  it("чужий користувач не читає домогосподарство", async () => {
    await assertFails(db("bob").doc("households/h1").get());
  });

  it("чужий користувач не шукає домогосподарства запитом", async () => {
    await assertFails(
      db("bob").collection("households").where("inviteCode", "==", "ABCD2345").get(),
    );
  });

  it("неавтентифікований користувач не читає домогосподарство", async () => {
    await assertFails(db().doc("households/h1").get());
  });
});

// bob створює нове домогосподарство h2.
const create = (data: object) => db("bob").doc("households/h2").set(data);

describe("households: створення", () => {
  it("користувач створює домогосподарство, де він власник і єдиний учасник", async () => {
    await assertSucceeds(create(newHousehold("bob")));
  });

  it("не можна створити домогосподарство з чужим uid у memberIds", async () => {
    await assertFails(create({ ...newHousehold("bob"), memberIds: ["bob", "alice"] }));
    await assertFails(create({ ...newHousehold("bob"), memberIds: ["alice"] }));
  });

  it("не можна створити домогосподарство з чужим ownerId", async () => {
    await assertFails(create({ ...newHousehold("bob"), ownerId: "alice" }));
  });

  it("потрібні updatedBy = автор і серверний час", async () => {
    await assertFails(create({ ...newHousehold("bob"), updatedBy: "alice" }));
    await assertFails(create({ ...newHousehold("bob"), createdAt: past }));
    await assertFails(create({ ...newHousehold("bob"), updatedAt: past }));
  });

  it("не можна додати зайве поле чи пропустити обов'язкове", async () => {
    await assertFails(create({ ...newHousehold("bob"), role: "admin" }));
    const { inviteCode: _, ...withoutCode } = newHousehold("bob");
    await assertFails(create(withoutCode));
  });

  it("назва — непорожній рядок до 60 символів, код — до 32", async () => {
    await assertSucceeds(create({ ...newHousehold("bob"), name: "д".repeat(60) }));
    await assertFails(create({ ...newHousehold("bob"), name: "д".repeat(61) }));
    await assertFails(create({ ...newHousehold("bob"), name: "" }));
    await assertFails(create({ ...newHousehold("bob"), inviteCode: "A".repeat(33) }));
  });

  it("неавтентифікований користувач не створює домогосподарство", async () => {
    await assertFails(db().doc("households/h2").set(newHousehold("bob")));
  });
});

describe("households: оновлення і видалення", () => {
  it("учасник змінює назву", async () => {
    await assertSucceeds(
      db("alice")
        .doc("households/h1")
        .update({ name: "Квартира", ...stamp("alice") }),
    );
  });

  it("учасник не змінює ownerId, memberIds, inviteCode і createdAt", async () => {
    const ref = db("alice").doc("households/h1");
    await assertFails(ref.update({ ownerId: "bob", ...stamp("alice") }));
    await assertFails(ref.update({ memberIds: ["alice", "bob"], ...stamp("alice") }));
    await assertFails(ref.update({ inviteCode: "ZZZZ9999", ...stamp("alice") }));
    await assertFails(ref.update({ createdAt: serverTimestamp(), ...stamp("alice") }));
  });

  it("учасник не додає зайве поле і не псує назву", async () => {
    const ref = db("alice").doc("households/h1");
    await assertFails(ref.update({ role: "admin", ...stamp("alice") }));
    await assertFails(ref.update({ name: 42, ...stamp("alice") }));
    await assertFails(ref.update({ name: "", ...stamp("alice") }));
    await assertFails(ref.update({ name: "д".repeat(61), ...stamp("alice") }));
  });

  it("оновлення без updatedBy = автор і серверного часу заборонене", async () => {
    const ref = db("alice").doc("households/h1");
    await assertFails(ref.update({ name: "Квартира" }));
    await assertFails(ref.update({ name: "Квартира", ...stamp("bob") }));
  });

  it("чужий користувач не змінює домогосподарство і не додає себе в учасники", async () => {
    const ref = db("bob").doc("households/h1");
    await assertFails(ref.update({ name: "Моє", ...stamp("bob") }));
    await assertFails(ref.update({ memberIds: arrayUnion("bob"), ...stamp("bob") }));
  });

  it("неавтентифікований користувач не змінює домогосподарство", async () => {
    await assertFails(db().doc("households/h1").update({ name: "Моє" }));
  });

  it("видалення заборонене навіть учаснику", async () => {
    await assertFails(db("alice").doc("households/h1").delete());
  });
});
