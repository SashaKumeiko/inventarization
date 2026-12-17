import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { beforeEach, describe, it } from "vitest";
import { db, household, newInvite, past, profile, seed, setupTestEnv } from "./helpers.ts";

setupTestEnv();
const inviteRef = (uid: string, code: string) => db(uid).doc(`invites/${code}`);

// Домогосподарство h1 з кодом ABCD2345 і запрошенням: учасниця alice; bob — чужий без профілю.
// Створення запрошення разом з домогосподарством — tests/rules/households.test.ts.
beforeEach(async () => {
  await seed({
    "households/h1": household("alice"),
    "invites/ABCD2345": { ...newInvite("alice", "h1"), updatedAt: past },
    "users/alice": profile("alice", "h1"),
  });
});

describe("invites (ADR-029)", () => {
  it("читається лише запрошення за відомим точним кодом; список запрошень закритий", async () => {
    await assertSucceeds(db("bob").doc("invites/ABCD2345").get());
    await assertSucceeds(db("alice").doc("invites/ABCD2345").get());
    await assertFails(db("bob").doc("invites/ABCD234O").get());
    await assertFails(db("bob").collection("invites").get());
    await assertFails(db("bob").collection("invites").where("householdId", "==", "h1").get());
    await assertFails(db().doc("invites/ABCD2345").get());
  });

  it("окремо від нового домогосподарства запрошення не створити ні учаснику, ні чужому", async () => {
    await assertFails(db("alice").doc("invites/ZZZZ9999").set(newInvite("alice", "h1")));
    await assertFails(db("bob").doc("invites/ZZZZ9999").set(newInvite("bob", "h1")));
    await assertFails(db("bob").doc("invites/ZZZZ9999").set(newInvite("bob", "missing")));
  });

  it("зайняте запрошення не перезаписати, не змінити й не видалити", async () => {
    await assertFails(inviteRef("bob", "ABCD2345").set(newInvite("bob", "h1")));
    await assertFails(inviteRef("alice", "ABCD2345").update({ householdId: "h2" }));
    await assertFails(inviteRef("alice", "ABCD2345").delete());
  });
});
