import { createStore, type StoreApi } from "zustand/vanilla";
import type { Member } from "../../../shared/types/member.ts";
import type { RawDocuments } from "../../../shared/types/rawDocuments.ts";
import type { CatalogApi } from "../api/CatalogApi.ts";
import { INITIAL_CATALOG_STATE } from "../consts/initialCatalogState.ts";
import type { CatalogItem } from "../entities/catalogItem.ts";
import type { Category, Section } from "../entities/section.ts";
import type { CatalogMapper } from "../mappers/CatalogMapper.ts";
import type { CatalogSource } from "../types/catalogSource.ts";
import type { CatalogPage } from "../types/catalog.ts";
import type { CatalogState } from "../types/catalogState.ts";
import type { SectionChanges, SectionInput } from "../types/sectionInput.ts";
import { buildCatalog } from "../utils/buildCatalog.ts";
import { isBuiltInSection } from "../utils/defaults.ts";

/** Методи api, якими користується store: підміна в тесті реалізує лише їх. */
type CatalogStoreApi = Pick<
  CatalogApi,
  | "subscribeSections"
  | "subscribeCategories"
  | "subscribeItems"
  | "waitForPendingWrites"
  | "createSection"
  | "mergeSection"
  | "updateSection"
>;

/** Підписки, з яких складається каталог: лише від них залежать `loading` і `loadFailed`. */
type CatalogOwnSource = Exclude<CatalogSource, "items">;
const CATALOG_SOURCES: readonly CatalogOwnSource[] = ["sections", "categories"];
/** Позиції каталог лише рахує, тож екрани на них не чекають. */
const SOURCES: readonly CatalogSource[] = [...CATALOG_SOURCES, "items"];

/** Документи, перетворені маппером; пошкоджені (`null`) пропускає. */
function toEntities<T>(
  documents: RawDocuments["documents"],
  toEntity: (id: string, raw: unknown) => T | null,
): readonly T[] {
  return documents
    .map(({ id, raw }): T | null => toEntity(id, raw))
    .filter((entity): entity is T => entity !== null);
}

/**
 * Розділи «Запасів» і «Речей» з категоріями: типові, поверх яких накладено зміни користувача
 * (ADR-038). Екрани каталогу не чекають, тож порожній кеш розділів і категорій — звичайна
 * відповідь, а окремого очікування сервера, як у stores позицій, немає. Лише порожній кеш позицій
 * нічого не каже: їх кількість лишається невідомою.
 */
export class CatalogStore {
  readonly #store = createStore<CatalogState>()((): CatalogState => INITIAL_CATALOG_STATE);
  readonly state: Pick<StoreApi<CatalogState>, "getState" | "subscribe"> = this.#store;
  #member: Member | null = null;
  #unsubscribes: readonly (() => void)[] = [];
  /** Номер запуску: `reset` його змінює, тож очікування зі старого запуску нічого не робить. */
  #run = 0;
  /** Підписки каталогу, які ще не відповіли й не впали остаточно: поки такі є, триває `loading`. */
  #pending: readonly CatalogOwnSource[] = CATALOG_SOURCES;
  /** Останні знімки з бази. */
  #sections: readonly Section[] = [];
  #categories: readonly Category[] = [];
  private readonly api: CatalogStoreApi;
  private readonly mapper: CatalogMapper;

  constructor(api: CatalogStoreApi, mapper: CatalogMapper) {
    this.api = api;
    this.mapper = mapper;
  }

