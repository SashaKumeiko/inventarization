import { createStore, type StoreApi } from "zustand/vanilla";
import type { Member } from "../../../shared/types/member.ts";
import type { RawDocuments } from "../../../shared/types/rawDocuments.ts";
import type { CatalogApi } from "../api/CatalogApi.ts";
import { INITIAL_CATALOG_STATE } from "../consts/initialCatalogState.ts";
import type { Category, Section } from "../entities/section.ts";
import type { CatalogMapper } from "../mappers/CatalogMapper.ts";
import type { CatalogSource } from "../types/catalogSource.ts";
import type { CatalogState } from "../types/catalogState.ts";
import { buildCatalog } from "../utils/buildCatalog.ts";

/** Методи api, якими користується store: підміна в тесті реалізує лише їх. */
type CatalogStoreApi = Pick<
  CatalogApi,
  "subscribeSections" | "subscribeCategories" | "waitForPendingWrites"
>;

const SOURCES: readonly CatalogSource[] = ["sections", "categories"];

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
 * (ADR-038). Екрани каталогу не чекають, тож порожній кеш — звичайна відповідь, а окремого
 * очікування сервера, як у stores позицій, немає.
 */
export class CatalogStore {
  readonly #store = createStore<CatalogState>()((): CatalogState => INITIAL_CATALOG_STATE);
  readonly state: Pick<StoreApi<CatalogState>, "getState" | "subscribe"> = this.#store;
  #unsubscribes: readonly (() => void)[] = [];
  /** Номер запуску: `reset` його змінює, тож очікування зі старого запуску нічого не робить. */
  #run = 0;
  /** Підписки, які ще не відповіли й не впали остаточно: поки такі є, триває `loading`. */
  #pending: readonly CatalogSource[] = SOURCES;
  /** Останні знімки з бази. */
  #sections: readonly Section[] = [];
  #categories: readonly Category[] = [];
  private readonly api: CatalogStoreApi;
  private readonly mapper: CatalogMapper;

  constructor(api: CatalogStoreApi, mapper: CatalogMapper) {
    this.api = api;
    this.mapper = mapper;
  }

  readonly start = ({ householdId }: Pick<Member, "householdId">): void => {
    this.reset();
    for (const source of SOURCES) {
      this.subscribe(source, householdId, (): void => void this.resubscribe(source, householdId));
    }
  };

  readonly reset = (): void => {
    for (const unsubscribe of this.#unsubscribes) {
      unsubscribe();
    }
    this.#unsubscribes = [];
    this.#run += 1;
    this.#pending = SOURCES;
    this.#sections = [];
    this.#categories = [];
    this.#store.setState(INITIAL_CATALOG_STATE);
  };

  private subscribe(source: CatalogSource, householdId: string, onFailure: () => void): void {
    const onChange = ({ documents }: RawDocuments): void => this.receive(source, documents);
    const onError = (error: unknown): void => {
      console.error(error);
      onFailure();
    };
    const unsubscribe =
      source === "sections"
        ? this.api.subscribeSections(householdId, onChange, onError)
        : this.api.subscribeCategories(householdId, onChange, onError);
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
      this.subscribe(source, householdId, (): void => this.settle(source, { loadFailed: true }));
    }
  }

  private receive(source: CatalogSource, documents: RawDocuments["documents"]): void {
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
  private settle(source: CatalogSource, changes: Partial<CatalogState>): void {
    this.#pending = this.#pending.filter((pending): boolean => pending !== source);
    this.#store.setState({ ...changes, loading: this.#pending.length > 0 });
  }
}
