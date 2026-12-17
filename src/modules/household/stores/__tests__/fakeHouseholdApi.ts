import { vi } from "vitest";
import type { Public } from "../../../../shared/types/public.ts";
import type { HouseholdApi } from "../../api/HouseholdApi.ts";
import { HouseholdCreationService } from "../../services/HouseholdCreationService.ts";
import { HouseholdJoiningService } from "../../services/HouseholdJoiningService.ts";
import { HouseholdMapper } from "../../mappers/HouseholdMapper.ts";
import { HouseholdStore } from "../HouseholdStore.ts";

type ProfileListener = (raw: unknown) => void;
type HouseholdListener = (raw: unknown) => void;

/** Creates the real store over a fake api and lets tests drive its snapshot listeners. */
export function createTestHouseholdStore(inviteMapper?: Pick<HouseholdMapper, "toInvite">): {
  api: Public<HouseholdApi>;
  store: HouseholdStore;
  notifyProfile: (raw: unknown) => void;
  notifyHousehold: (raw: unknown) => void;
  unsubscribeProfile: () => void;
  unsubscribeHousehold: () => void;
} {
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
    getInvite: vi.fn<HouseholdApi["getInvite"]>().mockResolvedValue(null),
    joinHouseholdBatch: vi.fn<HouseholdApi["joinHouseholdBatch"]>().mockResolvedValue(undefined),
  };
  const mapper = new HouseholdMapper();
  const store = new HouseholdStore(
    api,
    mapper,
    new HouseholdCreationService(api),
    new HouseholdJoiningService(api, inviteMapper ?? mapper),
  );

  return {
    api,
    store,
    notifyProfile: (raw: unknown): void => {
      onProfile?.(raw);
    },
    notifyHousehold: (raw: unknown): void => {
      onHousehold?.(raw);
    },
    unsubscribeProfile,
    unsubscribeHousehold,
  };
}
