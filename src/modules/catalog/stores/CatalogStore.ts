import { createStore, type StoreApi } from "zustand/vanilla";
import type { Member } from "../../../shared/types/member.ts";
import type { Public } from "../../../shared/types/public.ts";
import type { RawDocuments } from "../../../shared/types/rawDocuments.ts";
import type { CatalogApi } from "../api/CatalogApi.ts";
import { INITIAL_CATALOG_STATE } from "../consts/initialCatalogState.ts";
import type { CatalogItem } from "../entities/catalogItem.ts";
import type { CatalogSection, Category, Section } from "../entities/section.ts";
import type { CatalogMapper } from "../mappers/CatalogMapper.ts";
import type { CatalogRemovalService } from "../services/CatalogRemovalService.ts";
import type { CatalogSource } from "../types/catalogSource.ts";
import type { CatalogPage } from "../types/catalog.ts";
import type { CatalogState } from "../types/catalogState.ts";
import type { MoveDirection, OrderWrite } from "../types/order.ts";
import type { SectionChanges, SectionInput } from "../types/sectionInput.ts";
import { buildCatalog } from "../utils/buildCatalog.ts";
import { isBuiltInCategory, isBuiltInSection } from "../utils/defaults.ts";
import { newCategoryPlace } from "../utils/newCategory.ts";
import { itemsWithoutSection } from "../utils/itemsWithoutSection.ts";
import { moveOrders } from "../utils/order.ts";
import { categoryRemovalObstacle, sectionRemovalObstacle } from "../utils/removal.ts";
import { isLastVisible } from "../utils/sections.ts";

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
  | "createCategory"
  | "mergeCategory"
  | "updateCategory"
  | "setSectionOrders"
  | "setCategoryOrders"
  | "deleteItem"
>;

