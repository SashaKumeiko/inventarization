import { describe, expect, it } from "vitest";
import type { Household } from "../../../../shared/entities/household.ts";
import type { Invite } from "../../../../shared/entities/invite.ts";
import type { UserProfile } from "../../../../shared/entities/userProfile.ts";
import { HouseholdMapper } from "../HouseholdMapper.ts";
import { householdDocument, inviteDocument, profileDocument } from "./documents.ts";

describe("HouseholdMapper", (): void => {
  const mapper = new HouseholdMapper();

  it("декодує профіль і відкидає службові поля", (): void => {
    expect(mapper.toProfile("u1", profileDocument)).toEqual({
      uid: "u1",
      displayName: "Оля",
      householdId: "h1",
    });
  });

  it("декодує домогосподарство й додає id документа", (): void => {
    expect(mapper.toHousehold("h1", householdDocument)).toMatchObject({
      id: "h1",
      name: "Наш дім",
      ownerId: "u1",
      memberIds: ["u1"],
      inviteCode: "ABCD2345",
      createdAt: new Date("2026-12-17T00:00:00Z"),
    });
  });

  it("декодує запрошення й лишає лише householdId", (): void => {
    expect(mapper.toInvite("ABCD2345", inviteDocument)).toEqual({ householdId: "h1" });
  });

  it("пошкоджені документи дають адресу й помилкове поле", (): void => {
    expect((): UserProfile =>
      mapper.toProfile("u1", { ...profileDocument, householdId: 7 }),
    ).toThrow(/users\/u1.*householdId/);
    expect((): Household =>
      mapper.toHousehold("h1", { ...householdDocument, memberIds: null }),
    ).toThrow(/households\/h1.*memberIds/);
    expect((): Invite => mapper.toInvite("ABCD2345", { householdId: 7 })).toThrow(
      /invites\/ABCD2345.*householdId/,
    );
  });
});
