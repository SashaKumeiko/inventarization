import {
  PharmacyStore,
  PharmacyMapper,
  PharmacyListSettingsStore,
} from "../../../modules/pharmacy/composition.ts";
import {
  GroceriesStore,
  GroceriesMapper,
  GroceriesListSettingsStore,
} from "../../../modules/groceries/composition.ts";
import { type AuthApi, AuthMapper, AuthStore } from "../../../modules/auth/composition.ts";
import {
  BelongingMapper,
  BelongingsListSettingsStore,
  BelongingsStore,
} from "../../../modules/belongings/composition.ts";
import {
  type CatalogApi,
  CatalogMapper,
  CatalogStore,
} from "../../../modules/catalog/composition.ts";
import {
  ChemicalMapper,
  ChemicalsStore,
  ListSettingsStore,
} from "../../../modules/chemicals/composition.ts";
import {
  HouseholdCreationService,
  HouseholdJoiningService,
  HouseholdMapper,
  HouseholdStore,
  InviteShareStore,
} from "../../../modules/household/composition.ts";
import type { HouseholdApi } from "../../../modules/household/composition.ts";
import {
  ShoppingListSettingsStore,
  ShoppingMapper,
  ShoppingStore,
} from "../../../modules/shopping/composition.ts";
import {
  TripListSettingsStore,
  TripRoadSettingsStore,
  TripMapper,
  TripSelectionStore,
  TripStore,
} from "../../../modules/trip/composition.ts";
import { InventoryColumnsStore } from "../../../shared/inventory/index.ts";
import type { Public } from "../../../shared/types/public.ts";
import { ConnectivityStore } from "../../connectivity/composition.ts";
import { type ServiceWorkerControl, UpdateStore } from "../../pwa/composition.ts";
import type { AppStores } from "../appStores.ts";

// oxlint-disable-next-line no-restricted-imports -- Сирі документи для справжніх схем потребують Timestamp з Firestore.
import { Timestamp } from "firebase/firestore";

type AuthChange = Parameters<Parameters<AuthApi["subscribe"]>[0]>[0];
type SnapshotListener = Parameters<HouseholdApi["subscribeProfile"]>[1];
type ErrorListener = Parameters<HouseholdApi["subscribeProfile"]>[2];
/** Метадані знімка Firestore; за замовчуванням — підтверджений сервером документ. */
type SnapshotMetadata = Partial<Omit<Parameters<SnapshotListener>[0], "raw">>;

export interface FakeAppStores {
  stores: AppStores;
  /** Стан входу так, як його повідомила б підписка Firebase; до першого виклику — `loading`. */
  setSignedIn: (signedIn: boolean) => void;
  /** Нова версія чекає, як після події vite-plugin-pwa `onNeedRefresh`. */
  announceUpdate: () => void;
  /** Знімок `users/u1` (`null` — документа немає), як його повідомила б підписка. */
  notifyProfile: (raw: unknown, metadata?: SnapshotMetadata) => void;
  /** Знімок `households/h1` (`null` — документа немає). */
  notifyHousehold: (raw: unknown, metadata?: SnapshotMetadata) => void;
  /** Знімки каталогу: сирі документи `sections` і `categories` за id; завершують завантаження. */
  notifyCatalog: (sections: Record<string, unknown>, categories?: Record<string, unknown>) => void;
  /** Помилка підписки на профіль, як від Firestore. */
  failProfile: (error: unknown) => void;
  /** Подія мережі браузера `online`/`offline`. */
  setOnline: (online: boolean) => void;
}

function snapshot(raw: unknown, metadata: SnapshotMetadata = {}): Parameters<SnapshotListener>[0] {
  return { raw, fromCache: false, hasPendingWrites: false, ...metadata };
}

type CatalogListener = Parameters<CatalogApi["subscribeSections"]>[1];

function documents(byId: Record<string, unknown>): Parameters<CatalogListener>[0] {
  return {
    documents: Object.entries(byId).map(([id, raw]): { id: string; raw: unknown } => ({ id, raw })),
    fromCache: false,
  };
}

