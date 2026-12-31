import type { CatalogSection } from "../entities/section.ts";
import type { PickedSection } from "../types/pickedSection.ts";
import { visibleSections } from "./sections.ts";

/**
 * Розділ сторінки за id з адреси. Без id, з невідомим чи прихованим — перехід на перший видимий.
 * Поки каталог завантажується, адреса без розділу чи з невідомим лишається: першим користувач міг
 * поставити інший розділ, а невідомий може виявитися власним.
 */
export function pickSection(
  sections: readonly CatalogSection[],
  loading: boolean,
  sectionId: string | undefined,
): PickedSection {
  const visible = visibleSections(sections);
  const section = visible.find(({ id }): boolean => id === sectionId);
  if (section) {
    return { section, redirectId: null, placeholder: null };
  }
  const known = sections.some(({ id }): boolean => id === sectionId);
  const redirectId = loading && !known ? null : (visible[0]?.id ?? null);
  if (redirectId !== null) {
    return { section, redirectId, placeholder: null };
  }
  return { section, redirectId, placeholder: loading ? "loading" : "noSections" };
}
