/** Позиція так, як її бачить каталог: лише щоб порахувати, скільки їх у категорії. */
export interface CatalogItem {
  id: string;
  /** Значення `module`. */
  sectionId: string;
  /** Значення `category`. */
  categoryId: string;
}
