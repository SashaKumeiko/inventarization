import { List } from "lucide-react";
import { describe, expect, it } from "vitest";
import { createFakeAppStores } from "../../../composition/__tests__/fakeAppStores.ts";
import type { AppModule } from "../../../registry/types.ts";
import type { PageNav } from "../../types/nav.ts";
import { AppLayoutViewModel } from "../AppLayoutViewModel.ts";

/**
 * Модулі з розділами `/s1` … `/sN` у порядку `order`; з `pinned` перший розділ закріплений, але
 * має найбільший `order`, тож першим його ставить саме закріплення.
 */
function createVm(count: number, pinned = false): AppLayoutViewModel {
  const modules = Array.from({ length: count }, (_, index): AppModule => ({
    id: `s${index + 1}`,
    routes: [],
    nav: [
      {
        page: "belongings",
        path: `/s${index + 1}`,
        label: `Розділ ${index + 1}`,
        icon: List,
        ...(pinned && index === 0 ? { order: 1000, pinned: true } : { order: index }),
      },
    ],
  }));
  const { stores } = createFakeAppStores();
  return new AppLayoutViewModel(
    stores.connectivity,
    modules,
    stores.shopping.state,
    stores.catalog.state,
  );
}

interface NavShape {
  pinned: string | null;
  groups: string[][];
  arrows: { hasPrevious: boolean; hasNext: boolean }[];
  paged: boolean;
}

function belongingsNav(vm: AppLayoutViewModel): PageNav {
  const nav = vm.getSnapshot().nav.belongings;
  if (nav === undefined) {
    throw new Error("Панелі сторінки немає");
  }
  return nav;
}

function navShape(vm: AppLayoutViewModel): NavShape {
  const { pinned, groups, paged } = belongingsNav(vm);
  return {
    pinned: pinned?.path ?? null,
    groups: groups.map((group): string[] => group.items.map((item): string => item.path)),
    arrows: groups.map(({ hasPrevious, hasNext }): NavShape["arrows"][number] => ({
      hasPrevious,
      hasNext,
    })),
    paged,
  };
}

const none = { hasPrevious: false, hasNext: false };
const first = { hasPrevious: false, hasNext: true };
const middle = { hasPrevious: true, hasNext: true };
const last = { hasPrevious: true, hasNext: false };

describe("AppLayoutViewModel: групи нижньої панелі", (): void => {
  it.each([
    { count: 4, groups: [["/s1", "/s2", "/s3", "/s4"]], arrows: [none], paged: false },
    {
      count: 6,
      groups: [
        ["/s1", "/s2", "/s3", "/s4"],
        ["/s5", "/s6"],
      ],
      arrows: [first, last],
      paged: true,
    },
    {
      count: 10,
      groups: [
        ["/s1", "/s2", "/s3", "/s4"],
        ["/s5", "/s6", "/s7", "/s8"],
        ["/s9", "/s10"],
      ],
      arrows: [first, middle, last],
      paged: true,
    },
  ])("$count розділів без закріпленого — групи по 4", ({ count, groups, arrows, paged }): void => {
    expect(navShape(createVm(count))).toEqual({ pinned: null, groups, arrows, paged });
  });

  it.each([
    { count: 4, groups: [["/s2", "/s3", "/s4"]], arrows: [none], paged: false },
    {
      count: 6,
      groups: [
        ["/s2", "/s3", "/s4"],
        ["/s5", "/s6"],
      ],
      arrows: [first, last],
      paged: true,
    },
    {
      count: 10,
      groups: [
        ["/s2", "/s3", "/s4"],
        ["/s5", "/s6", "/s7"],
        ["/s8", "/s9", "/s10"],
      ],
      arrows: [first, middle, last],
      paged: true,
    },
  ])(
    "$count розділів із закріпленим — він першим, решта групами по 3",
    ({ count, groups, arrows, paged }): void => {
      expect(navShape(createVm(count, true))).toEqual({ pinned: "/s1", groups, arrows, paged });
    },
  );

  it.each([
    { pathname: "/s1", group: 0 },
    { pathname: "/s4", group: 0 },
    { pathname: "/s5", group: 1 },
    { pathname: "/s7/item-1", group: 1 },
    // `/s10` не вкладена адреса `/s1`.
    { pathname: "/s10", group: 2 },
    { pathname: "/s1x", group: null },
    { pathname: "/elsewhere", group: null },
  ])("без закріпленого: адреса $pathname — група $group", ({ pathname, group }): void => {
    const vm = createVm(10);
    expect(vm.activeNavGroup(belongingsNav(vm), pathname)).toBe(group);
  });

  it.each([
    // Закріплений розділ видно завжди: гортати не треба.
    { pathname: "/s1", group: null },
    { pathname: "/s1/item-1", group: null },
    { pathname: "/s4", group: 0 },
    { pathname: "/s5", group: 1 },
    { pathname: "/s10/item-1", group: 2 },
  ])("із закріпленим: адреса $pathname — група $group", ({ pathname, group }): void => {
    const vm = createVm(10, true);
    expect(vm.activeNavGroup(belongingsNav(vm), pathname)).toBe(group);
  });
});
