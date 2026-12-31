import { createStore, type StoreApi } from "zustand/vanilla";
import { SERVER_ANSWER_TIMEOUT_MS } from "../../../shared/consts/timeouts.ts";
import type { Member } from "../../../shared/types/member.ts";
import type { RawDocuments } from "../../../shared/types/rawDocuments.ts";
import type { TripApi, TripListDeletion } from "../api/TripApi.ts";
import { INITIAL_TRIP_STATE } from "../consts/initialTripState.ts";
import {
  ACTIVE_TRIP_LISTS_MAX,
  ARCHIVED_TRIP_LISTS_MAX,
  TRIP_ENTRY_QUANTITY_MAX,
  TRIP_LIST_NAME_MAX_LENGTH,
} from "../consts/limits.ts";
import type { TripEntry } from "../entities/tripEntry.ts";
import type { TripItem } from "../entities/tripItem.ts";
import type { TripList } from "../entities/tripList.ts";
import type { TripMapper } from "../mappers/TripMapper.ts";
import type { TripEntryChanges } from "../types/entryChanges.ts";
import type { TripEntryStatus } from "../types/entryStatus.ts";
import type { NewTripEntry } from "../types/newTrip.ts";
import type { TripSource } from "../types/tripSource.ts";
import type { TripState } from "../types/tripState.ts";
import { isTripEntryOfList, tripEntryId } from "../utils/entryId.ts";

const SOURCES: readonly TripSource[] = ["lists", "entries", "items"];

/**
 * Методи api, якими користується store. `Pick`, а не `Public<TripApi>`: підміна в тесті реалізує
 * лише їх, без успадкованих від `ItemsApi` методів, яких store не викликає.
 */
type TripStoreApi = Pick<
  TripApi,
  | "subscribeLists"
  | "subscribeEntries"
  | "subscribeItems"
  | "waitForPendingWrites"
  | "newListId"
  | "createList"
  | "copyList"
  | "renameList"
  | "archiveList"
  | "unarchiveList"
  | "deleteList"
  | "setEntries"
  | "updateEntry"
  | "setEntriesStatus"
  | "deleteEntry"
>;

/**
 * Списки валізи, їх позиції і всі позиції `items` поточного домогосподарства (ADR-034). Дії
 * повертають `false`, якщо store їх відхилив: ліміти списків (правила документів не рахують),
 * архівний список лише для перегляду (REQ-TRIP-13), незібраний список не архівується
 * (REQ-TRIP-12), неприпустима назва чи кількість. Прийнята дія не чекає сервера — дані одразу
 * приходять з локального кешу, а відмову сервера показує `writeFailed`.
 */
export class TripStore {
  readonly #store = createStore<TripState>()((): TripState => INITIAL_TRIP_STATE);
  readonly state: Pick<StoreApi<TripState>, "getState" | "subscribe"> = this.#store;
  #member: Member | null = null;
  #unsubscribes: readonly (() => void)[] = [];
  #answerTimer: ReturnType<typeof setTimeout> | undefined;
  /** Номер запуску: `reset` його змінює, тож очікування зі старого запуску нічого не робить. */
  #run = 0;
  /** Підписки, які вже отримали дані. */
  #ready: readonly TripSource[] = [];
  /** Записи останнього знімка до відкидання тих, що без списку чи позиції. */
  #decodedEntries: readonly TripEntry[] = [];
  /** Id усіх документів `tripEntries`, зокрема пошкоджених: видалення списку прибирає й їх. */
  #entryIds: readonly string[] = [];
  private readonly api: TripStoreApi;
  private readonly mapper: TripMapper;

  constructor(api: TripStoreApi, mapper: TripMapper) {
    this.api = api;
    this.mapper = mapper;
  }