  readonly start = (member: Member): void => {
    this.reset();
    this.#member = member;
    const { householdId } = member;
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

  /**
   * Власний розділ останнім на сторінці `page`; «Інше» в ньому є без документа (ADR-038).
   * `false` — каталог не завантажено, тож змінювати його не можна.
   */
  readonly createSection = (page: CatalogPage, input: SectionInput): boolean =>
    this.write(({ householdId, uid }): Promise<void> => {
      const orders = this.#store.getState().sections[page].map(({ order }): number => order);
      return this.api.createSection(householdId, {
        page,
        ...input,
        order: Math.max(-1, ...orders) + 1,
        updatedBy: uid,
      });
    });

  /** Пише лише змінені поля (ADR-009), без них — нічого; `false` — як у `createSection`. */
  readonly updateSection = (sectionId: string, changes: SectionChanges): boolean =>
    Object.keys(changes).length === 0 ||
    this.write(({ householdId, uid }): Promise<void> =>
      isBuiltInSection(sectionId)
        ? this.api.mergeSection(householdId, sectionId, changes, uid)
        : this.api.updateSection(householdId, sectionId, changes, uid),
    );

  readonly reset = (): void => {
    for (const unsubscribe of this.#unsubscribes) {
      unsubscribe();
    }
    this.#unsubscribes = [];
    this.#run += 1;
    this.#member = null;
    this.#pending = CATALOG_SOURCES;
    this.#sections = [];
    this.#categories = [];
    this.#store.setState(INITIAL_CATALOG_STATE);
  };

  /**
   * Запис не чекає сервера: зміна вже в підписці. Після відмови підписка сама поверне дані
   * сервера. Поки каталог завантажується чи не завантажився, показані значення можуть бути не
   * тими, що в базі, тож запису немає.
   */
  private write(action: (member: Member) => Promise<void>): boolean {
    const member = this.#member;
    const { loading, loadFailed } = this.#store.getState();
    if (!member || loading || loadFailed) {
      return false;
    }
    this.#store.setState({ writeFailed: false });
    action(member).catch((error: unknown): void => {
      console.error(error);
      if (this.#member === member) {
        this.#store.setState({ writeFailed: true });
      }
    });
    return true;
  }

  private subscribe(source: CatalogSource, householdId: string, onFailure: () => void): void {
    const onChange = (snapshot: RawDocuments): void => this.receive(source, snapshot);
    const onError = (error: unknown): void => {
      console.error(error);
      onFailure();
    };
    let unsubscribe: () => void;
    switch (source) {
      case "sections":
        unsubscribe = this.api.subscribeSections(householdId, onChange, onError);
        break;
      case "categories":
        unsubscribe = this.api.subscribeCategories(householdId, onChange, onError);
        break;
      case "items":
        unsubscribe = this.api.subscribeItems(householdId, onChange, onError);
        break;
    }
    this.#unsubscribes = [...this.#unsubscribes, unsubscribe];
  }

  /**
   * Домогосподарство щойно створено — правила можуть ще не бачити його й відхилити підписку. Тому
   * після першої відмови чекаємо, доки сервер підтвердить записи; друга — вже помилка (як у
   * `TripStore`).
   */
  private async resubscribe(source: CatalogSource, householdId: string): Promise<void> {
    const run = this.#run;
    // SDK відхиляє очікування, коли змінився користувач.
    await this.api.waitForPendingWrites().catch((error: unknown): void => console.error(error));
    if (run === this.#run) {
      this.subscribe(source, householdId, (): void => this.fail(source));
    }
  }

  /** Підписка впала остаточно. Без позицій каталог працює далі, лише без їх кількості. */
  private fail(source: CatalogSource): void {
    if (source === "items") {
      this.#store.setState({ items: null });
    } else {
      this.settle(source, { loadFailed: true });
    }
  }

  private receive(source: CatalogSource, { documents, fromCache }: RawDocuments): void {
    if (source === "items") {
      // Порожній кеш — ще не «позицій немає»: це знає лише сервер.
      if (!fromCache || documents.length > 0 || this.#store.getState().items !== null) {
        this.#store.setState({
          items: toEntities(documents, (id, raw): CatalogItem | null =>
            this.mapper.toItem(id, raw),
          ),
        });
      }
      return;
    }
    if (source === "sections") {
      this.#sections = toEntities(documents, (id, raw): Section | null =>
        this.mapper.toSection(id, raw),
      );
    } else {
      this.#categories = toEntities(documents, (id, raw): Category | null =>
        this.mapper.toCategory(id, raw),
      );
    }
    this.settle(source, { sections: buildCatalog(this.#sections, this.#categories) });
  }

  /** Підписка відповіла або остаточно впала. */
  private settle(source: CatalogOwnSource, changes: Partial<CatalogState>): void {
    this.#pending = this.#pending.filter((pending): boolean => pending !== source);
    this.#store.setState({ ...changes, loading: this.#pending.length > 0 });
  }
}
