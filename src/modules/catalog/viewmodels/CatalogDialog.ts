import { uk } from "../../../shared/i18n/uk.ts";
import { itemNameError } from "../../../shared/utils/itemValidators.ts";
import { DialogWatcher } from "../../../shared/viewmodel/DialogWatcher.ts";
import type { ViewSource } from "../../../shared/viewmodel/ViewModel.ts";
import { OTHER_CATEGORY_ID } from "../consts/defaultCategories.ts";
import { NEW_SECTION_ICON } from "../consts/defaultSections.ts";
import { CATEGORY_NAME_MAX_LENGTH, SECTION_NAME_MAX_LENGTH } from "../consts/limits.ts";
import type { CatalogSection, Category, Section } from "../entities/section.ts";
import type { CatalogStore } from "../stores/CatalogStore.ts";
import type { CatalogPage } from "../types/catalog.ts";
import type { CategoryRemovalObstacle, SectionRemovalObstacle } from "../types/removalObstacle.ts";
import type { SectionInput } from "../types/sectionInput.ts";
import type { CatalogDialogView, MenuActionId, MenuActionView } from "../types/sectionsView.ts";
import { shownCategory, visibleCategories } from "../utils/categories.ts";
import { itemsWithoutSection } from "../utils/itemsWithoutSection.ts";
import { moveOrders } from "../utils/order.ts";
import {
  categoryItems,
  categoryRemovalObstacle,
  MAX_REMOVED_CATEGORY_ITEMS,
  sectionRemovalObstacle,
} from "../utils/removal.ts";
import { isLastVisible, visibleSections } from "../utils/sections.ts";

/**
 * Відкрита панель. Форми пам'ятають `original` — елемент на момент відкриття: з ним порівнюються
 * зміни (ADR-009). Меню й підтвердження — лише id: їх показує поточний каталог.
 */
type DialogState =
  | { kind: null }
  | { kind: "createSection" }
  | { kind: "editSection"; original: Section }
  | { kind: "sectionMenu" | "deleteSection" | "createCategory"; sectionId: string }
  | { kind: "renameCategory"; original: Category }
  | { kind: "categoryMenu" | "deleteCategory"; sectionId: string; categoryId: string }
  | { kind: "deleteItem"; itemId: string };

const CLOSED: DialogState = { kind: null };

interface FoundCategory {
  section: CatalogSection;
  category: Category;
}

export type CatalogDialogStore = Pick<
  CatalogStore,
  | "state"
  | "createSection"
  | "updateSection"
  | "createCategory"
  | "renameCategory"
  | "removeCategory"
  | "setSectionHidden"
  | "moveSection"
  | "moveCategory"
  | "removeSection"
  | "deleteItemWithoutSection"
>;

/**
 * Частина `SectionsViewModel`: меню [⋯], форми й підтвердження (REQ-CAT-02…06). Панель
 * елемента, якого вже немає (прибрала інша людина), закривається.
 */
export class CatalogDialog {
  private readonly store: CatalogDialogStore;
  private readonly page: CatalogPage;
  private readonly watcher: DialogWatcher<DialogState>;
  readonly state: ViewSource;

  constructor(store: CatalogDialogStore, page: CatalogPage) {
    this.store = store;
    this.page = page;
    this.watcher = new DialogWatcher<DialogState>(CLOSED, [store.state]);
    this.state = this.watcher.state;
  }

  readonly openCreateSection = (): void => this.open({ kind: "createSection" });

  /** Меню [⋯] розділу. */
  readonly openSectionMenu = (sectionId: string): void =>
    this.open({ kind: "sectionMenu", sectionId });

  readonly openCreateCategory = (sectionId: string): void =>
    this.open({ kind: "createCategory", sectionId });

  /** Меню [⋯] категорії. */
  readonly openCategoryMenu = (sectionId: string, categoryId: string): void =>
    this.open({ kind: "categoryMenu", sectionId, categoryId });

  /** Підтвердження видалення позиції без розділу. */
  readonly openDeleteItem = (itemId: string): void => this.open({ kind: "deleteItem", itemId });

  readonly close = (): void => this.watcher.close();

  /**
   * Дія меню. Після «Вище» й «Нижче» меню лишається відкритим, «Редагувати» й «Видалити» відкривають
   * наступний крок. `true` — розділ сховано: панель закривається, а його рядок зникає з дерева.
   */
  readonly run = (action: MenuActionId): boolean => {
    const state = this.watcher.getState();
    if (state.kind === "sectionMenu") {
      return this.runForSection(state.sectionId, action);
    }
    if (state.kind === "categoryMenu") {
      this.runForCategory(state.sectionId, state.categoryId, action);
    }
    return false;
  };

  /**
   * Записує новий чи змінений розділ, у зміненого — лише змінені поля. Повертає текст помилки або
   * `null`, і тоді панель закривається.
   */
  readonly saveSection = ({ name: value, icon }: SectionInput): string | null => {
    const name = value.trim();
    return (
      itemNameError(name, uk.catalog, SECTION_NAME_MAX_LENGTH) ??
      this.finish(this.writeSection({ name, icon }))
    );
  };