  readonly start = (member: Member): void => {
    this.reset();
    this.#member = member;
    const { householdId } = member;
    this.#answerTimer = setTimeout((): void => {
      if (this.#store.getState().loading) {
        this.#store.setState({ loadFailed: true });
      }
    }, SERVER_ANSWER_TIMEOUT_MS);
    for (const source of SOURCES) {
      this.subscribe(source, householdId, (): void => void this.resubscribe(source, householdId));
    }
  };

  /** Повторна спроба після помилки завантаження. */
  readonly retry = (): void => {
    if (this.#member) {
      this.start(this.#member);
    }
  };

  /** Новий активний список; повертає його id одразу (його можна вибрати) або `null`. */
  readonly createList = (name: string): string | null => {
    const member = this.#member;
    const trimmed = name.trim();
    if (!member || !isValidName(trimmed) || this.activeCount() >= ACTIVE_TRIP_LISTS_MAX) {
      return null;
    }
    const listId = this.api.newListId(member.householdId);
    this.write(
      member,
      this.api.createList(
        member.householdId,
        listId,
        this.mapper.toListDto({ name: trimmed, updatedBy: member.uid }),
      ),
    );
    return listId;
  };

  /**
   * Копіює список (зазвичай архівний) у новий активний одним batch: усі наявні позиції отримують
   * статус «взяти» і ті самі кількості; оригінал не змінюється. Повертає id нового списку або `null`.
   */
  readonly copyList = (sourceListId: string, name: string): string | null => {
    const member = this.#member;
    const trimmed = name.trim();
    if (
      !member ||
      !this.list(sourceListId) ||
      !this.#ready.includes("entries") ||
      !isValidName(trimmed) ||
      this.activeCount() >= ACTIVE_TRIP_LISTS_MAX
    ) {
      return null;
    }
    const listId = this.api.newListId(member.householdId);
    const entries = this.entriesOf(sourceListId)
      .map(({ itemId, quantity }): NewTripEntry => ({
        listId,
        itemId,
        quantity,
        updatedBy: member.uid,
      }))
      .map(this.mapper.toEntryDto);
    this.write(
      member,
      this.api.copyList(
        member.householdId,
        listId,
        this.mapper.toListDto({ name: trimmed, updatedBy: member.uid }),
        entries,
      ),
    );
    return listId;
  };

  /** Перейменувати можна лише активний список. */
  readonly renameList = (listId: string, name: string): boolean => {
    const member = this.#member;
    const trimmed = name.trim();
    if (!member || !this.activeList(listId) || !isValidName(trimmed)) {
      return false;
    }
    this.write(member, this.api.renameList(member.householdId, listId, trimmed, member.uid));
    return true;
  };

  /**
   * Архівує зібраний активний список (REQ-TRIP-12). Коли в архіві вже 20 списків, лише з
   * `replacedListId` — id архівного списку, який той самий batch видаляє з його записами; який
   * саме (найстаріший) і підтвердження — справа екрана. Поки архів не повний, заміна не потрібна
   * й нічого не видаляє.
   */
  readonly archiveList = (listId: string, replacedListId?: string): boolean => {
    const member = this.#member;
    if (!member || !this.activeList(listId) || !this.isPacked(listId)) {
      return false;
    }
    const archivedCount = this.#store
      .getState()
      .lists.filter(({ archivedAt }): boolean => archivedAt !== null).length;
    if (archivedCount < ARCHIVED_TRIP_LISTS_MAX) {
      this.write(member, this.api.archiveList(member.householdId, listId, member.uid, null));
      return true;
    }
    const replaced =
      replacedListId !== undefined && this.list(replacedListId)?.archivedAt
        ? this.deletion(replacedListId)
        : null;
    if (!replaced) {
      return false;
    }
    this.write(member, this.api.archiveList(member.householdId, listId, member.uid, replaced));
    return true;
  };

  /** Повертає архівний список в активні з тими самими відмітками, якщо активних менше 10. */
  readonly unarchiveList = (listId: string): boolean => {
    const member = this.#member;
    const list = this.list(listId);
    if (!member || !list?.archivedAt || this.activeCount() >= ACTIVE_TRIP_LISTS_MAX) {
      return false;
    }
    this.write(member, this.api.unarchiveList(member.householdId, listId, member.uid));
    return true;
  };

  /** Видаляє список (активний чи архівний) разом з усіма його записами одним batch. */
  readonly deleteList = (listId: string): boolean => {
    const member = this.#member;
    const deletion = this.list(listId) ? this.deletion(listId) : null;
    if (!member || !deletion) {
      return false;
    }
    this.write(member, this.api.deleteList(member.householdId, deletion));
    return true;
  };

  /**
   * Додає позицію в кожен вибраний активний список зі статусом «взяти» і кількістю (REQ-TRIP-06)
   * одним batch. Позиція, що вже була в списку, отримує «взяти» і нову кількість.
   */
  readonly addToLists = (itemId: string, listIds: readonly string[], quantity: number): boolean => {
    const member = this.#member;
    const state = this.#store.getState();
    if (
      !member ||
      listIds.length === 0 ||
      !isValidQuantity(quantity) ||
      !state.items.some(({ id }): boolean => id === itemId) ||
      !listIds.every((listId): boolean => this.activeList(listId) !== undefined)
    ) {
      return false;
    }
    const entries = [...new Set(listIds)]
      .map((listId): NewTripEntry => ({ listId, itemId, quantity, updatedBy: member.uid }))
      .map(this.mapper.toEntryDto);
    this.write(member, this.api.setEntries(member.householdId, entries));
    return true;
  };

  readonly setEntryStatus = (listId: string, itemId: string, status: TripEntryStatus): boolean =>
    this.updateEntry(listId, itemId, { status });

  /** Кількість — ціле від 1; лише в цьому списку (REQ-TRIP-08). */
  readonly setEntryQuantity = (listId: string, itemId: string, quantity: number): boolean =>
    isValidQuantity(quantity) && this.updateEntry(listId, itemId, { quantity });

  /** «Не беремо»: прибирає позицію з активного списку. */
  readonly removeEntry = (listId: string, itemId: string): boolean => {
    const member = this.#member;
    const entry = this.editableEntry(listId, itemId);
    if (!member || !entry) {
      return false;
    }
    this.write(member, this.api.deleteEntry(member.householdId, entry.id));
    return true;
  };

  /**
   * «Очистити» (REQ-TRIP-09): усі «у валізі» активного списку стають «взяти» одним batch; склад і
   * кількості лишаються. Нічого знімати — нічого не пише.
   */
  readonly clearPacked = (listId: string): boolean => {
    const member = this.#member;
    if (!member || !this.activeList(listId)) {
      return false;
    }
    const packed = this.entriesOf(listId)
      .filter(({ status }): boolean => status === "packed")
      .map(({ id }): string => id);
    if (packed.length > 0) {
      this.write(
        member,
        this.api.setEntriesStatus(member.householdId, packed, "toTake", member.uid),
      );
    }
    return true;
  };

  readonly reset = (): void => {
    for (const unsubscribe of this.#unsubscribes) {
      unsubscribe();
    }
    this.#unsubscribes = [];
    clearTimeout(this.#answerTimer);
    this.#run += 1;
    this.#member = null;
    this.#ready = [];
    this.#decodedEntries = [];
    this.#entryIds = [];
    this.#store.setState(INITIAL_TRIP_STATE);
  };

  private updateEntry(listId: string, itemId: string, changes: TripEntryChanges): boolean {
    const member = this.#member;
    const entry = this.editableEntry(listId, itemId);
    if (!member || !entry) {
      return false;
    }
    this.write(member, this.api.updateEntry(member.householdId, entry.id, changes, member.uid));
    return true;
  }

  /** Запис активного списку: в архівному нічого не змінюється (REQ-TRIP-13). */
  private editableEntry(listId: string, itemId: string): TripEntry | undefined {
    if (!this.activeList(listId)) {
      return undefined;
    }
    const id = tripEntryId(listId, itemId);
    return this.#store.getState().entries.find((entry): boolean => entry.id === id);
  }

  private write(member: Member, request: Promise<void>): void {
    this.#store.setState({ writeFailed: false });
    request.catch((error: unknown): void => {
      console.error(error);
      if (this.#member === member) {
        this.#store.setState({ writeFailed: true });
      }
    });
  }

  private list(listId: string): TripList | undefined {
    return this.#store.getState().lists.find(({ id }): boolean => id === listId);
  }

  private activeList(listId: string): TripList | undefined {
    const list = this.list(listId);
    return list?.archivedAt === null ? list : undefined;
  }

  private activeCount(): number {
    return this.#store.getState().lists.filter(({ archivedAt }): boolean => archivedAt === null)
      .length;
  }

  private entriesOf(listId: string): readonly TripEntry[] {
    return this.#store.getState().entries.filter((entry): boolean => entry.listId === listId);
  }

  /** Зібраний список: є хоча б одна позиція, і всі «у валізі» (REQ-TRIP-12). */
  private isPacked(listId: string): boolean {
    const entries = this.entriesOf(listId);
    return entries.length > 0 && entries.every(({ status }): boolean => status === "packed");
  }

  /**
   * Список з усіма його записами для видалення одним batch; `null`, поки записи ще не прийшли —
   * інакше записи лишилися б без списку.
   */
  private deletion(listId: string): TripListDeletion | null {
    if (!this.#ready.includes("entries")) {
      return null;
    }
    return {
      listId,
      entryIds: this.#entryIds.filter((id): boolean => isTripEntryOfList(id, listId)),
    };
  }

  private subscribe(source: TripSource, householdId: string, onError: () => void): void {
    const onChange = (snapshot: RawDocuments): void => this.receive(source, snapshot);
    const onFailure = (error: unknown): void => {
      console.error(error);
      onError();
    };
    const subscribers = {
      lists: this.api.subscribeLists.bind(this.api),
      entries: this.api.subscribeEntries.bind(this.api),
      items: this.api.subscribeItems.bind(this.api),
    } satisfies Record<TripSource, TripStoreApi["subscribeLists"]>;
    const unsubscribe = subscribers[source](householdId, onChange, onFailure);
    this.#unsubscribes = [...this.#unsubscribes, unsubscribe];
  }

  /**
   * Домогосподарство щойно створено — правила можуть ще не бачити його й відхилити підписку. Тому
   * після першої відмови чекаємо, доки сервер підтвердить записи; друга — вже помилка (як у
   * `ItemsSubscription`).
   */
  private async resubscribe(source: TripSource, householdId: string): Promise<void> {
    const run = this.#run;
    // SDK відхиляє очікування, коли змінився користувач.
    await this.api.waitForPendingWrites().catch((error: unknown): void => console.error(error));
    if (run === this.#run) {
      this.subscribe(source, householdId, (): void => this.#store.setState({ loadFailed: true }));
    }
  }

  private receive(source: TripSource, { documents, fromCache }: RawDocuments): void {
    // Порожній кеш — ще не «даних немає»: це знає лише сервер.
    if (fromCache && documents.length === 0 && !this.#ready.includes(source)) {
      this.#store.setState({ awaitingServer: true });
      return;
    }
    if (!this.#ready.includes(source)) {
      this.#ready = [...this.#ready, source];
    }
    const state = this.#store.getState();
    let { lists, items } = state;
    if (source === "lists") {
      lists = decodeAll(documents, (id, raw): TripList | null => this.mapper.toList(id, raw));
    } else if (source === "items") {
      items = decodeAll(documents, (id, raw): TripItem | null => this.mapper.toItem(id, raw));
    } else {
      this.#decodedEntries = decodeAll(documents, (id, raw): TripEntry | null =>
        this.mapper.toEntry(id, raw),
      );
      this.#entryIds = documents.map(({ id }): string => id);
    }
    const loaded = this.#ready.length === SOURCES.length;
    this.#store.setState({
      lists,
      items,
      entries: this.knownEntries(lists, items),
      ...(loaded && { loading: false, awaitingServer: false, loadFailed: false }),
    });
  }

  /** Запис без свого списку чи позиції не показується (REQ-TRIP-04). */
  private knownEntries(
    lists: readonly TripList[],
    items: readonly TripItem[],
  ): readonly TripEntry[] {
    const listIds = new Set(lists.map(({ id }): string => id));
    const itemIds = new Set(items.map(({ id }): string => id));
    return this.#decodedEntries.filter(
      ({ listId, itemId }): boolean => listIds.has(listId) && itemIds.has(itemId),
    );
  }
}

function decodeAll<T>(
  documents: RawDocuments["documents"],
  decode: (id: string, raw: unknown) => T | null,
): readonly T[] {
  return documents.flatMap(({ id, raw }): T[] => {
    const entity = decode(id, raw);
    return entity === null ? [] : [entity];
  });
}

function isValidName(name: string): boolean {
  const length = Array.from(name).length;
  return length > 0 && length <= TRIP_LIST_NAME_MAX_LENGTH;
}

function isValidQuantity(quantity: number): boolean {
  return Number.isInteger(quantity) && quantity >= 1 && quantity <= TRIP_ENTRY_QUANTITY_MAX;
}
