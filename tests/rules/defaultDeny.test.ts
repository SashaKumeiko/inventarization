import { readFileSync } from "node:fs";
import {
  assertFails,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { afterAll, beforeAll, describe, it } from "vitest";

let testEnv: RulesTestEnvironment;

beforeAll(async () => {
  // projectId (GCLOUD_PROJECT) і адресу емулятора (FIRESTORE_EMULATOR_HOST) задає
  // `firebase emulators:exec` у `npm run test:rules` (ADR-017).
  testEnv = await initializeTestEnvironment({
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
});

afterAll(async () => {
  await testEnv.cleanup();
});

describe("правила за замовчуванням: усе заборонено", () => {
  it("неавтентифікований користувач не читає документ", async () => {
    const db = testEnv.unauthenticatedContext().firestore();
    await assertFails(db.doc("households/h1").get());
  });

  it("неавтентифікований користувач не отримує список колекції", async () => {
    const db = testEnv.unauthenticatedContext().firestore();
    await assertFails(db.collection("households").get());
  });

  it("неавтентифікований користувач не пише", async () => {
    const db = testEnv.unauthenticatedContext().firestore();
    await assertFails(db.doc("households/h2").set({ name: "Чужий дім" }));
  });

  it("автентифікований користувач без правил для колекції теж не має доступу", async () => {
    const db = testEnv.authenticatedContext("alice").firestore();
    await assertFails(db.doc("households/h1").get());
  });
});
