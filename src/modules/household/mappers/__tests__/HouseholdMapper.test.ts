import { describe, expect, it } from "vitest";
import { HouseholdMapper } from "../HouseholdMapper.ts";
import { householdDocument, profileDocument } from "./documents.ts";

describe("HouseholdMapper", () => {
  const mapper = new HouseholdMapper();

  it("декодує профіль і відкидає службові поля", () => {
    expect(mapper.toProfile("u1", profileDocument)).toEqual({
      uid: "u1",
      displayName: "Оля",
      householdId: "h1",
    });
  });

  it("декодує домогосподарство й додає id документа", () => {
    expect(mapper.toHousehold("h1", householdDocument)).toMatchObject({
      id: "h1",
      name: "Наш дім",
      ownerId: "u1",
      memberIds: ["u1"],
      inviteCode: "ABCD2345",
      createdAt: new Date("2026-12-17T00:00:00Z"),
    });
  });

  it("пошкоджені документи дають адресу й помилкове поле", () => {
    expect(() => mapper.toProfile("u1", { ...profileDocument, householdId: 7 })).toThrow(
      /users\/u1.*householdId/,
    );
    expect(() => mapper.toHousehold("h1", { ...householdDocument, memberIds: null })).toThrow(
      /households\/h1.*memberIds/,
    );
  });
});
