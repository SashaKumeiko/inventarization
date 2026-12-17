import type { HouseholdApi } from "../api/HouseholdApi.ts";
import { createInviteCode } from "../utils/inviteCode.ts";

/** Бізнес-дія створення домогосподарства: код і атомарний запис документів. */
export class HouseholdCreationService {
  private readonly api: Pick<HouseholdApi, "createHouseholdBatch">;

  constructor(api: Pick<HouseholdApi, "createHouseholdBatch">) {
    this.api = api;
  }

  createHousehold(uid: string, displayName: string, name: string): Promise<void> {
    return this.api.createHouseholdBatch(uid, displayName, name, createInviteCode());
  }
}
