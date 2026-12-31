import type { CategorySchema } from "../schemas/category.ts";
import type { SectionSchema } from "../schemas/section.ts";

/** Документ розділу так, як він лежить у Firestore (`updatedAt` — `Timestamp`). */
export type SectionDto = (typeof SectionSchema)["Encoded"];

/** Новий розділ без службового часу: його ставить api. Порядок відомий завжди. */
export type NewSectionDto = Required<Pick<SectionDto, "page" | "name" | "icon" | "order">> &
  Pick<SectionDto, "updatedBy">;

/** Зміни розділу: лише змінені поля (ADR-009). */
export type SectionChangesDto = Partial<Pick<SectionDto, "name" | "icon" | "hidden">>;

/** Документ категорії так, як він лежить у Firestore. */
export type CategoryDto = (typeof CategorySchema)["Encoded"];

/** Нова категорія без службового часу. */
export type NewCategoryDto = Required<Pick<CategoryDto, "sectionId" | "name" | "tone" | "order">> &
  Pick<CategoryDto, "updatedBy">;

/** Зміни категорії: лише змінені поля (ADR-009). */
export type CategoryChangesDto = Partial<Pick<CategoryDto, "name">>;
