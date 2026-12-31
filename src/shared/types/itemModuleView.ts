import type { LucideIcon } from "lucide-react";

/** Розділ позиції в рядку таблиці: іконка з назвою. Дані дає viewmodel з каталогу. */
export interface ItemModuleView {
  /** Значення `module` позиції. */
  id: string;
  label: string;
  icon: LucideIcon;
}
