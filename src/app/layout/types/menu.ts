import type { LucideIcon } from "lucide-react";
import type { PageId } from "../../registry/types.ts";

/** Пункт бічного меню: сторінка й адреса, на яку він веде. */
export interface MenuItem {
  page: PageId;
  path: string;
  label: string;
  icon: LucideIcon;
}
