import { Timestamp } from "firebase/firestore";

const stamp = {
  updatedAt: Timestamp.fromDate(new Date("2026-12-31T10:00:00Z")),
  updatedBy: "u1",
};

/** Id власного розділу й власної категорії — автоматичні id Firestore. */
export const CUSTOM_SECTION_ID = "Garden00000000000000";
export const CUSTOM_CATEGORY_ID = "Seeds000000000000000";

/** Сирий документ змін вбудованого розділу: лише передані поля. */
export const sectionChangesDocument = (
  fields: Record<string, unknown>,
): Record<string, unknown> => ({ ...fields, ...stamp });

/** Сирий документ власного розділу запасів. */
export const customSectionDocument = (
  fields: Record<string, unknown> = {},
): Record<string, unknown> => ({
  page: "stocks",
  name: "Дача",
  icon: "sprout",
  order: 1.5,
  hidden: false,
  ...stamp,
  ...fields,
});

/** Сирий документ змін вбудованої категорії: лише розділ і передані поля. */
export const categoryChangesDocument = (
  sectionId: string,
  fields: Record<string, unknown>,
): Record<string, unknown> => ({ sectionId, ...fields, ...stamp });

/** Сирий документ власної категорії розділу `sectionId`. */
export const customCategoryDocument = (sectionId: string): Record<string, unknown> => ({
  sectionId,
  name: "Насіння",
  tone: "brown",
  order: -1,
  hidden: false,
  ...stamp,
});
