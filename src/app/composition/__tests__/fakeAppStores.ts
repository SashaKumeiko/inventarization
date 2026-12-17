import { type AuthApi, AuthMapper, AuthStore } from "../../../modules/auth/composition.ts";
import {
  HouseholdCreationService,
  HouseholdJoiningService,
  HouseholdMapper,
  HouseholdStore,
} from "../../../modules/household/composition.ts";
import type { HouseholdApi } from "../../../modules/household/composition.ts";
import type { Public } from "../../../shared/types/public.ts";
import { UpdateStore } from "../../pwa/composition.ts";
import type { AppStores } from "../appStores.ts";

// oxlint-disable-next-line no-restricted-imports -- Raw fixtures need Firestore Timestamp for the real schemas.
import { Timestamp } from "firebase/firestore";

type AuthChange = Parameters<Parameters<AuthApi["subscribe"]>[0]>[0];

export interface FakeAppStores {
  stores: AppStores;
  /** Стан входу так, як його повідомила б підписка Firebase; до першого виклику — `loading`. */
  setSignedIn: (signedIn: boolean) => void;
  /** Нова версія чекає, як після події vite-plugin-pwa `onNeedRefresh`. */
  announceUpdate: () => void;
}

/**
 * Запущені stores застосунку над підміненими api без Firebase і service worker (ADR-028). Стан
 * тест задає не напряму, а так, як його повідомили б api: `setSignedIn`, `announceUpdate`.
 * `signOut` замінює вихід в api (за замовчуванням — успіх і `signedOut` через підписку).
 */
export function createFakeAppStores(
  options: { signOut?: () => Promise<void>; hasHousehold?: boolean } = {},
): FakeAppStores {
  let onAuthChange: ((user: AuthChange) => void) | undefined;
  let onNeedRefresh: (() => void) | undefined;
  let onProfileChange: ((raw: unknown) => void) | undefined;
  let onHouseholdChange: ((raw: unknown) => void) | undefined;
  const householdId = "h1";
  const timestamp = Timestamp.fromDate(new Date("2026-12-17T00:00:00Z"));
  const profileDocument = {
    displayName: "Оля",
    householdId,
    updatedAt: timestamp,
    updatedBy: "u1",
  };
  const householdDocument = {
    name: "Наш дім",
    ownerId: "u1",
    memberIds: ["u1"],
    inviteCode: "ABCD2345",
    createdAt: timestamp,
    updatedAt: timestamp,
    updatedBy: "u1",
  };
  const householdApi: Public<HouseholdApi> = {
    subscribeProfile: (_uid, onChange) => {
      onProfileChange = onChange;
      onChange(options.hasHousehold === false ? null : profileDocument);
      return () => {};
    },
    subscribeHousehold: (_id, onChange) => {
      onHouseholdChange = onChange;
      onChange(householdDocument);
      return () => {};
    },
    createHouseholdBatch: async (_uid, displayName, name, inviteCode) => {
      onProfileChange?.({
        displayName,
        householdId,
        updatedAt: timestamp,
        updatedBy: "u1",
      });
      onHouseholdChange?.({
        name,
        ownerId: "u1",
        memberIds: ["u1"],
        inviteCode,
        createdAt: timestamp,
        updatedAt: timestamp,
        updatedBy: "u1",
      });
    },
    getInvite: async () => null,
    joinHouseholdBatch: async () => {},
  };
  const householdMapper = new HouseholdMapper();
  const setSignedIn = (signedIn: boolean) => {
    onAuthChange?.(signedIn ? { uid: "u1", email: null, displayName: "Оля" } : null);
    if (signedIn) {
      stores.household.start("u1");
    } else {
      stores.household.reset();
    }
  };
  const stores: AppStores = {
    auth: new AuthStore(
      {
        subscribe: (onChange) => {
          onAuthChange = onChange;
          return () => {};
        },
        signInWithGoogle: () => new Promise(() => {}),
        completeRedirect: () => Promise.resolve(),
        signOut:
          options.signOut ??
          (async () => {
            setSignedIn(false);
          }),
      },
      new AuthMapper(),
    ),
    household: new HouseholdStore(
      householdApi,
      householdMapper,
      new HouseholdCreationService(householdApi),
      new HouseholdJoiningService(householdApi, householdMapper),
    ),
    update: new UpdateStore({
      register: (callback) => {
        onNeedRefresh = callback;
        return { activateUpdate: () => new Promise(() => {}) };
      },
    }),
  };
  stores.auth.start();
  stores.update.register();
  return { stores, setSignedIn, announceUpdate: () => onNeedRefresh?.() };
}