/** Підписки, з яких складається каталог: лише від них залежать `loading` і `loadFailed`. */
type CatalogOwnSource = Exclude<CatalogSource, "items">;
const CATALOG_SOURCES: readonly CatalogOwnSource[] = ["sections", "categories"];
/** Позиції потрібні лише екрану «Розділи й категорії», тож решта екранів на них не чекає. */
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
 * нічого не каже: вони лишаються невідомими. А видалити розділ чи позицію без розділу можна лише за
 * знімком сервера (ADR-042).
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
  /** Id усіх документів `categories`, зокрема пошкоджених: їх видаляють разом із розділом. */
  #categoryDocumentIds: readonly string[] = [];
  private readonly api: CatalogStoreApi;
  private readonly mapper: CatalogMapper;
  private readonly removals: Public<CatalogRemovalService>;

  constructor(
    api: CatalogStoreApi,
    mapper: CatalogMapper,
    removals: Public<CatalogRemovalService>,
  ) {
    this.api = api;
    this.mapper = mapper;
    this.removals = removals;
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
  readonly updateSection = (sectionId: string, changes: Partial<SectionInput>): boolean =>
    Object.keys(changes).length === 0 || this.writeSection(sectionId, changes);

  /** Ховає чи повертає розділ; `false` — ще й коли ховають останній видимий (REQ-CAT-03). */
  readonly setSectionHidden = (sectionId: string, hidden: boolean): boolean => {
    const siblings = this.siblings(sectionId);
    return (
      siblings.length > 0 &&
      !(hidden && isLastVisible(siblings, sectionId)) &&
      this.writeSection(sectionId, { hidden })
    );
  };

  /** Пересуває розділ на одне видиме місце; `false` — ще й коли рухати нікуди (REQ-CAT-04). */
  readonly moveSection = (sectionId: string, direction: MoveDirection): boolean => {
    const orders = moveOrders(this.siblings(sectionId), sectionId, direction);
    return (
      orders !== null &&
      this.write(({ householdId, uid }): Promise<void> =>
        this.api.setSectionOrders(
          householdId,
          orders.map((change): OrderWrite => ({
            ...change,
            builtIn: isBuiltInSection(change.id),
          })),
          uid,
        ),
      )
    );
  };

  /** Видаляє власний розділ, порожнечу якого підтвердив сервер; останній видимий — ні (REQ-CAT-03). */
  readonly removeSection = (sectionId: string): boolean => {
    const siblings = this.siblings(sectionId);
    return (
      siblings.length > 0 &&
      sectionRemovalObstacle(siblings, sectionId, this.#store.getState()) === null &&
      this.write((member): Promise<void> =>
        this.removals.removeSection(member, sectionId, this.#categoryDocumentIds),
      )
    );
  };

  /** Видаляє позицію, розділу якої вже немає; решту видаляють екрани їхніх розділів. */
  readonly deleteItemWithoutSection = (itemId: string): boolean =>
    itemsWithoutSection(this.#store.getState()).some(({ id }): boolean => id === itemId) &&
    this.write(({ householdId }): Promise<void> => this.api.deleteItem(householdId, itemId));

  /** Власна категорія перед «Інше»; колір добирається один раз, під час створення (REQ-CAT-05). */
  readonly createCategory = (sectionId: string, name: string): boolean => {
    const section = this.section(sectionId);
    return (
      section !== undefined &&
      this.write(({ householdId, uid }): Promise<void> =>
        this.api.createCategory(householdId, {
          sectionId,
          name,
          ...newCategoryPlace(section),
          updatedBy: uid,
        }),
      )
    );
  };

  readonly renameCategory = (sectionId: string, categoryId: string, name: string): boolean =>
    this.write(({ householdId, uid }): Promise<void> =>
      isBuiltInCategory(sectionId, categoryId)
        ? this.api.mergeCategory(householdId, sectionId, categoryId, { name }, uid)
        : this.api.updateCategory(householdId, sectionId, categoryId, { name }, uid),
    );

  /** Як `moveSection`; «Інше» завжди останнє. */
  readonly moveCategory = (
    sectionId: string,
    categoryId: string,
    direction: MoveDirection,
  ): boolean => {
    const orders = moveOrders(this.section(sectionId)?.categories ?? [], categoryId, direction);
    return (
      orders !== null &&
      this.write(({ householdId, uid }): Promise<void> =>
        this.api.setCategoryOrders(
          householdId,
          sectionId,
          orders.map((change): OrderWrite => ({
            ...change,
            builtIn: isBuiltInCategory(sectionId, change.id),
          })),
          uid,
        ),
      )
    );
  };

  /**
   * Прибирає категорію, а її позиції переводить в «Інше» (REQ-CAT-06). `false` — ще й тоді, коли
   * позиції невідомі, їх забагато для одного batch або це «Інше».
   */
  readonly removeCategory = (sectionId: string, categoryId: string): boolean => {
    const { items } = this.#store.getState();
    const category = this.section(sectionId)?.categories.find(
      ({ id }): boolean => id === categoryId,
    );
    if (!category || items === null || categoryRemovalObstacle(category, items) !== null) {
      return false;
    }
    return this.write((member): Promise<void> =>
      this.removals.removeCategory(member, category, items),
    );
  };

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
    this.#categoryDocumentIds = [];
    this.#store.setState(INITIAL_CATALOG_STATE);
  };

  /** Усі розділи тієї сторінки, на якій стоїть розділ; невідомого — жодного. */
  private siblings(sectionId: string): readonly CatalogSection[] {
    const { stocks, belongings } = this.#store.getState().sections;
    return (
      [stocks, belongings].find((sections): boolean =>
        sections.some(({ id }): boolean => id === sectionId),
      ) ?? []
    );
  }

  private section(sectionId: string): CatalogSection | undefined {
    return this.siblings(sectionId).find(({ id }): boolean => id === sectionId);
  }

  private writeSection(sectionId: string, changes: SectionChanges): boolean {
    return this.write(({ householdId, uid }): Promise<void> =>
      isBuiltInSection(sectionId)
        ? this.api.mergeSection(householdId, sectionId, changes, uid)
        : this.api.updateSection(householdId, sectionId, changes, uid),
    );
  }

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

  /** Підписка впала остаточно. Без позицій каталог працює далі, лише без їх кількості й видалення. */
  private fail(source: CatalogSource): void {
    if (source === "items") {
      this.#store.setState({ items: null, itemsConfirmed: false });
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
          itemsConfirmed: !fromCache,
        });
      }
      return;
    }
    if (source === "sections") {
      this.#sections = toEntities(documents, (id, raw): Section | null =>
        this.mapper.toSection(id, raw),
      );
    } else {
      this.#categoryDocumentIds = documents.map(({ id }): string => id);
      this.#categories = toEntities(documents, (id, raw): Category | null =>
        this.mapper.toCategory(id, raw),
      );
    }
    this.settle(source, {
      sections: buildCatalog(this.#sections, this.#categories),
      ...(source === "sections" && {
        sectionDocumentIds: documents.map(({ id }): string => id),
        ...(!fromCache && { sectionsConfirmed: true }),
      }),
    });
  }

  /** Підписка відповіла або остаточно впала. */
  private settle(source: CatalogOwnSource, changes: Partial<CatalogState>): void {
    this.#pending = this.#pending.filter((pending): boolean => pending !== source);
    this.#store.setState({ ...changes, loading: this.#pending.length > 0 });
  }
}
