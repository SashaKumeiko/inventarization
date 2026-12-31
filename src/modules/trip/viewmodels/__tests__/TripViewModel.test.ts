import { afterEach, describe, expect, it, vi } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import {
  archivedTripListDocument,
  createTestTrip,
  tripEntryDocument,
  tripListDocument,
} from "./testTrip.ts";
import type { CatalogSection, CatalogSections } from "../../../catalog/index.ts";
import { TRIP_START_PATH } from "../../consts/paths.ts";
import { TripViewModel } from "../TripViewModel.ts";

/** `count` архівних списків: `a0` — найстаріший («Архів 0»), далі — щодня новіший. */
function archivedLists(count: number): Record<string, unknown> {
  return Object.fromEntries(
    Array.from({ length: count }, (_, index): [string, unknown] => [
      `a${index}`,
      archivedTripListDocument(
        `2026-11-${String(index + 1).padStart(2, "0")}T00:00:00Z`,
        `Архів ${index}`,
      ),
    ]),
  );
}

/** `count` активних списків `l0`…: «Список 0»… */
function activeLists(count: number): Record<string, unknown> {
  return Object.fromEntries(
    Array.from({ length: count }, (_, index): [string, unknown] => [
      `l${index}`,
      { ...tripListDocument, name: `Список ${index}` },
    ]),
  );
}

/** «Аптечка» каталогу зі змінами `changes`. */
function patchPharmacy(
  { stocks }: CatalogSections,
  changes: Partial<CatalogSection>,
): Partial<CatalogSections> {
  return {
    stocks: stocks.map((section): CatalogSection =>
      section.id === "pharmacy" ? { ...section, ...changes } : section,
    ),
  };
}

