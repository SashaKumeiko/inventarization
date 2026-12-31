import { uk } from "../../../shared/i18n/uk.ts";
import type { DefaultSectionId, SectionIconKey } from "../types/catalog.ts";

/**
 * Вбудовані розділи кожної сторінки в типовому порядку нижньої панелі (Q-25). Той самий перелік —
 * у `firestore.rules`.
 */
export const DEFAULT_SECTION_IDS = {
  stocks: ["groceries", "chemicals", "pharmacy"],
  belongings: ["clothes", "hygiene", "electronics", "documents", "toys", "otherBelongings"],
} as const;

export const DEFAULT_SECTION_NAMES: Record<DefaultSectionId, string> = {
  groceries: uk.nav.groceries,
  chemicals: uk.nav.chemicals,
  pharmacy: uk.nav.pharmacy,
  ...uk.belongings.sections,
};

export const DEFAULT_SECTION_ICONS: Record<DefaultSectionId, SectionIconKey> = {
  groceries: "apple",
  chemicals: "spray-can",
  pharmacy: "heart-pulse",
  clothes: "shirt",
  hygiene: "bath",
  electronics: "smartphone",
  documents: "file-text",
  toys: "toy-brick",
  otherBelongings: "backpack",
};

/** Іконка, вибрана у формі нового розділу. */
export const NEW_SECTION_ICON: SectionIconKey = "package";
