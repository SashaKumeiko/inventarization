import { vi } from "vitest";
import type { Public } from "../../../../shared/types/public.ts";
import type { HouseholdApi } from "../../api/HouseholdApi.ts";
import { HouseholdCreationService } from "../../services/HouseholdCreationService.ts";
import { HouseholdMapper } from "../../mappers/HouseholdMapper.ts";
import { HouseholdStore } from "../HouseholdStore.ts";

type ProfileListener = (raw: unknown) => void;
type HouseholdListener = (raw: unknown) => void;

export function createTestHouseholdStore() {
  let onProfile: ProfileListener | undefined;
  let onHousehold: HouseholdListener | undefined;
  const unsubscribeProfile = vi.fn<() => void>();
  const unsubscribeHousehold = vi.fn<() => void>();
  const api: Public<HouseholdApi> = {
    subscribeProfile: (_uid, onChange) => {
      onProfile = onChange;
      return unsubscribeProfile;
    },
    subscribeHousehold: (_id, onChange) => {
      onHousehold = onChange;
      return unsubscribeHousehold;
    },
    createHouseholdBatch: vi
      .fn<HouseholdApi["createHouseholdBatch"]>()
      .mockResolvedValue(undefined),
  };
  const store = new HouseholdStore(api, new HouseholdMapper(), new HouseholdCreationService(api));

  return {
    api,
    store,
    notifyProfile: (raw: unknown) => onProfile?.(raw),
    notifyHousehold: (raw: unknown) => onHousehold?.(raw),
    unsubscribeProfile,
    unsubscribeHousehold,
  };
}
