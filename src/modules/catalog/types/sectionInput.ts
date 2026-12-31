import type { Section } from "../entities/section.ts";

/** Те, що задає форма розділу (REQ-CAT-02). */
export type SectionInput = Pick<Section, "name" | "icon">;

/** Зміни розділу: лише змінені поля (ADR-009). */
export type SectionChanges = Partial<Pick<Section, "name" | "icon" | "hidden">>;
