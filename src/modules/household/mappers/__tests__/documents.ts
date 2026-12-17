import { Timestamp } from "firebase/firestore";
import type { HouseholdDto } from "../../../../shared/dto/household.ts";
import type { InviteDto } from "../../../../shared/dto/invite.ts";
import type { UserProfileDto } from "../../../../shared/dto/userProfile.ts";

const timestamp = Timestamp.fromDate(new Date("2026-12-17T00:00:00Z"));

export const profileDocument: UserProfileDto = {
  displayName: "Оля",
  householdId: "h1",
  updatedAt: timestamp,
  updatedBy: "u1",
};

export const householdDocument: HouseholdDto = {
  name: "Наш дім",
  ownerId: "u1",
  memberIds: ["u1"],
  inviteCode: "ABCD2345",
  createdAt: timestamp,
  updatedAt: timestamp,
  updatedBy: "u1",
};

export const inviteDocument: InviteDto = {
  householdId: "h1",
  updatedAt: timestamp,
  updatedBy: "u1",
};
