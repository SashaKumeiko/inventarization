import { assertFails } from "@firebase/rules-unit-testing";
import { describe, it } from "vitest";
import { db, setupTestEnv } from "./helpers.ts";

setupTestEnv();

// Колекції з правилами (households, users, items) перевіряють власні файли тестів.
describe("правила за замовчуванням: усе заборонено", (): void => {
  it("неавтентифікований користувач не читає документ", async (): Promise<void> => {
    await assertFails(db().doc("unknown/doc1").get());
  });

  it("неавтентифікований користувач не отримує список колекції", async (): Promise<void> => {
    await assertFails(db().collection("unknown").get());
  });

  it("неавтентифікований користувач не пише", async (): Promise<void> => {
    await assertFails(db().doc("unknown/doc2").set({ name: "Щось" }));
  });

  it("автентифікований користувач без правил для колекції теж не має доступу", async (): Promise<void> => {
    await assertFails(db("alice").doc("unknown/doc1").get());
  });
});
