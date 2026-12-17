import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { arrayUnion, serverTimestamp } from "firebase/firestore";
import { beforeEach, describe, it } from "vitest";
import {
  createHousehold,
  db,
  household,
  newHousehold,
  newInvite,
  createUserProfileData,
  past,
  profile,
  seed,
  setupTestEnv,
  stamp,
} from "./helpers.ts";

setupTestEnv();

// Домогосподарство h1 з кодом ABCD2345: учасниця alice з профілем і запрошенням; bob — чужий
// без профілю.
beforeEach(async () => {
  await seed({
    "households/h1": household("alice"),
    "invites/ABCD2345": { ...newInvite("alice", "h1"), updatedAt: past },
    "users/alice": profile("alice", "h1"),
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

// bob створює нове домогосподарство h2 одним batch із запрошенням і профілем (ADR-029).
const create = (docs?: Parameters<typeof createHousehold>[2]) => createHousehold("bob", "h2", docs);
const withHousehold = (fields: object) => ({ household: { ...newHousehold("bob"), ...fields } });
// Mirrors the allowed membership update plus the joining user's profile in one atomic batch.
const commitJoinBatch = (
  uid: string,
  householdId: string,
  displayName = "Оля",
  includeProfile = true,
): Promise<void> => {
  const client = db(uid);
  const batch = client.batch();
  batch.update(client.doc(`households/${householdId}`), {
    memberIds: arrayUnion(uid),
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  });
  if (includeProfile) {
    batch.set(client.doc(`users/${uid}`), createUserProfileData(uid, householdId, displayName));
  }
  return batch.commit();
};

describe("households: створення", () => {
  it("користувач без профілю створює домогосподарство, запрошення й профіль одним batch", async () => {
    await assertSucceeds(create());
  });

  it("домогосподарство без запрошення чи профілю в тому ж batch не створюється", async () => {
    await assertFails(db("bob").doc("households/h2").set(newHousehold("bob")));
    await assertFails(create({ invite: null }));
    await assertFails(create({ profile: null }));
  });

  it("запрошення й профіль мають вести саме до нового домогосподарства", async () => {
    await assertFails(create({ invite: newInvite("bob", "h1") }));
    await assertFails(create({ profile: createUserProfileData("bob", "h1") }));
    // Запрошення не за кодом домогосподарства.
    await assertFails(create({ inviteCode: "ZZZZ9999" }));
  });

  it("користувач з профілем не створює друге домогосподарство (OUT-02)", async () => {
    await assertFails(createHousehold("alice", "h2"));
    await assertFails(
      createHousehold("alice", "h2", { household: newHousehold("alice"), profile: null }),
    );
  });

  it("зайнятий код запрошення — відмова всього batch", async () => {
    await assertFails(
      create({ ...withHousehold({ inviteCode: "ABCD2345" }), inviteCode: "ABCD2345" }),
    );
  });

  it("не можна створити домогосподарство з чужим uid у memberIds", async () => {
    await assertFails(create(withHousehold({ memberIds: ["bob", "alice"] })));
    await assertFails(create(withHousehold({ memberIds: ["alice"] })));
  });

  it("не можна створити домогосподарство з чужим ownerId", async () => {
    await assertFails(create(withHousehold({ ownerId: "alice" })));
  });

  it("потрібні updatedBy = автор і серверний час", async () => {
    await assertFails(create(withHousehold({ updatedBy: "alice" })));
    await assertFails(create(withHousehold({ createdAt: past })));
    await assertFails(create(withHousehold({ updatedAt: past })));
  });

  it("не можна додати зайве поле чи пропустити обов'язкове", async () => {
    await assertFails(create(withHousehold({ role: "admin" })));
    const { name: _, ...withoutName } = newHousehold("bob");
    await assertFails(create({ household: withoutName }));
  });

  it("назва — непорожній рядок до 60 символів", async () => {
    await assertSucceeds(create(withHousehold({ name: "д".repeat(60) })));
    // Тепер у bob є профіль: решту перевіряємо з порожньої бази.
    await seed({});
    await assertFails(create(withHousehold({ name: "д".repeat(61) })));
    await assertFails(create(withHousehold({ name: "" })));
    await assertFails(create(withHousehold({ name: "   " })));
  });

  it.each(["ABCD234O", "ABCD2341", "ABCDI234", "abcd2345", "ABCD234", "ABCD23456"])(
    "код запрошення %s не відповідає формату (8 символів без 0/O, 1/I)",
    async (inviteCode) => {
      await assertFails(create({ ...withHousehold({ inviteCode }), inviteCode }));
    },
  );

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

  it("приєднання за запрошенням додає лише самого користувача разом із його профілем", async () => {
    await assertSucceeds(commitJoinBatch("bob", "h1", "Тарас"));
    await assertSucceeds(db("bob").doc("households/h1").get());
    await assertSucceeds(db("bob").doc("users/bob").get());
  });

  it("не приєднує без атомарного профілю і не дозволяє додати зайвого учасника", async () => {
    await assertFails(commitJoinBatch("bob", "h1", "Тарас", false));
    const client = db("bob");
    const batch = client.batch();
    batch.update(client.doc("households/h1"), {
      memberIds: ["alice", "bob", "carol"],
      updatedAt: serverTimestamp(),
      updatedBy: "bob",
    });
    batch.set(client.doc("users/bob"), createUserProfileData("bob", "h1"));
    await assertFails(batch.commit());
  });

  it("учасник з профілем не може приєднатися до другого домогосподарства (OUT-02)", async () => {
    await seed({
      "households/h1": household("alice"),
      "invites/ABCD2345": { ...newInvite("alice", "h1"), updatedAt: past },
      "users/alice": profile("alice", "h1"),
      "households/h2": household("carol", "HJKL2345"),
      "invites/HJKL2345": { ...newInvite("carol", "h2"), updatedAt: past },
      "users/carol": profile("carol", "h2"),
    });
    await assertFails(commitJoinBatch("alice", "h2"));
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