  /** Записує нову чи перейменовану категорію; повертає те саме, що `saveSection`. */
  readonly saveCategory = (value: string): string | null => {
    const name = value.trim();
    const { categoryNameRequired: nameRequired, categoryNameTooLong: nameTooLong } = uk.catalog;
    return (
      itemNameError(name, { nameRequired, nameTooLong }, CATEGORY_NAME_MAX_LENGTH) ??
      this.finish(this.writeCategory(name))
    );
  };

  /** Кнопка дії в підтвердженні; повертає те саме, що `saveSection`. */
  readonly confirm = (): string | null => {
    const state = this.watcher.getState();
    switch (state.kind) {
      case "deleteSection":
        return this.finish(this.store.removeSection(state.sectionId));
      case "deleteCategory":
        return this.finish(this.store.removeCategory(state.sectionId, state.categoryId));
      case "deleteItem":
        return this.finish(this.store.deleteItemWithoutSection(state.itemId));
      default:
        return uk.catalog.refused;
    }
  };

  view(): CatalogDialogView | null {
    const state = this.watcher.getState();
    const t = uk.catalog;
    switch (state.kind) {
      case "createSection":
        return {
          kind: "section",
          isNew: true,
          title: t.newSection,
          name: "",
          icon: NEW_SECTION_ICON,
          submitLabel: t.create,
        };
      case "editSection": {
        const { id, name, icon } = state.original;
        return this.section(id)
          ? { kind: "section", isNew: false, title: t.editTitle, name, icon, submitLabel: t.save }
          : null;
      }
      case "sectionMenu": {
        const section = this.visibleSection(state.sectionId);
        return section ? this.sectionMenu(section) : null;
      }
      case "deleteSection": {
        const section = this.visibleSection(state.sectionId);
        return section ? this.sectionRemoval(section) : null;
      }
      case "deleteItem": {
        const item = itemsWithoutSection(this.store.state.getState()).find(
          ({ id }): boolean => id === state.itemId,
        );
        return item
          ? {
              kind: "confirm",
              title: t.deleteItemTitle,
              message: t.deleteItemQuestion(item.name),
              canConfirm: true,
            }
          : null;
      }
      case "createCategory":
        return this.section(state.sectionId)
          ? {
              kind: "category",
              isNew: true,
              title: t.newCategoryTitle,
              name: "",
              submitLabel: t.add,
            }
          : null;
      case "renameCategory": {
        const { sectionId, id, name } = state.original;
        return this.findCategory(sectionId, id)
          ? {
              kind: "category",
              isNew: false,
              title: t.renameCategoryTitle,
              name,
              submitLabel: t.save,
            }
          : null;
      }
      case "categoryMenu": {
        const found = this.findCategory(state.sectionId, state.categoryId);
        return found ? this.categoryMenu(found) : null;
      }
      case "deleteCategory": {
        const found = this.findCategory(state.sectionId, state.categoryId);
        return found ? this.categoryRemoval(found) : null;
      }
      default:
        return null;
    }
  }

  private runForSection(sectionId: string, action: MenuActionId): boolean {
    const original = this.section(sectionId);
    if (!original) return false;
    switch (action) {
      case "edit":
        this.open({ kind: "editSection", original });
        return false;
      case "delete":
        this.open({ kind: "deleteSection", sectionId });
        return false;
      case "up":
      case "down":
        this.store.moveSection(sectionId, action);
        return false;
      default: {
        const hidden = this.store.setSectionHidden(sectionId, true);
        if (hidden) this.close();
        return hidden;
      }
    }
  }

  private runForCategory(sectionId: string, categoryId: string, action: MenuActionId): void {
    const found = this.findCategory(sectionId, categoryId);
    if (!found) return;
    if (action === "edit") {
      this.open({ kind: "renameCategory", original: found.category });
    } else if (action === "delete") {
      this.open({ kind: "deleteCategory", sectionId, categoryId });
    } else if (action !== "hide") {
      this.store.moveCategory(sectionId, categoryId, action);
    }
  }

  private open(state: DialogState): void {
    this.watcher.open(state, (): boolean => this.view() !== null);
  }

  /** Записане закриває панель, а відхилене store — текст помилки. */
  private finish(written: boolean): string | null {
    if (!written) return uk.catalog.refused;
    this.close();
    return null;
  }

  private writeSection({ name, icon }: SectionInput): boolean {
    const state = this.watcher.getState();
    if (state.kind === "editSection") {
      const { original } = state;
      return this.store.updateSection(original.id, {
        ...(name !== original.name && { name }),
        ...(icon !== original.icon && { icon }),
      });
    }
    return state.kind === "createSection" && this.store.createSection(this.page, { name, icon });
  }

  private writeCategory(name: string): boolean {
    const state = this.watcher.getState();
    if (state.kind === "renameCategory") {
      const { sectionId, id, name: current } = state.original;
      return name === current || this.store.renameCategory(sectionId, id, name);
    }
    return state.kind === "createCategory" && this.store.createCategory(state.sectionId, name);
  }

