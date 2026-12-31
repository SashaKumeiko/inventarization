import { describe, expect, it } from "vitest";
import type { OrderChange } from "../../types/order.ts";
import { moveOrders, orderBetween } from "../order.ts";

type Sibling = Parameters<typeof moveOrders>[0][number];
const sibling = (id: string, order: number, hidden = false): Sibling => ({ id, order, hidden });

/** Видимі id після запису змін; за рівності — за id, як у каталозі. */
const visibleAfter = (
  siblings: readonly Sibling[],
  changes: readonly OrderChange[] | null,
): string[] =>
  siblings
    .map((item): Sibling => ({
      ...item,
      order: changes?.find(({ id }): boolean => id === item.id)?.order ?? item.order,
    }))
    .toSorted((a, b): number => a.order - b.order || (a.id < b.id ? -1 : 1))
    .filter(({ hidden }): boolean => !hidden)
    .map(({ id }): string => id);

describe("orderBetween", (): void => {
  it("між сусідами, а без сусіда — далі за другого", (): void => {
    expect(orderBetween(1, 2)).toBe(1.5);
    expect(orderBetween(undefined, 0)).toBe(-1);
    expect(orderBetween(3, undefined)).toBe(4);
  });

  it("проміжного немає: однаковий порядок чи вичерпана точність", (): void => {
    expect(orderBetween(1, 1)).toBeNull();
    expect(orderBetween(1, 1 + Number.EPSILON)).toBeNull();
  });
});

describe("moveOrders", (): void => {
  const abc = [sibling("a", 0), sibling("b", 1), sibling("c", 2)];

  it("змінює лише переміщений елемент", (): void => {
    expect(moveOrders(abc, "c", "up")).toEqual([{ id: "c", order: 0.5 }]);
    expect(moveOrders(abc, "b", "up")).toEqual([{ id: "b", order: -1 }]);
    expect(moveOrders(abc, "a", "down")).toEqual([{ id: "a", order: 1.5 }]);
    expect(moveOrders(abc, "b", "down")).toEqual([{ id: "b", order: 3 }]);
  });

  it("крайні далі не рухаються, як і невідомий чи прихований", (): void => {
    expect(moveOrders(abc, "a", "up")).toBeNull();
    expect(moveOrders(abc, "c", "down")).toBeNull();
    expect(moveOrders(abc, "x", "down")).toBeNull();
    expect(moveOrders([...abc, sibling("d", 3, true)], "d", "up")).toBeNull();
  });

  it("приховані між видимими не потребують зайвих дотиків", (): void => {
    const siblings = [
      sibling("a", 0),
      sibling("x", 1, true),
      sibling("y", 2, true),
      sibling("b", 3),
    ];

    expect(visibleAfter(siblings, moveOrders(siblings, "b", "up"))).toEqual(["b", "a"]);
    expect(moveOrders([sibling("x", 0, true), sibling("a", 1)], "a", "up")).toBeNull();
  });

  it.each(["up", "down"] as const)(
    "однаковий порядок сусідів (%s): усі перенумеровані, рух — на одне місце",
    (direction): void => {
      const same = ["a", "b", "c", "d"].map((id): Sibling => sibling(id, 5));
      const moved = direction === "up" ? "c" : "b";
      const changes = moveOrders(same, moved, direction);

      expect(changes).toHaveLength(4);
      expect(visibleAfter(same, changes)).toEqual(["a", "c", "b", "d"]);
    },
  );

  it("вичерпана точність: перенумеровано, зокрема приховані; незмінені не пишуться", (): void => {
    const siblings = [
      sibling("a", 0),
      sibling("b", 1),
      sibling("x", 1, true),
      sibling("c", 1 + Number.EPSILON),
      sibling("d", 4),
    ];
    const changes = moveOrders(siblings, "d", "up");

    expect(changes).toEqual([
      { id: "x", order: 2 },
      { id: "d", order: 3 },
      { id: "c", order: 4 },
    ]);
    expect(visibleAfter(siblings, changes)).toEqual(["a", "b", "d", "c"]);
  });

  it("«Інше» лишається останнім: не рухається і нікого за себе не пускає", (): void => {
    const categories = [...abc, sibling("other", 3)];

    expect(moveOrders(categories, "other", "up")).toBeNull();
    expect(moveOrders(categories, "c", "down")).toBeNull();
    expect(moveOrders(categories, "b", "down")).toEqual([{ id: "b", order: 2.5 }]);
  });
});
