import type { Member } from "../../../shared/types/member.ts";
import type { CatalogApi } from "../api/CatalogApi.ts";
import type { CatalogItem } from "../entities/catalogItem.ts";
import type { Category } from "../entities/section.ts";
import { isBuiltInCategory } from "../utils/defaults.ts";
import { categoryItems } from "../utils/removal.ts";

/** Видалення, які змінюють кілька документів: усе або нічого, одним batch. */
export class CatalogRemovalService {
  private readonly api: Pick<CatalogApi, "removeCategory" | "deleteSection">;

  constructor(api: Pick<CatalogApi, "removeCategory" | "deleteSection">) {
    this.api = api;
  }

  /** Переводить позиції категорії в «Інше» й прибирає її: власну видаляє, вбудовану ховає. */
  removeCategory(
    { householdId, uid }: Member,
    category: Pick<Category, "id" | "sectionId">,
    items: readonly CatalogItem[],
  ): Promise<void> {
    const { id, sectionId } = category;
    return this.api.removeCategory(
      householdId,
      {
        sectionId,
        categoryId: id,
        builtIn: isBuiltInCategory(sectionId, id),
        itemIds: categoryItems(category, items).map((item): string => item.id),
      },
      uid,
    );
  }

  /**
   * Видаляє власний розділ з документами його категорій. `categoryDocumentIds` — id усіх документів
   * `categories`, зокрема пошкоджених: без розділу їх уже ніхто б не показав.
   */
  removeSection(
    { householdId }: Member,
    sectionId: string,
    categoryDocumentIds: readonly string[],
  ): Promise<void> {
    return this.api.deleteSection(
      householdId,
      sectionId,
      categoryDocumentIds.filter((id): boolean => id.startsWith(`${sectionId}_`)),
    );
  }
}
