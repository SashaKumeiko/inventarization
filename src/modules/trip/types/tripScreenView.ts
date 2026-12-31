import type { SelectGroup } from "../../../shared/types/select.ts";
import type { TripDialogKind } from "./tripDialog.ts";

/** Список у шапці й на плашці. */
export interface TripListOption {
  id: string;
  name: string;
}

/** Дія меню, яка буває неактивною: тоді поруч підказка, чому. */
export interface TripMenuAction {
  enabled: boolean;
  hint: string | null;
}

/** Панель сторінки: назва, меню [⋯] чи підтвердження. */
export interface TripDialogView {
  kind: TripDialogKind;
  title: string;
  /** Назва в полі на початку: порожня для нового списку, поточна — для перейменування. */
  name: string;
  /** Меню архівного списку: «Розархівувати» і «Видалити». */
  archived: boolean;
  archive: TripMenuAction;
  /** Питання підтвердження видалення чи заміни найстарішого в архіві. */
  question: string | null;
  /** Store відхилив дію: списки щойно змінилися. */
  refused: string | null;
}

export interface TripScreenView {
  /** «В дорогу», якщо в адресі сторінки розділу немає або він прихований чи невідомий. */
  redirect: string | null;
  /**
   * Розділ, вміст якого під шапкою: «В дорогу» чи id розділу каталогу; `null` — перехід або
   * невідомий розділ, поки каталог завантажується (`content` — «loading»).
   */
  section: string | null;
  texts: {
    title: string;
    documentTitle: string;
    listLabel: string;
    newList: string;
    listActions: string;
    nameLabel: string;
    create: string;
    save: string;
    cancel: string;
    rename: string;
    archive: string;
    unarchive: string;
    copyList: string;
    delete: string;
    confirm: string;
    archivedBanner: string;
    empty: string;
    createList: string;
    loading: string;
    offline: string;
    retry: string;
    allPacked: string;
    archiveList: string;
  };
  /** Що на місці вмісту; `null` — помилка завантаження (`loadError`). */
  content: "loading" | "offline" | "empty" | "list" | null;
  loadError: string | null;
  writeError: string | null;
  /** Store відхилив дію без відкритої панелі (архівування з плашки): списки щойно змінилися. */
  refused: string | null;
  /** Активні — за назвою; архів — від нового до старого (REQ-TRIP-01). */
  /** Випадний список: групи «Активні» й «Архів», порожні — без групи. */
  listGroups: readonly SelectGroup<string>[];
  selected: (TripListOption & { archived: boolean }) | null;
  /** «Усе зібрано · Архівувати список» над «В дорогу»: активний список зібрано (REQ-TRIP-12). */
  allPacked: boolean;
  /**
   * Межа 10 активних: [+] і «Створити список» (REQ-TRIP-02), «Розархівувати» на плашці й у меню
   * (REQ-TRIP-13) неактивні з підказкою.
   */
  activeLimit: TripMenuAction;
  /** «Відкрити архів (N)» у порожньому стані; `null` — архів порожній (REQ-TRIP-14). */
  openArchive: string | null;
  nameMaxLength: number;
  dialog: TripDialogView | null;
}
