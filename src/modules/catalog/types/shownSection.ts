import type { CatalogSection } from "../entities/section.ts";

/** Те, чим розділ видно в позиції; сторінки й порядку в невідомого розділу немає. */
export type ShownSection = Pick<CatalogSection, "id" | "name" | "icon" | "categories">;
