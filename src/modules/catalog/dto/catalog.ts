import type { CategorySchema } from "../schemas/category.ts";
import type { SectionSchema } from "../schemas/section.ts";

/** Документ розділу так, як він лежить у Firestore (`updatedAt` — `Timestamp`). */
export type SectionDto = (typeof SectionSchema)["Encoded"];

/** Документ категорії так, як він лежить у Firestore. */
export type CategoryDto = (typeof CategorySchema)["Encoded"];
