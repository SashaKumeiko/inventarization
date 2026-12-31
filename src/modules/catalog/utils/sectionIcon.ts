import { Package, type LucideIcon } from "lucide-react";
import { SECTION_ICONS } from "../consts/sectionIcons.ts";

const ICONS: ReadonlyMap<string, LucideIcon> = new Map(Object.entries(SECTION_ICONS));

/** Іконка розділу за ключем; для ключа, якого ця версія не знає, — коробка. */
export function sectionIcon(key: string): LucideIcon {
  return ICONS.get(key) ?? Package;
}
