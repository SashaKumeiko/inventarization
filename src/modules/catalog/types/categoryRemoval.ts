/** Видалення категорії одним batch: її позиції переходять в «Інше». */
export interface CategoryRemoval {
  sectionId: string;
  categoryId: string;
  /** Вбудована лише ховається: типовий перелік — у коді (ADR-038). */
  builtIn: boolean;
  /** Позиції категорії. */
  itemIds: readonly string[];
}