  private pageSections(): readonly CatalogSection[] {
    return this.store.state.getState().sections[this.page];
  }

  private section(sectionId: string): CatalogSection | undefined {
    return this.pageSections().find(({ id }): boolean => id === sectionId);
  }

  /** Розділ, який є в дереві: у прихованого меню немає. */
  private visibleSection(sectionId: string): CatalogSection | undefined {
    return visibleSections(this.pageSections()).find(({ id }): boolean => id === sectionId);
  }

  /** Видима категорія зі своїм розділом: прихована — це видалена вбудована. */
  private findCategory(sectionId: string, categoryId: string): FoundCategory | null {
    const section = this.section(sectionId);
    const category =
      section && visibleCategories(section).find(({ id }): boolean => id === categoryId);
    return section && category ? { section, category } : null;
  }

  private sectionMenu({ id, name }: CatalogSection): CatalogDialogView {
    const t = uk.catalog;
    const last = isLastVisible(this.pageSections(), id);
    const obstacle = sectionRemovalObstacle(this.pageSections(), id, this.store.state.getState());
    // Вбудований не видаляється ніколи, а чому в непорожнього дії немає, видно з дерева.
    const canOffer = obstacle !== "permanent" && obstacle !== "notEmpty";
    return {
      kind: "menu",
      title: name,
      actions: [
        menuAction("edit", t.edit),
        ...moveActions(this.pageSections(), id),
        menuAction("hide", t.hide, !last, last ? t.lastVisible : null),
        ...(canOffer
          ? [
              menuAction(
                "delete",
                t.delete,
                obstacle === null,
                obstacle && sectionRemovalHint(obstacle),
              ),
            ]
          : []),
      ],
    };
  }

  /** Позиція могла з'явитися в розділі, поки панель відкрита. */
  private sectionRemoval({ id, name }: CatalogSection): CatalogDialogView {
    const t = uk.catalog;
    const obstacle = sectionRemovalObstacle(this.pageSections(), id, this.store.state.getState());
    return {
      kind: "confirm",
      title: t.deleteSectionTitle,
      message: obstacle === null ? t.deleteSectionQuestion(name) : sectionRemovalHint(obstacle),
      canConfirm: obstacle === null,
    };
  }

  private categoryMenu({ section, category }: FoundCategory): CatalogDialogView {
    const rename = menuAction("edit", uk.catalog.rename);
    // «Інше» завжди останнє й не видаляється.
    if (category.id === OTHER_CATEGORY_ID) {
      return { kind: "menu", title: category.name, actions: [rename] };
    }
    const obstacle = categoryRemovalObstacle(category, this.store.state.getState().items);
    return {
      kind: "menu",
      title: category.name,
      actions: [
        rename,
        ...moveActions(section.categories, category.id),
        menuAction(
          "delete",
          uk.catalog.delete,
          obstacle === null,
          obstacle && categoryRemovalHint(obstacle),
        ),
      ],
    };
  }

  /** Кількість — за поточними позиціями: вона могла змінитися, поки панель відкрита. */
  private categoryRemoval({ section, category }: FoundCategory): CatalogDialogView {
    const { items } = this.store.state.getState();
    const obstacle = categoryRemovalObstacle(category, items);
    return {
      kind: "confirm",
      title: uk.catalog.deleteCategoryTitle,
      message:
        obstacle === null
          ? uk.catalog.deleteCategoryQuestion(
              category.name,
              categoryItems(category, items ?? []).length,
              shownCategory(section, OTHER_CATEGORY_ID).name,
            )
          : categoryRemovalHint(obstacle),
      canConfirm: obstacle === null,
    };
  }
}

function menuAction(
  id: MenuActionId,
  label: string,
  enabled = true,
  hint: string | null = null,
): MenuActionView {
  return { id, label, enabled, hint };
}

/** «Вище» й «Нижче»; крайні неактивні. */
function moveActions(siblings: Parameters<typeof moveOrders>[0], id: string): MenuActionView[] {
  return [
    menuAction("up", uk.catalog.moveUp, moveOrders(siblings, id, "up") !== null),
    menuAction("down", uk.catalog.moveDown, moveOrders(siblings, id, "down") !== null),
  ];
}

function sectionRemovalHint(obstacle: SectionRemovalObstacle): string {
  const hints: Record<SectionRemovalObstacle, string> = {
    permanent: uk.catalog.refused,
    notEmpty: uk.catalog.sectionNotEmpty,
    lastVisible: uk.catalog.lastVisibleRemoval,
    itemsUnconfirmed: uk.catalog.itemsUnconfirmed,
  };
  return hints[obstacle];
}

function categoryRemovalHint(obstacle: CategoryRemovalObstacle): string {
  const hints: Record<CategoryRemovalObstacle, string> = {
    permanent: uk.catalog.refused,
    itemsUnknown: uk.catalog.itemsUnknown,
    tooManyItems: uk.catalog.tooManyItems(MAX_REMOVED_CATEGORY_ITEMS),
  };
  return hints[obstacle];
}
