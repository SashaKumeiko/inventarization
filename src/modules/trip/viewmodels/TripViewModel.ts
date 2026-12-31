import { createStore, type StoreApi } from "zustand/vanilla";
import type { SelectOption } from "../../../shared/types/select.ts";
import { uk } from "../../../shared/i18n/uk.ts";
import { itemNameError } from "../../../shared/utils/itemValidators.ts";
import { ViewModel, type ViewSource } from "../../../shared/viewmodel/ViewModel.ts";
import { type CatalogStore, pickSection } from "../../catalog/index.ts";
import {
  ACTIVE_TRIP_LISTS_MAX,
  ARCHIVED_TRIP_LISTS_MAX,
  TRIP_LIST_NAME_MAX_LENGTH,
} from "../consts/limits.ts";
import { TRIP_START_PATH } from "../consts/paths.ts";
import { TRIP_ROAD_SECTION } from "../consts/sections.ts";
import type { TripEntry } from "../entities/tripEntry.ts";
import type { TripList } from "../entities/tripList.ts";
import type { TripSelectionStore } from "../stores/TripSelectionStore.ts";
import type { TripStore } from "../stores/TripStore.ts";
import type { TripDialogKind, TripDialogState } from "../types/tripDialog.ts";
import type {
  TripDialogView,
  TripListOption,
  TripMenuAction,
  TripScreenView,
} from "../types/tripScreenView.ts";
import { activeListsByName, findSelectedList } from "../utils/selectedList.ts";
import { tripSections } from "../utils/tripSections.ts";

interface Connectivity extends ViewSource {
  getState: () => { online: boolean };
}

type Store = Pick<
  TripStore,
  | "state"
  | "retry"
  | "createList"
  | "copyList"
  | "renameList"
  | "archiveList"
  | "unarchiveList"
  | "deleteList"
>;

const CLOSED: TripDialogState = { kind: null, listId: null, refused: false };

const ENABLED: TripMenuAction = { enabled: true, hint: null };

/** Розділ за адресою сторінки. */
interface AddressSection {
  /** «В дорогу» чи id видимого розділу каталогу; `null` — такого розділу немає. */
  id: string | null;
  title: string;
  /** Розділ може виявитися власним: каталог ще завантажується. */
  waiting: boolean;
}

/** Списки, розкладені для сторінки: активні за назвою, архів — від нового до старого. */
interface Groups {
  active: readonly TripList[];
  archived: readonly TripList[];
}

/**
 * Сторінка «Валіза» (TRIP-02): вибір списку (збережений на телефоні), «Новий список» і меню [⋯] —
 * перейменування, архівування, розархівування й видалення з підтвердженням (REQ-TRIP-01, 02, 12,
 * 13, 14). Ліміти й «зібраний список» перевіряє і store; тут — те, що бачить людина: неактивні
 * дії з підказками й найстаріший архівний список, який замінить двадцять перший. Розділ — параметр
 * адреси (TRIP-03), його назва й видимість — з каталогу (ADR-041): шапка зі списком стоїть над
 * вмістом будь-якого розділу, а вміст розділу з позиціями рахує `TripSectionViewModel`. Новий
 * розділ — новий екземпляр, тож відкрита панель закривається.
 */
export class TripViewModel extends ViewModel<TripScreenView, [section: string | undefined]> {
  private readonly store: Store;
  private readonly selection: Pick<TripSelectionStore, "state" | "select">;
  private readonly connectivity: Connectivity;
  private readonly catalog: CatalogStore["state"];
  private readonly dialog: StoreApi<TripDialogState>;
  /** Id розділу з адреси. */
  private readonly sectionId: string | undefined;

  constructor(
    store: Store,
    selection: Pick<TripSelectionStore, "state" | "select">,
    connectivity: Connectivity,
    catalog: CatalogStore["state"],
    sectionId: string | undefined,
  ) {
    const dialog = createStore<TripDialogState>()((): TripDialogState => CLOSED);
    super([store.state, selection.state, connectivity, catalog, dialog]);
    this.store = store;
    this.selection = selection;
    this.connectivity = connectivity;
    this.dialog = dialog;
    this.catalog = catalog;
    this.sectionId = sectionId;
  }