describe("TripViewModel", (): void => {
  afterEach((): void => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("поки дані не прийшли — завантаження; далі активні за назвою, архів від нового до старого", (): void => {
    const test = createTestTrip();
    const vm = test.createViewModel();
    expect(vm.getSnapshot().content).toBe("loading");

    test.load({
      l1: { ...tripListDocument, name: "Море" },
      l2: { ...tripListDocument, name: "Гори" },
      a1: archivedTripListDocument("2026-10-01T00:00:00Z", "Старий"),
      a2: archivedTripListDocument("2026-12-01T00:00:00Z", "Новий"),
    });

    const view = vm.getSnapshot();
    expect(view.content).toBe("list");
    expect(view.listGroups).toEqual([
      {
        label: uk.trip.activeGroup,
        options: [
          { value: "l2", label: "Гори" },
          { value: "l1", label: "Море" },
        ],
      },
      {
        label: uk.trip.archiveGroup,
        options: [
          { value: "a2", label: "Новий" },
          { value: "a1", label: "Старий" },
        ],
      },
    ]);
    expect(view.selected).toEqual({ id: "l2", name: "Гори", archived: false });
  });

  it("вибір зберігається; вибраний список видалили — перший активний, а без активних — порожній стан", (): void => {
    const test = createTestTrip();
    test.createViewModel().select("l1");
    const vm = test.createViewModel();
    test.load({
      l1: { ...tripListDocument, name: "Море" },
      l2: { ...tripListDocument, name: "Гори" },
      a1: archivedTripListDocument("2026-12-01T00:00:00Z"),
    });
    expect(vm.getSnapshot().selected?.id).toBe("l1");

    test.notify("lists", {
      l2: { ...tripListDocument, name: "Гори" },
      a1: archivedTripListDocument("2026-12-01T00:00:00Z"),
    });
    expect(vm.getSnapshot().selected?.id).toBe("l2");

    test.notify("lists", { a1: archivedTripListDocument("2026-12-01T00:00:00Z") });
    expect(vm.getSnapshot()).toMatchObject({
      content: "empty",
      selected: null,
      openArchive: uk.trip.openArchive(1),
    });
  });

  it("«Відкрити архів» вибирає найновіший архівний список із плашкою «Розархівувати»", (): void => {
    const test = createTestTrip();
    const vm = test.createViewModel();
    test.load(archivedLists(3));

    vm.openArchive();

    expect(vm.getSnapshot()).toMatchObject({
      content: "list",
      selected: { id: "a2", archived: true },
      activeLimit: { enabled: true, hint: null },
    });
    vm.unarchive("a2");
    expect(test.api.unarchiveList).toHaveBeenCalledWith("h1", "a2", "u1");
  });

  it("новий список: назва 1–40 символів без пробілів по краях, після створення вибраний", (): void => {
    const test = createTestTrip();
    const vm = test.createViewModel();
    test.load({ l1: tripListDocument });
    vm.openCreate();
    expect(vm.getSnapshot().dialog).toMatchObject({ kind: "create", title: uk.trip.newList });

    expect(vm.saveName("   ")).toBe(uk.trip.nameRequired);
    expect(vm.saveName("я".repeat(41))).toBe(uk.trip.nameTooLong);
    expect(test.api.createList).not.toHaveBeenCalled();

    expect(vm.saveName("  Карпати ")).toBeNull();

    expect(test.api.createList).toHaveBeenCalledWith("h1", "new", {
      name: "Карпати",
      archivedAt: null,
      updatedBy: "u1",
    });
    expect(test.selection.state.getState().listId).toBe("new");
    expect(vm.getSnapshot().dialog).toBeNull();
  });

  it("коли активних 10, «Новий список» і «Розархівувати» неактивні з підказкою", (): void => {
    const test = createTestTrip();
    const vm = test.createViewModel();
    test.load({ ...activeLists(10), ...archivedLists(1) });

    expect(vm.getSnapshot().activeLimit).toEqual({ enabled: false, hint: uk.trip.limitHint });
    vm.select("a0");
    vm.openMenu();
    expect(vm.getSnapshot().dialog).toMatchObject({ archived: true });
  });

  it("перейменування з меню показує поточну назву й пише нову", (): void => {
    const test = createTestTrip();
    const vm = test.createViewModel();
    test.load({ l1: tripListDocument });

    vm.openMenu();
    expect(vm.getSnapshot().dialog).toMatchObject({ kind: "menu", title: "Море", archived: false });
    vm.requestRename();
    expect(vm.getSnapshot().dialog).toMatchObject({ kind: "rename", name: "Море" });

    expect(vm.saveName("Карпати")).toBeNull();
    expect(test.api.renameList).toHaveBeenCalledWith("h1", "l1", "Карпати", "u1");
    expect(vm.getSnapshot().dialog).toBeNull();
  });

  it("«Архівувати» лише для зібраного списку; вибір переходить на перший активний", (): void => {
    const test = createTestTrip();
    const vm = test.createViewModel();
    const archiveList = vi.spyOn(test.store, "archiveList");
    test.load(
      { l1: tripListDocument },
      {
        l1_i1: tripEntryDocument("l1", "i1", { status: "packed" }),
        l1_i2: tripEntryDocument("l1", "i2"),
      },
    );
    vm.openMenu();
    expect(vm.getSnapshot().dialog?.archive).toEqual({
      enabled: false,
      hint: uk.trip.archiveHint,
    });

    test.notify("entries", {
      l1_i1: tripEntryDocument("l1", "i1", { status: "packed" }),
      l1_i2: tripEntryDocument("l1", "i2", { status: "packed" }),
    });
    expect(vm.getSnapshot().dialog?.archive).toEqual({ enabled: true, hint: null });
    vm.requestArchive();

    expect(archiveList).toHaveBeenCalledWith("l1", undefined);
    expect(test.api.archiveList).toHaveBeenCalledWith("h1", "l1", "u1", null);
    expect(test.selection.state.getState().listId).toBeNull();
    expect(vm.getSnapshot().dialog).toBeNull();
  });

  it("двадцять перший в архіві: питання з найстарішим, видалення лише після підтвердження", (): void => {
    const test = createTestTrip();
    const vm = test.createViewModel();
    test.load(
      { l1: tripListDocument, ...archivedLists(20) },
      {
        l1_i1: tripEntryDocument("l1", "i1", { status: "packed" }),
        a0_i1: tripEntryDocument("a0", "i1", { status: "packed" }),
      },
    );
    vm.openMenu();
    vm.requestArchive();

    expect(vm.getSnapshot().dialog).toMatchObject({
      kind: "confirmArchive",
      question: uk.trip.archiveFullQuestion(20, "Архів 0"),
    });
    expect(test.api.archiveList).not.toHaveBeenCalled();

    vm.closeDialog();
    vm.confirmArchive();
    expect(test.api.archiveList).not.toHaveBeenCalled();

    vm.openMenu();
    vm.requestArchive();
    vm.confirmArchive();
    expect(test.api.archiveList).toHaveBeenCalledWith("h1", "l1", "u1", {
      listId: "a0",
      entryIds: ["a0_i1"],
    });
  });

  it("плашка «Усе зібрано» — лише в «В дорогу» зібраного активного списку; зникає зі знятою відміткою", (): void => {
    const test = createTestTrip();
    const vm = test.createViewModel();
    const packed = {
      l1_i1: tripEntryDocument("l1", "i1", { status: "packed" }),
      l1_i2: tripEntryDocument("l1", "i2", { status: "packed" }),
    };
    test.load({ l1: tripListDocument }, { ...packed, l1_i2: tripEntryDocument("l1", "i2") });
    expect(vm.getSnapshot().allPacked).toBe(false);

    test.notify("entries", packed);
    expect(vm.getSnapshot().allPacked).toBe(true);
    expect(test.createViewModel("clothes").getSnapshot().allPacked).toBe(false);

    test.notify("entries", { ...packed, l1_i1: tripEntryDocument("l1", "i1") });
    expect(vm.getSnapshot().allPacked).toBe(false);

    test.notify("entries", {});
    expect(vm.getSnapshot().allPacked).toBe(false);
  });

  it("«Архівувати список» на плашці: вибір переходить на перший активний", (): void => {
    const test = createTestTrip();
    const vm = test.createViewModel();
    test.load(
      { l1: tripListDocument, l2: { ...tripListDocument, name: "Гори" } },
      { l1_i1: tripEntryDocument("l1", "i1", { status: "packed" }) },
    );
    test.selection.select("l1");
    vm.archiveSelected();

    expect(test.api.archiveList).toHaveBeenCalledWith("h1", "l1", "u1", null);
    expect(test.selection.state.getState().listId).toBeNull();
    expect(vm.getSnapshot().dialog).toBeNull();
    expect(vm.getSnapshot().refused).toBeNull();
  });

  it("відмову «Архівувати список» на плашці видно під шапкою, а меню [⋯] не відкривається", (): void => {
    const test = createTestTrip();
    const vm = test.createViewModel();
    // Інша людина щойно зняла відмітку: список уже не зібраний, і store відхиляє архівування.
    test.load({ l1: tripListDocument }, { l1_i1: tripEntryDocument("l1", "i1") });
    vm.archiveSelected();

    expect(test.api.archiveList).not.toHaveBeenCalled();
    expect(vm.getSnapshot()).toMatchObject({ dialog: null, refused: uk.trip.refused });

    vm.openMenu();
    expect(vm.getSnapshot()).toMatchObject({
      dialog: { kind: "menu", refused: null },
      refused: null,
    });
  });

  it("«Архівувати список» на плашці при повному архіві питає про найстаріший", (): void => {
    const test = createTestTrip();
    const vm = test.createViewModel();
    test.load(
      { l1: tripListDocument, ...archivedLists(20) },
      { l1_i1: tripEntryDocument("l1", "i1", { status: "packed" }) },
    );
    vm.archiveSelected();

    expect(vm.getSnapshot().dialog).toMatchObject({
      kind: "confirmArchive",
      question: uk.trip.archiveFullQuestion(20, "Архів 0"),
    });
    expect(test.api.archiveList).not.toHaveBeenCalled();

    vm.confirmArchive();
    expect(test.api.archiveList).toHaveBeenCalledWith("h1", "l1", "u1", {
      listId: "a0",
      entryIds: [],
    });
  });

  it("архів звільнився, поки питання відкрите: питання без заміни, нічого не видаляється", (): void => {
    const test = createTestTrip();
    const vm = test.createViewModel();
    const archiveList = vi.spyOn(test.store, "archiveList");
    const nineteen = archivedLists(20);
    delete nineteen.a5;
    const entries = { l1_i1: tripEntryDocument("l1", "i1", { status: "packed" }) };
    test.load({ l1: tripListDocument, ...archivedLists(20) }, entries);
    vm.openMenu();
    vm.requestArchive();

    test.notify("lists", { l1: tripListDocument, ...nineteen });

    expect(vm.getSnapshot().dialog).toMatchObject({
      kind: "confirmArchive",
      title: uk.trip.archiveTitle,
      question: uk.trip.archiveQuestion("Море"),
    });
    vm.confirmArchive();
    expect(archiveList).toHaveBeenCalledWith("l1", undefined);
    expect(test.api.archiveList).toHaveBeenCalledWith("h1", "l1", "u1", null);
  });

  it("видалення — лише після підтвердження, разом із записами списку", (): void => {
    const test = createTestTrip();
    const vm = test.createViewModel();
    test.load({ l1: tripListDocument }, { l1_i1: tripEntryDocument("l1", "i1") });
    vm.openMenu();
    vm.confirmDelete();
    expect(test.api.deleteList).not.toHaveBeenCalled();

    vm.requestDelete();
    expect(vm.getSnapshot().dialog?.question).toBe(uk.trip.deleteQuestion("Море"));
    vm.confirmDelete();

    expect(test.api.deleteList).toHaveBeenCalledWith("h1", { listId: "l1", entryIds: ["l1_i1"] });
    expect(vm.getSnapshot().dialog).toBeNull();
  });

  it("список меню видалила інша людина — панель закривається, а не переходить на інший", (): void => {
    const test = createTestTrip();
    const vm = test.createViewModel();
    test.load({ l1: tripListDocument, l2: { ...tripListDocument, name: "Гори" } });
    vm.openMenu();
    vm.requestDelete();

    test.notify("lists", { l1: tripListDocument });

    expect(vm.getSnapshot().dialog).toBeNull();
    vm.confirmDelete();
    expect(test.api.deleteList).not.toHaveBeenCalled();
  });

  it("помилка завантаження — текст і «Спробувати ще»; без мережі — пояснення", async (): Promise<void> => {
    const test = createTestTrip();
    const vm = test.createViewModel();
    test.fail("lists");
    await vi.waitFor((): void => {
      expect(test.api.subscribeLists).toHaveBeenCalledTimes(2);
    });
    test.fail("lists");

    expect(vm.getSnapshot()).toMatchObject({ content: null, loadError: uk.trip.loadFailed });
    test.connectivity.setState({ online: false });
    expect(vm.getSnapshot()).toMatchObject({ content: "offline", loadError: null });

    vm.retry();
    expect(test.api.subscribeLists).toHaveBeenCalledTimes(3);
  });

  it("сервер відхилив зміну — повідомлення на сторінці", async (): Promise<void> => {
    const test = createTestTrip();
    const vm = test.createViewModel();
    test.load({ l1: tripListDocument });
    test.api.renameList.mockRejectedValueOnce(new Error("permission-denied"));
    vi.spyOn(console, "error").mockImplementation((): void => {});
    vm.openMenu();
    vm.requestRename();
    vm.saveName("Карпати");

    await vi.waitFor((): void => {
      expect(vm.getSnapshot().writeError).toBe(uk.trip.writeFailed);
    });
  });

  it.each([undefined, "unknown"])(
    "адреса без розділу чи з невідомим (%s) веде на «В дорогу»",
    (section): void => {
      const test = createTestTrip();
      // Без розділу — напряму: помічник тесту за замовчуванням відкриває «В дорогу».
      const vm = new TripViewModel(
        test.store,
        test.selection,
        test.connectivity,
        test.catalog,
        section,
      );

      expect(vm.getSnapshot()).toMatchObject({ redirect: TRIP_START_PATH, section: null });
    },
  );

  describe("розділ з каталогу", (): void => {
    const OWN_SECTION_ID = "Garage00000000000000";

    it("каталог завантажується: невідомий розділ чекає лоадером, а не веде на «В дорогу»", (): void => {
      const test = createTestTrip();
      test.catalog.setState({ loading: true });
      const vm = test.createViewModel(OWN_SECTION_ID);
      test.load({ l1: tripListDocument });
      expect(vm.getSnapshot()).toMatchObject({ redirect: null, section: null, content: "loading" });

      test.setSections((sections): Partial<CatalogSections> =>
        patchPharmacy(sections, { id: OWN_SECTION_ID, name: "Гараж" }),
      );
      expect(vm.getSnapshot()).toMatchObject({
        redirect: null,
        section: OWN_SECTION_ID,
        content: "list",
        texts: { documentTitle: uk.trip.documentTitle("Гараж") },
      });
    });

    it("завантажився без такого розділу — перехід на «В дорогу»", (): void => {
      const test = createTestTrip();
      test.catalog.setState({ loading: true });
      const vm = test.createViewModel(OWN_SECTION_ID);
      expect(vm.getSnapshot().redirect).toBeNull();

      test.catalog.setState({ loading: false });
      expect(vm.getSnapshot().redirect).toBe(TRIP_START_PATH);
    });

    it("«В дорогу», вбудований розділ і адреса без розділу каталогу не чекають", (): void => {
      const test = createTestTrip();
      test.catalog.setState({ loading: true });
      test.load({ l1: tripListDocument });

      expect(test.createViewModel().getSnapshot()).toMatchObject({
        section: "road",
        content: "list",
      });
      expect(test.createViewModel("pharmacy").getSnapshot().section).toBe("pharmacy");
      const vm = new TripViewModel(
        test.store,
        test.selection,
        test.connectivity,
        test.catalog,
        undefined,
      );
      expect(vm.getSnapshot().redirect).toBe(TRIP_START_PATH);
    });

    it("відкритий розділ сховали — перехід на «В дорогу»", (): void => {
      const test = createTestTrip();
      const vm = test.createViewModel("pharmacy");
      expect(vm.getSnapshot().redirect).toBeNull();

      test.setSections((sections): Partial<CatalogSections> =>
        patchPharmacy(sections, { hidden: true }),
      );

      expect(vm.getSnapshot().redirect).toBe(TRIP_START_PATH);
    });
  });

  it("розділ з адреси — у знімку й заголовку вкладки", (): void => {
    const vm = createTestTrip().createViewModel("pharmacy");

    expect(vm.getSnapshot()).toMatchObject({
      redirect: null,
      section: "pharmacy",
      texts: {
        documentTitle: uk.trip.documentTitle(uk.nav.pharmacy),
      },
    });
  });
});
