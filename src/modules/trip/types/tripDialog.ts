/** Відкрита панель сторінки «Валіза»: новий список, копія, меню [⋯] чи крок меню. */
export type TripDialogKind =
  | "create"
  | "copy"
  | "menu"
  | "rename"
  | "confirmDelete"
  | "confirmArchive";

/** Стан панелі viewmodel: список, до якого вона відкрита, і чи store відхилив останню дію. */
export interface TripDialogState {
  kind: TripDialogKind | null;
  /** Список меню; у «Новому списку» — `null`. */
  listId: string | null;
  /** Store відхилив останню дію; без відкритої панелі (`kind: null`) — дію з плашки. */
  refused: boolean;
}