  protected createView(): TripScreenView {
    const { lists, entries, loading, awaitingServer, loadFailed, writeFailed } =
      this.store.state.getState();
    const groups = this.groups(lists);
    const selected = this.selectedList(lists);
    const { online } = this.connectivity.getState();
    const failed = loadFailed && online;
    const offline = !online && (awaitingServer || loadFailed);
    const t = uk.trip;
    const section = this.addressSection();
    return {
      redirect: section.id === null && !section.waiting ? TRIP_START_PATH : null,
      section: section.id,
      texts: {
        title: t.title,
        documentTitle: t.documentTitle(section.title),
        listLabel: t.listLabel,
        newList: t.newList,
        listActions: t.listActions,
        nameLabel: t.nameLabel,
        create: t.create,
        save: t.save,
        cancel: t.cancel,
        rename: t.rename,
        archive: t.archive,
        unarchive: t.unarchive,
        copyList: t.copyList,
        delete: t.delete,
        confirm: t.confirm,
        archivedBanner: t.archivedBanner,
        empty: t.emptyMessage,
        createList: t.createList,
        loading: t.loading,
        offline: t.offlineMessage,
        retry: t.retry,
        allPacked: t.allPacked,
        archiveList: t.archiveList,
      },
      content: this.content(loading || section.waiting, selected !== undefined, failed, offline),
      loadError: failed ? t.loadFailed : null,
      writeError: writeFailed ? t.writeFailed : null,
      refused: this.pageRefused() ? t.refused : null,
      listGroups: [
        { label: t.activeGroup, options: groups.active.map(selectOption) },
        { label: t.archiveGroup, options: groups.archived.map(selectOption) },
      ].filter(({ options }): boolean => options.length > 0),
      selected: selected ? { ...option(selected), archived: selected.archivedAt !== null } : null,
      allPacked:
        section.id === TRIP_ROAD_SECTION &&
        selected?.archivedAt === null &&
        this.isPacked(selected.id, entries),
      activeLimit: this.activeLimit(groups),
      openArchive: groups.archived.length > 0 ? t.openArchive(groups.archived.length) : null,
      nameMaxLength: TRIP_LIST_NAME_MAX_LENGTH,
      dialog: this.dialogView(lists, entries, groups),
    };
  }

  /**
   * Правило «Запасів» і «Речей» (`pickSection`), але замість першого видимого — завжди «В дорогу»,
   * тож адреса без розділу каталогу не чекає.
   */
  private addressSection(): AddressSection {
    if (this.sectionId === TRIP_ROAD_SECTION) {
      return { id: TRIP_ROAD_SECTION, title: uk.trip.sections.road, waiting: false };
    }
    const { sections, loading } = this.catalog.getState();
    const { section, placeholder } = pickSection(tripSections(sections), loading, this.sectionId);
    return {
      id: section?.id ?? null,
      title: section?.name ?? uk.trip.title,
      waiting: this.sectionId !== undefined && placeholder === "loading",
    };
  }

  readonly retry = (): void => this.store.retry();

  readonly select = (listId: string): void => this.selection.select(listId);

  /** «Відкрити архів (N)»: найновіший архівний список (REQ-TRIP-14). */
  readonly openArchive = (): void => {
    const newest = this.groups(this.store.state.getState().lists).archived[0];
    if (newest) {
      this.selection.select(newest.id);
    }
  };

  readonly openCreate = (): void => this.dialog.setState({ ...CLOSED, kind: "create" });

  /** Панель копіювання списку в новий активний; оригінал лишається в архіві. */
  readonly openCopy = (listId: string): void => {
    if (this.store.state.getState().lists.some(({ id }): boolean => id === listId)) {
      this.dialog.setState({ kind: "copy", listId, refused: false });
    }
  };

  /** Меню [⋯] вибраного списку; панель пам'ятає саме цей список, навіть якщо вибір зміниться. */
  readonly openMenu = (): void => {
    const { lists } = this.store.state.getState();
    const selected = this.selectedList(lists);
    if (selected) {
      this.dialog.setState({ kind: "menu", listId: selected.id, refused: false });
    }
  };

  readonly closeDialog = (): void => this.dialog.setState(CLOSED);

  readonly requestRename = (): void => this.step("rename");

  readonly requestDelete = (): void => this.step("confirmDelete");

