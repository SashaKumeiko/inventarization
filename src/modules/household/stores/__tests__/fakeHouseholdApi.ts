import { vi, type Mock } from "vitest";
import type { Public } from "../../../../shared/types/public.ts";
import type { HouseholdApi } from "../../api/HouseholdApi.ts";
import { HouseholdCreationService } from "../../services/HouseholdCreationService.ts";
import { HouseholdJoiningService } from "../../services/HouseholdJoiningService.ts";
import { HouseholdMapper } from "../../mappers/HouseholdMapper.ts";
import type { RawDocument } from "../../types/rawDocument.ts";
import { HouseholdStore } from "../HouseholdStore.ts";

type Listener = (snapshot: RawDocument) => void;
type ErrorListener = (error: unknown) => void;

/** Метадані знімка; за замовчуванням — підтверджений сервером документ. */
export type SnapshotMetadata = Partial<Omit<RawDocument, "raw">>;

function snapshot(raw: unknown, metadata: SnapshotMetadata = {}): RawDocument {
  return { raw, fromCache: false, hasPendingWrites: false, ...metadata };
}

// Документи для тестів viewmodels: вони не імпортують mappers/ (і Timestamp) напряму.
export {
  householdDocument,
  inviteDocument,
  profileDocument,
} from "../../mappers/__tests__/documents.ts";

/** Створює справжній store над підміненим api; тест сам повідомляє знімки підписок. */
export function createTestHouseholdStore(): {
  api: Public<HouseholdApi>;
  store: HouseholdStore;
  notifyProfile: (raw: unknown, metadata?: SnapshotMetadata) => void;
  notifyHousehold: (raw: unknown, metadata?: SnapshotMetadata) => void;
  failProfile: (error: unknown) => void;
  failHousehold: (error: unknown) => void;
  unsubscribeProfile: Mock<() => void>;
  unsubscribeHousehold: Mock<() => void>;
} {
  let onProfile: Listener | undefined;
  let onProfileError: ErrorListener | undefined;
  let onHousehold: Listener | undefined;
  let onHouseholdError: ErrorListener | undefined;
  const unsubscribeProfile = vi.fn<() => void>();
  const unsubscribeHousehold = vi.fn<() => void>();
  const api: Public<HouseholdApi> = {
    subscribeProfile: vi.fn<HouseholdApi["subscribeProfile"]>(
      (_uid, onChange, onError): Mock<() => void> => {
        onProfile = onChange;
        onProfileError = onError;
        return unsubscribeProfile;
      },
    ),
    subscribeHousehold: vi.fn<HouseholdApi["subscribeHousehold"]>(
      (_id, onChange, onError): Mock<() => void> => {
        onHousehold = onChange;
        onHouseholdError = onError;
        return unsubscribeHousehold;
      },
    ),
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
    new HouseholdJoiningService(api, mapper),
  );
  return {
    api,
    store,
    notifyProfile: (raw, metadata): void => onProfile?.(snapshot(raw, metadata)),
    notifyHousehold: (raw, metadata): void => onHousehold?.(snapshot(raw, metadata)),
    failProfile: (error): void => onProfileError?.(error),
    failHousehold: (error): void => onHouseholdError?.(error),
    unsubscribeProfile,
    unsubscribeHousehold,
  };
}
