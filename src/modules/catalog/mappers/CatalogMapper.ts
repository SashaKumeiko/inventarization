import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import { uk } from "../../../shared/i18n/uk.ts";
import { CATEGORY_TONES } from "../consts/categoryTones.ts";
import { OTHER_CATEGORY_ID } from "../consts/defaultCategories.ts";
import { DEFAULT_SECTION_IDS } from "../consts/defaultSections.ts";
import type { CatalogItem } from "../entities/catalogItem.ts";
import type { Category, Section } from "../entities/section.ts";
import { CatalogItemSchema } from "../schemas/catalogItem.ts";
import { CategorySchema } from "../schemas/category.ts";
import { SectionSchema } from "../schemas/section.ts";
import { DEFAULT_SECTIONS, defaultCategories } from "../utils/defaults.ts";

const decodeSection = Schema.decodeUnknownResult(SectionSchema);
const decodeCategory = Schema.decodeUnknownResult(CategorySchema);
const decodeItem = Schema.decodeUnknownResult(CatalogItemSchema);

/**
 * Документи `sections` і `categories` → повні розділи й категорії (ADR-038): у вбудованого
 * незаписані поля — типові. Пошкоджений документ — `null` (ADR-025): вбудований елемент лишається
 * типовим, власний не показується. Без стану.
 */
export class CatalogMapper {
  /** Власний розділ без сторінки, назви чи іконки — пошкоджений. */
  toSection(id: string, raw: unknown): Section | null {
    const result = decodeSection(raw);
    if (Result.isFailure(result)) {
      return null;
    }
    const { page, name, icon, order, hidden = false } = result.success;
    const builtIn = DEFAULT_SECTIONS.find((section): boolean => section.id === id);
    if (builtIn) {
      return {
        ...builtIn,
        name: name ?? builtIn.name,
        icon: icon ?? builtIn.icon,
        order: order ?? builtIn.order,
        hidden,
      };
    }
    if (page === undefined || name === undefined || icon === undefined) {
      return null;
    }
    // Порядок необов'язковий: без нього — після вбудованих.
    return { id, page, name, icon, order: order ?? DEFAULT_SECTION_IDS[page].length, hidden };
  }

  /** Id документа — `{sectionId}_{categoryId}`; інший, як і власна категорія без назви, — пошкоджений. */
  toCategory(documentId: string, raw: unknown): Category | null {
    const result = decodeCategory(raw);
    if (Result.isFailure(result)) {
      return null;
    }
    const { sectionId, name, tone, order, hidden = false } = result.success;
    const [idSection, id, ...rest] = documentId.split("_");
    if (idSection !== sectionId || !id || rest.length > 0) {
      return null;
    }
    // Колір, якого ця версія не знає, — як незаписаний.
    const knownTone = CATEGORY_TONES.find((known): boolean => known === tone);
    const defaults = defaultCategories(sectionId);
    const builtIn = defaults.find((category): boolean => category.id === id);
    if (builtIn) {
      return {
        ...builtIn,
        name: name ?? builtIn.name,
        tone: knownTone ?? builtIn.tone,
        order: order ?? builtIn.order,
        // «Інше» сховати не можна (REQ-CAT-06).
        hidden: hidden && id !== OTHER_CATEGORY_ID,
      };
    }
    if (name === undefined) {
      return null;
    }
    // Колір і порядок необов'язкові: без них — перший колір і місце перед «Інше».
    return {
      id,
      sectionId,
      name,
      tone: knownTone ?? CATEGORY_TONES[0],
      order: order ?? defaults.length - 1,
      hidden,
    };
  }

  /** Позиція будь-якого розділу — запас чи річ. */
  toItem(id: string, raw: unknown): CatalogItem | null {
    const result = decodeItem(raw);
    if (Result.isFailure(result)) {
      return null;
    }
    const { module, category, name, status } = result.success;
    return {
      id,
      name: name ?? uk.catalog.unnamedItem,
      page: status === undefined ? "belongings" : "stocks",
      sectionId: module,
      categoryId: category,
    };
  }
}