  /**
   * «Архівувати» в меню: поки в архіві менше 20 — одразу; інакше спершу питання про
   * найстаріший (REQ-TRIP-12).
   */
  readonly requestArchive = (): void => {
    const { lists } = this.store.state.getState();
    if (this.archiveFull(lists)) {
      this.step("confirmArchive");
    } else {
      this.archive(false);
    }
  };

  /**
   * Назва нового чи перейменованого списку: 1–40 символів, як у store. Повертає текст помилки
   * або `null`, і тоді панель закривається. Новий список одразу вибраний (REQ-TRIP-14).
   */
  readonly saveName = (value: string): string | null => {
    const name = value.trim();
    const nameError = itemNameError(name, uk.trip, TRIP_LIST_NAME_MAX_LENGTH);
    if (nameError !== null) return nameError;
    const { kind, listId } = this.dialog.getState();
    if (kind === "create") {
      const created = this.store.createList(name);
      if (created === null) return uk.trip.refused;
      this.selection.select(created);
    } else if (kind === "copy" && listId !== null) {
      const created = this.store.copyList(listId, name);
      if (created === null) return uk.trip.refused;
      this.selection.select(created);
    } else if (listId !== null && !this.store.renameList(listId, name)) {
      return uk.trip.refused;
    }
    this.closeDialog();
    return null;
  };

  /**
   * «Архівувати список» на плашці «Усе зібрано» (REQ-TRIP-12): архівує вибраний список одразу, без
   * меню [⋯]. Лише коли архів заповнено, відкривається питання про найстаріший — те саме, що з
   * меню. Відмову store показує повідомлення під шапкою (`refused`), а не меню.
   */
  readonly archiveSelected = (): void => {
    const { lists } = this.store.state.getState();
    const selected = this.selectedList(lists);
    if (!selected) return;
    if (this.archiveFull(lists)) {
      this.dialog.setState({ kind: "confirmArchive", listId: selected.id, refused: false });
    } else {
      this.dialog.setState({ ...CLOSED, refused: !this.archiveList(selected.id, false) });
    }
  };

  /** Видаляє список меню лише після підтвердження. */
  readonly confirmDelete = (): void => {
    const { kind, listId } = this.dialog.getState();
    if (kind === "confirmDelete" && listId !== null) {
      this.finish(this.store.deleteList(listId));
    }
  };

  /**
   * Підтвердження заміни: найстаріший архівний рахується знову — той, що в питанні зараз. Якщо
   * архів тим часом звільнився, питання вже без заміни, і нічого не видаляється.
   */
  readonly confirmArchive = (): void => {
    if (this.dialog.getState().kind === "confirmArchive") {
      this.archive(this.archiveFull(this.store.state.getState().lists));
    }
  };

  /** «Розархівувати» на плашці архівного списку (REQ-TRIP-13). */
  readonly unarchive = (listId: string): void => {
    this.store.unarchiveList(listId);
  };

  /** «Розархівувати» в меню архівного списку. */
  readonly unarchiveMenuList = (): void => {
    const { listId } = this.dialog.getState();
    if (listId !== null) {
      this.finish(this.store.unarchiveList(listId));
    }
  };

  /** Архівує список панелі (меню чи питання про найстаріший); відмову панель пояснює. */
  private archive(replace: boolean): void {
    const { listId } = this.dialog.getState();
    if (listId !== null) {
      this.finish(this.archiveList(listId, replace));
    }
  }

  /**
   * Архівує список, з `replace` — замість найстарішого в архіві. Список переходить у групу
   * «Архів», а вибір — на перший активний або порожній стан з «Відкрити архів». `false` — store
   * відхилив дію.
   */
  private archiveList(listId: string, replace: boolean): boolean {
    const oldest = replace
      ? this.groups(this.store.state.getState().lists).archived.at(-1)
      : undefined;
    const archived = this.store.archiveList(listId, oldest?.id);
    if (archived) {
      this.selection.select(null);
    }
    return archived;
  }

  private archiveFull(lists: readonly TripList[]): boolean {
    return this.groups(lists).archived.length >= ARCHIVED_TRIP_LISTS_MAX;
  }

  private step(kind: TripDialogKind): void {
    this.dialog.setState({ ...this.dialog.getState(), kind, refused: false });
  }

