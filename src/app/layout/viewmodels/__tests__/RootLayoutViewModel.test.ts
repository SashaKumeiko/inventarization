import { describe, expect, it } from "vitest";
// oxlint-disable-next-line no-restricted-imports -- Сирі документи каталогу для справжніх схем потребують Timestamp з Firestore.
import { Timestamp } from "firebase/firestore";
import { DEFAULT_SECTION_IDS } from "../../../../modules/catalog/index.ts";
import { createAppModules } from "../../../composition/appModules.ts";
import { createFakeAppStores } from "../../../composition/__tests__/fakeAppStores.ts";
import { pageRouteId } from "../../../registry/pages.ts";
import type { PageId } from "../../../registry/types.ts";
import { RootLayoutViewModel } from "../RootLayoutViewModel.ts";

describe("RootLayoutViewModel", (): void => {
  it("нижньої панелі на сторінці немає, поки всі її розділи приховано в каталозі (ADR-039)", (): void => {
    const { stores, notifyCatalog } = createFakeAppStores();
    const vm = new RootLayoutViewModel(createAppModules(stores), stores.catalog.state);
    const hasBottomNav = (page: PageId): boolean =>
      vm.hasBottomNav(vm.getSnapshot(), [{ id: "0" }, { id: pageRouteId(page) }]);
    const hidden = {
      hidden: true,
      updatedAt: Timestamp.fromDate(new Date("2026-12-31T10:00:00Z")),
      updatedBy: "u1",
    };

    notifyCatalog(
      Object.fromEntries(
        DEFAULT_SECTION_IDS.belongings.map((id): [string, unknown] => [id, hidden]),
      ),
    );
    expect(hasBottomNav("belongings")).toBe(false);
    expect(hasBottomNav("stocks")).toBe(true);

    notifyCatalog({});
    expect(hasBottomNav("belongings")).toBe(true);
  });
});
