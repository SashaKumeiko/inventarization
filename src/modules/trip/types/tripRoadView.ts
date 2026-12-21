import type { ListSearchView } from "../../../shared/types/listSearch.ts";
import type { TagTone } from "../../../shared/types/badgeTone.ts";
import type { SortDirection } from "../../../shared/types/tableSort.ts";
import type { TripRoadSortColumn } from "./listSettings.ts";
import type { TripItemSection } from "./sections.ts";
import type { TripMenuAction } from "./tripScreenView.ts";
import type { TripRemoveView } from "./tripSectionView.ts";

/** Рядок «В дорогу»: позиція вибраного списку з її статусом і кількістю в цьому списку. */
export interface TripRoadRow {
  /** Id запису `${listId}_${itemId}`: ключ рядка й id для пошуку. */
  id: string;
  listId: string;
  itemId: string;
  name: string;
  categoryLabel: string;
  categoryTone: TagTone;
  /** «У валізі»; інакше — «Взяти». */
  packed: boolean;
  /** Незмінна назва чекбокса для читача екрана; стан — сам чекбокс. */
  packedLabel: string;
  quantity: number;
  /** Кількість для показу. */
  quantityText: string;
  /** Розділ «Валізи» позиції; `null` — `module` невідомий (іконки немає). */
  section: TripItemSection | null;
  sectionLabel: string;
  removeLabel: string;
}

/** Питання «Очистити відмітки?» для вибраного списку. */
export interface TripClearView {
  question: string;
}

/** Знімок розділу «В дорогу» (TRIP-04). */
export interface TripRoadView {
  texts: {
    title: string;
    nameLabel: string;
    categoryLabel: string;
    packedLabel: string;
    quantityColumn: string;
    quantityLabel: string;
    sectionLabel: string;
    removeLabel: string;
    empty: string;
    addItems: string;
    clear: string;
    clearTitle: string;
    removeTitle: string;
    remove: string;
    cancel: string;
    settingsLabel: string;
    settingsTitle: string;
    addingSettingsLabel: string;
    addOnlyToSelected: string;
    done: string;
  };
  /** За вибраним стовпцем, за рівності — за назвою; типово «Взяти» зверху, далі «У валізі». */
  rows: readonly TripRoadRow[];
  /** `null` — списку немає (шапка показує порожній стан сторінки). */
  content: "table" | "empty" | null;
  search: ListSearchView | null;
  sortBy: TripRoadSortColumn;
  sortDirection: SortDirection;
  /** Додавати кнопкою «Не беремо» одразу лише у вибраний список. */
  addOnlyToSelected: boolean;
  /** Архівний список лише для перегляду: чекбокси, кількість і «Прибрати» неактивні (REQ-TRIP-13). */
  readOnly: boolean;
  /** «Очистити»: неактивне в архіві й коли нічого не відмічено — з підказкою. */
  clear: TripMenuAction;
  /** Store відхилив останню дію (списки щойно змінилися); `null` — ні. */
  refused: string | null;
  remove: TripRemoveView | null;
  confirmClear: TripClearView | null;
}