  /** Прийнята дія закриває панель; відхилена лишає її з поясненням. */
  private finish(accepted: boolean): void {
    if (accepted) {
      this.closeDialog();
    } else {
      this.dialog.setState({ ...this.dialog.getState(), refused: true });
    }
  }

  private groups(lists: readonly TripList[]): Groups {
    return {
      active: activeListsByName(lists),
      archived: lists
        .filter(({ archivedAt }): boolean => archivedAt !== null)
        .toSorted(
          (a, b): number => (b.archivedAt?.getTime() ?? 0) - (a.archivedAt?.getTime() ?? 0),
        ),
    };
  }

  /** Збережений вибір, якщо такий список є; інакше перший активний (REQ-TRIP-01). */
  private selectedList(lists: readonly TripList[]): TripList | undefined {
    return findSelectedList(lists, this.selection.state.getState().listId);
  }

  /** Новий список і розархівування неактивні, коли активних 10 (REQ-TRIP-02, REQ-TRIP-13). */
  private activeLimit({ active }: Groups): TripMenuAction {
    return active.length < ACTIVE_TRIP_LISTS_MAX
      ? ENABLED
      : { enabled: false, hint: uk.trip.limitHint };
  }

  /** Зібраний список: є хоча б одна позиція, і всі «у валізі» (REQ-TRIP-12, як у store). */
  private isPacked(listId: string, entries: readonly TripEntry[]): boolean {
    const own = entries.filter((entry): boolean => entry.listId === listId);
    return own.length > 0 && own.every(({ status }): boolean => status === "packed");
  }

  /** Відмова без відкритої панелі: store відхилив архівування з плашки «Усе зібрано». */
  private pageRefused(): boolean {
    const { kind, refused } = this.dialog.getState();
    return kind === null && refused;
  }

  /** Панель до списку, якого вже немає (видалила інша людина), закривається. */
  private dialogView(
    lists: readonly TripList[],
    entries: readonly TripEntry[],
    groups: Groups,
  ): TripDialogView | null {
    const { kind, listId, refused } = this.dialog.getState();
    if (kind === null) return null;
    const list = lists.find(({ id }): boolean => id === listId);
    if (kind !== "create" && !list) return null;
    const t = uk.trip;
    const oldest = groups.archived.at(-1);
    const full = groups.archived.length >= ARCHIVED_TRIP_LISTS_MAX;
    const titles: Record<TripDialogKind, string> = {
      create: t.newList,
      copy: t.copyTitle,
      menu: list?.name ?? "",
      rename: t.rename,
      confirmDelete: t.deleteTitle,
      confirmArchive: full ? t.archiveFullTitle : t.archiveTitle,
    };
    const questions: Partial<Record<TripDialogKind, string>> = {
      confirmDelete: t.deleteQuestion(list?.name ?? ""),
      confirmArchive: full
        ? t.archiveFullQuestion(ARCHIVED_TRIP_LISTS_MAX, oldest?.name ?? "")
        : t.archiveQuestion(list?.name ?? ""),
    };
    return {
      kind,
      title: titles[kind],
      name:
        kind === "rename"
          ? (list?.name ?? "")
          : kind === "copy" && list
            ? copyListName(list.name)
            : "",
      archived: list !== undefined && list.archivedAt !== null,
      archive:
        list && this.isPacked(list.id, entries) ? ENABLED : { enabled: false, hint: t.archiveHint },
      question: questions[kind] ?? null,
      refused: refused ? t.refused : null,
    };
  }

  private content(
    loading: boolean,
    hasList: boolean,
    failed: boolean,
    offline: boolean,
  ): TripScreenView["content"] {
    if (!loading) return hasList ? "list" : "empty";
    if (failed) return null;
    return offline ? "offline" : "loading";
  }
}

function option({ id, name }: TripList): TripListOption {
  return { id, name };
}

function selectOption({ id, name }: TripList): SelectOption<string> {
  return { value: id, label: name };
}

/** Назва копії списку з суфіксом « (копія)», обрізана до `TRIP_LIST_NAME_MAX_LENGTH` символів. */
function copyListName(sourceName: string): string {
  const suffix = uk.trip.copySuffix;
  const maxBase = TRIP_LIST_NAME_MAX_LENGTH - Array.from(suffix).length;
  const base = Array.from(sourceName).slice(0, maxBase).join("").trimEnd();
  return `${base}${suffix}`;
}
