import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { beforeEach, describe, it } from "vitest";
import { arrayUnion } from "firebase/firestore";
import {
  newProfile,
  db,
  joinHousehold,
  memberHousehold,
  newInvite,
  seed,
  setupTestEnv,
  stamp,
} from "./helpers.ts";

setupTestEnv();
const inviteRef = (uid: string, code: string): ReturnType<ReturnType<typeof db>["doc"]> =>
  db(uid).doc(`invites/${code}`);

// Домогосподарство h1 з кодом ABCD2345 і запрошенням: учасниця alice; bob — чужий без профілю.
// Створення запрошення разом з домогосподарством — tests/rules/households.test.ts.
beforeEach(async (): Promise<void> => {
  await seed({
    ...memberHousehold("alice", "h1"),
  });
});

describe("invites (ADR-029)", (): void => {
  it("читається лише запрошення за відомим точним кодом; список запрошень закритий", async (): Promise<void> => {
    await assertSucceeds(db("bob").doc("invites/ABCD2345").get());
    await assertSucceeds(db("alice").doc("invites/ABCD2345").get());
    await assertFails(db("bob").doc("invites/ABCD234O").get());
    await assertFails(db("bob").collection("invites").get());
    await assertFails(db("bob").collection("invites").where("householdId", "==", "h1").get());
    await assertFails(db().doc("invites/ABCD2345").get());
  });

  it("окремо від нового домогосподарства запрошення не створити ні учаснику, ні чужому", async (): Promise<void> => {
    await assertFails(db("alice").doc("invites/ZZZZ9999").set(newInvite("alice", "h1")));
    await assertFails(db("bob").doc("invites/ZZZZ9999").set(newInvite("bob", "h1")));
    await assertFails(db("bob").doc("invites/ZZZZ9999").set(newInvite("bob", "missing")));
  });

  it("зайняте запрошення не перезаписати, не змінити й не видалити", async (): Promise<void> => {
    await assertFails(inviteRef("bob", "ABCD2345").set(newInvite("bob", "h1")));
    await assertFails(inviteRef("alice", "ABCD2345").update({ householdId: "h2" }));
    await assertFails(inviteRef("alice", "ABCD2345").delete());
  });
});

describe("invites: штамп приєднання (ADR-029)", (): void => {
  it("окремо від приєднання штамп не поставити ні чужому, ні учаснику", async (): Promise<void> => {
    await assertFails(inviteRef("bob", "ABCD2345").update(stamp("bob")));
    await assertFails(inviteRef("alice", "ABCD2345").update(stamp("alice")));
  });

  it("штамп на запрошенні домогосподарства, до якого batch не приєднує, — відмова", async (): Promise<void> => {
    await seed({
      ...memberHousehold("alice", "h1"),
      ...memberHousehold("carol", "h2", "HJKL2345"),
    });
    const client = db("bob");
    const batch = client.batch();
    batch.update(client.doc("households/h2"), { memberIds: arrayUnion("bob"), ...stamp("bob") });
    batch.update(client.doc("invites/HJKL2345"), stamp("bob"));
    batch.update(client.doc("invites/ABCD2345"), stamp("bob"));
    batch.set(client.doc("users/bob"), newProfile("bob", "h2"));
    await assertFails(batch.commit());
  });

  it("штамп не змінює householdId і не додає полів навіть під час приєднання", async (): Promise<void> => {
    await assertFails(
      joinHousehold("bob", "h1", { invite: { ...stamp("bob"), householdId: "h2" } }),
    );
    await assertFails(joinHousehold("bob", "h1", { invite: { ...stamp("bob"), role: "admin" } }));
  });

  it("видалення заборонене навіть щойно приєднаному учаснику", async (): Promise<void> => {
    await assertSucceeds(joinHousehold("bob", "h1"));
    await assertFails(inviteRef("bob", "ABCD2345").delete());
  });
});