const householdId = "h1";
const timestamp = Timestamp.fromDate(new Date("2026-12-17T00:00:00Z"));
const profileDocument = { displayName: "Оля", householdId, updatedAt: timestamp, updatedBy: "u1" };
const householdDocument = {
  name: "Наш дім",
  ownerId: "u1",
  memberIds: ["u1"],
  inviteCode: "ABCD2345",
  createdAt: timestamp,
  updatedAt: timestamp,
  updatedBy: "u1",
};

/**
 * Запущені stores застосунку над підміненими api без Firebase і service worker (ADR-028). Стан
 * тест задає не напряму, а так, як його повідомили б api: `setSignedIn`, `notifyProfile`,
 * `setOnline`, `announceUpdate`. `signOut` замінює вихід в api (за замовчуванням — успіх і
 * `signedOut` через підписку). Підписка на профіль одразу віддає профіль (або його відсутність
 * з `hasHousehold: false`), а на домогосподарство — домогосподарство.
 */
export function createFakeAppStores(
  options: {
    signOut?: () => Promise<void>;
    hasHousehold?: boolean;
  } = {},
): FakeAppStores {
  let onAuthChange: ((user: AuthChange) => void) | undefined;
  let onNeedRefresh: (() => void) | undefined;
  let onOnlineChange: ((online: boolean) => void) | undefined;
  let onProfileChange: SnapshotListener | undefined;
  let onProfileError: ErrorListener | undefined;
  let onHouseholdChange: SnapshotListener | undefined;
  let onSectionsChange: CatalogListener | undefined;
  let onCategoriesChange: CatalogListener | undefined;
  const householdApi: Public<HouseholdApi> = {
    subscribeProfile: (_uid, onChange, onError): (() => void) => {
      onProfileChange = onChange;
      onProfileError = onError;
      onChange(snapshot(options.hasHousehold === false ? null : profileDocument));
      return (): void => {};
    },
    subscribeHousehold: (_id, onChange): (() => void) => {
      onHouseholdChange = onChange;
      onChange(snapshot(householdDocument));
      return (): void => {};
    },
    createHouseholdBatch: async (_uid, displayName, name, inviteCode): Promise<void> => {
      onProfileChange?.(snapshot({ ...profileDocument, displayName }));
      onHouseholdChange?.(snapshot({ ...householdDocument, name, inviteCode }));
    },
    getInvite: async (): Promise<null> => null,
    joinHouseholdBatch: async (): Promise<void> => {},
  };
  const householdMapper = new HouseholdMapper();
  const setSignedIn = (signedIn: boolean): void => {
    onAuthChange?.(signedIn ? { uid: "u1", email: "olia@example.com", displayName: "Оля" } : null);
    if (signedIn) {
      stores.household.start("u1");
    } else {
      stores.household.reset();
    }
  };
  const emptyInventoryApi = {
    updateItem: async (): Promise<void> => {},
    deleteItem: async (): Promise<void> => {},
    subscribe: (): (() => void) => (): void => {},
    add: async (): Promise<void> => {},
    setStatus: async (): Promise<void> => {},
    waitForPendingWrites: async (): Promise<void> => {},
  };
  const inventoryColumns = new InventoryColumnsStore();
  const stores: AppStores = {
    auth: new AuthStore(
      {
        subscribe: (onChange): (() => void) => {
          onAuthChange = onChange;
          return (): void => {};
        },
        signInWithGoogle: (): Promise<void> => new Promise((): void => {}),
        completeRedirect: (): Promise<void> => Promise.resolve(),
        verifySession: (): Promise<void> => Promise.resolve(),
        signOut:
          options.signOut ??
          (async (): Promise<void> => {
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
    inviteShare: new InviteShareStore({
      canShare: (): boolean => false,
      share: async (): Promise<void> => {},
      copyText: async (): Promise<void> => {},
    }),
    catalog: new CatalogStore(
      {
        subscribeSections: (_householdId, onChange): (() => void) => {
          onSectionsChange = onChange;
          return (): void => {};
        },
        subscribeCategories: (_householdId, onChange): (() => void) => {
          onCategoriesChange = onChange;
          return (): void => {};
        },
        waitForPendingWrites: async (): Promise<void> => {},
      },
      new CatalogMapper(),
    ),
    chemicals: new ChemicalsStore(
      {
        ...emptyInventoryApi,
        subscribe: (): (() => void) => (): void => {},
        add: async (): Promise<void> => {},
        setStatus: async (): Promise<void> => {},
        waitForPendingWrites: async (): Promise<void> => {},
      },
      new ChemicalMapper(),
    ),
    chemicalsListSettings: new ListSettingsStore(),
    pharmacy: new PharmacyStore(emptyInventoryApi, new PharmacyMapper()),
    pharmacyListSettings: new PharmacyListSettingsStore(),
    groceries: new GroceriesStore(emptyInventoryApi, new GroceriesMapper()),
    groceriesListSettings: new GroceriesListSettingsStore(),
    inventoryColumns,
    shopping: new ShoppingStore(
      {
        subscribe: (): (() => void) => (): void => {},
        waitForPendingWrites: async (): Promise<void> => {},
        updateItem: async (): Promise<void> => {},
        deleteItem: async (): Promise<void> => {},
        setInCart: async (): Promise<void> => {},
        finishShopping: async (): Promise<void> => {},
      },
      new ShoppingMapper(),
    ),
    shoppingListSettings: new ShoppingListSettingsStore(),
    belongings: new BelongingsStore(
      {
        subscribe: (): (() => void) => (): void => {},
        waitForPendingWrites: async (): Promise<void> => {},
        add: async (): Promise<void> => {},
        updateItem: async (): Promise<void> => {},
        deleteItem: async (): Promise<void> => {},
      },
      new BelongingMapper(),
    ),
    belongingsListSettings: new BelongingsListSettingsStore(),
    trip: new TripStore(
      {
        subscribeLists: (): (() => void) => (): void => {},
        subscribeEntries: (): (() => void) => (): void => {},
        subscribeItems: (): (() => void) => (): void => {},
        waitForPendingWrites: async (): Promise<void> => {},
        newListId: (): string => "l1",
        createList: async (): Promise<void> => {},
        copyList: async (): Promise<void> => {},
        renameList: async (): Promise<void> => {},
        archiveList: async (): Promise<void> => {},
        unarchiveList: async (): Promise<void> => {},
        deleteList: async (): Promise<void> => {},
        setEntries: async (): Promise<void> => {},
        updateEntry: async (): Promise<void> => {},
        setEntriesStatus: async (): Promise<void> => {},
        deleteEntry: async (): Promise<void> => {},
      },
      new TripMapper(),
    ),
    tripSelection: new TripSelectionStore(),
    tripListSettings: new TripListSettingsStore(),
    tripRoadSettings: new TripRoadSettingsStore(),
    connectivity: new ConnectivityStore({
      isOnline: (): boolean => true,
      subscribe: (onChange): (() => void) => {
        onOnlineChange = onChange;
        return (): void => {};
      },
    }),
    update: new UpdateStore({
      register: (callback): ServiceWorkerControl => {
        onNeedRefresh = callback;
        return { activateUpdate: (): Promise<void> => new Promise((): void => {}) };
      },
    }),
  };
  stores.auth.start();
  stores.catalog.start({ householdId });
  stores.connectivity.start();
  stores.update.register();
  return {
    stores,
    setSignedIn,
    announceUpdate: (): void => onNeedRefresh?.(),
    notifyProfile: (raw, metadata): void => onProfileChange?.(snapshot(raw, metadata)),
    notifyHousehold: (raw, metadata): void => onHouseholdChange?.(snapshot(raw, metadata)),
    notifyCatalog: (sections, categories = {}): void => {
      onSectionsChange?.(documents(sections));
      onCategoriesChange?.(documents(categories));
    },
    failProfile: (error): void => onProfileError?.(error),
    setOnline: (online): void => onOnlineChange?.(online),
  };
}
