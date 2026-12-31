import { Package, type LucideIcon } from "lucide-react";
import { uk } from "../../../shared/i18n/uk.ts";
import { SECTION_ICONS } from "../consts/sectionIcons.ts";
import type { IconOption } from "../types/sectionsView.ts";

const ICONS: ReadonlyMap<string, LucideIcon> = new Map(Object.entries(SECTION_ICONS));

/** Іконка розділу за ключем; для ключа, якого ця версія не знає, — коробка. */
export function sectionIcon(key: string): LucideIcon {
  return ICONS.get(key) ?? Package;
}

/** Іконки, які можна вибрати, з назвами для читача екрана. */
export const SECTION_ICON_OPTIONS: readonly IconOption[] = Object.entries(uk.catalog.icons).map(
  ([key, label]): IconOption => ({ key, label, icon: sectionIcon(key) }),
);
