import type { HouseholdApi } from "../api/HouseholdApi.ts";
import type { HouseholdMapper } from "../mappers/HouseholdMapper.ts";

/** Перевіряє точне запрошення й атомарно додає самого користувача до домогосподарства. */
export class HouseholdJoiningService {
  private readonly api: Pick<HouseholdApi, "getInvite" | "joinHouseholdBatch">;
  private readonly mapper: Pick<HouseholdMapper, "toInvite">;

  constructor(
    api: Pick<HouseholdApi, "getInvite" | "joinHouseholdBatch">,
    mapper: Pick<HouseholdMapper, "toInvite">,
  ) {
    this.api = api;
    this.mapper = mapper;
  }

  async joinHousehold(uid: string, displayName: string, code: string): Promise<boolean> {
    const raw = await this.api.getInvite(code);
    if (raw === null) {
      return false;
    }

    const invite = this.mapper.toInvite(code, raw);
    await this.api.joinHouseholdBatch(uid, displayName, invite.householdId, code);
    return true;
  }
}
