import { OTHER_CATEGORY_ID } from "../consts/defaultCategories.ts";
import type { Section } from "../entities/section.ts";
import type { MoveDirection, OrderChange } from "../types/order.ts";

/**
 * Порядок між сусідами; без сусіда — на 1 далі за другого. `null` — проміжного значення немає: у
 * сусідів однаковий порядок або вичерпано точність числа.
 */
export function orderBetween(
  previous: number | undefined,
  next: number | undefined,
): number | null {
  if (previous === undefined) return (next ?? 1) - 1;
  if (next === undefined) return previous + 1;
  const middle = (previous + next) / 2;
  return previous < middle && middle < next ? middle : null;
}

/**
 * Записи, які пересувають елемент на одне видиме місце; `null` — рухати нікуди. `siblings` — усі
 * сусіди в порядку показу. Приховані місця не займають: елемент стає між видимими.
 *
 * Зазвичай змінюється лише він сам. Коли між сусідами немає проміжного порядку, перенумеровуються
 * всі `siblings`, зокрема приховані. «Інше» завжди останнє: не рухається саме й нікого за себе не
 * пускає.
 */
export function moveOrders(
  siblings: readonly Pick<Section, "id" | "order" | "hidden">[],
  id: string,
  direction: MoveDirection,
): readonly OrderChange[] | null {
  const step = direction === "up" ? -1 : 1;
  const visible = siblings.filter(({ hidden }): boolean => !hidden);
  const index = visible.findIndex((sibling): boolean => sibling.id === id);
  const moved = visible[index];
  const passed = visible[index + step];
  if (!moved || !passed || [id, passed.id].includes(OTHER_CATEGORY_ID)) {
    return null;
  }
  const beyond = visible[index + 2 * step];
  const order =
    direction === "up"
      ? orderBetween(beyond?.order, passed.order)
      : orderBetween(passed.order, beyond?.order);
  if (order !== null) {
    return [{ id, order }];
  }
  const rest = siblings.filter((sibling): boolean => sibling !== moved);
  return rest
    .toSpliced(rest.indexOf(passed) + (direction === "up" ? 0 : 1), 0, moved)
    .flatMap((sibling, position): OrderChange[] =>
      sibling.order === position ? [] : [{ id: sibling.id, order: position }],
    );
}
