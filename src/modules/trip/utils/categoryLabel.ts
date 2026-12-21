import { MODULE_IDS } from "../../../shared/consts/item.ts";
import { uk } from "../../../shared/i18n/uk.ts";

/**
 * Підпис категорії позиції: у запасів — свого модуля, у речей — спільний для всіх розділів речей;
 * невідома категорія — «Інше». Переліки належать іншим модулям, тож лише підписи з `uk` (ADR-036).
 */
export function categoryLabel(module: string, category: string): string {
  const stock = MODULE_IDS.find((id): boolean => id === module);
  const labels: Partial<Record<string, string>> = stock
    ? uk.categories[stock]
    : uk.categories.belongings;
  return labels[category] ?? uk.trip.unknownCategory;
}
