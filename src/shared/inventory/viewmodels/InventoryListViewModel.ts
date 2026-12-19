import { formatQuantity, parseQuantity } from "../../utils/quantity.ts";
import type { ItemEditorInput } from "../../types/itemChanges.ts";
import type { ItemEditorValues } from "../../types/itemChanges.ts";
import { changedItemFields } from "../../utils/changedItemFields.ts";
import { createItemEditorView } from "../../utils/createItemEditorView.ts";
import { uk } from "../../i18n/uk.ts";
import { createStore, type StoreApi } from "zustand/vanilla";
import { ITEM_NAME_MAX_LENGTH } from "../../../shared/consts/item.ts";
import { STATUSES } from "../../../shared/consts/status.ts";
import type { Status } from "../../../shared/types/status.ts";
import type { SortColumn } from "../../../shared/types/tableSort.ts";
import { nextStatus } from "../../../shared/utils/nextStatus.ts";
import { ViewModel, type ViewSource } from "../../../shared/viewmodel/ViewModel.ts";
import type { InventoryStore } from "../stores/InventoryStore.ts";
import type {
  InventoryListConfig,
  InventoryListItem,
  InventoryListSettings,
  InventoryListView,
} from "../types/list.ts";

export interface InventoryConnectivity extends ViewSource {
  getState: () => { online: boolean };
}

interface FrozenOrder {
  ids: readonly string[];
}

type AddStatus = "idle" | "adding" | "saved" | "syncing" | "offline";

interface AddFeedback {
  status: AddStatus;
  addedName: string | null;
  requestId: number;
}

const initialAddFeedback: AddFeedback = {
  status: "idle",
  addedName: null,
  requestId: 0,
};

interface SettingsSource {
  state: Omit<ViewSource, "getState"> & { getState: () => InventoryListSettings };
  update: (changes: Partial<InventoryListSettings>) => void;
}

const collator = new Intl.Collator("uk");
const ADD_SERVER_TIMEOUT_MS = 5_000;

const byName = (a: InventoryListItem<string>, b: InventoryListItem<string>): number =>
  collator.compare(a.name, b.name);
const byStatus = (a: InventoryListItem<string>, b: InventoryListItem<string>): number =>
  STATUSES.indexOf(b.status) - STATUSES.indexOf(a.status);

/** Спільна логіка екранів запасів. Категорії та підписи передає модуль. */
export class InventoryListViewModel<
  Category extends string,
  Item extends InventoryListItem<Category>,
> extends ViewModel<InventoryListView<Category>> {
  private readonly store: Pick<
    InventoryStore<Item, Category>,
    "state" | "add" | "setStatus" | "retry" | "updateItem" | "deleteItem"
  >;
  private readonly settingsStore: SettingsSource;
  private readonly connectivity: InventoryConnectivity;
  private readonly config: InventoryListConfig<Category>;
  private readonly frozenOrder: StoreApi<FrozenOrder>;
  private readonly selection: StoreApi<{ id: string | null; original: ItemEditorValues | null }>;
  private readonly addFeedback: StoreApi<AddFeedback>;

  constructor(
    store: Pick<
      InventoryStore<Item, Category>,
      "state" | "add" | "setStatus" | "retry" | "updateItem" | "deleteItem"
    >,
    settingsStore: SettingsSource,
    connectivity: InventoryConnectivity,
    config: InventoryListConfig<Category>,
  ) {
    const frozenOrder = createStore<FrozenOrder>()((): FrozenOrder => ({ ids: [] }));
    const selection = createStore<{ id: string | null; original: ItemEditorValues | null }>()(
      (): { id: string | null; original: ItemEditorValues | null } => ({
        id: null,
        original: null,
      }),
    );
    const addFeedback = createStore<AddFeedback>()((): AddFeedback => initialAddFeedback);
    super([store.state, settingsStore.state, connectivity, frozenOrder, selection, addFeedback]);
    this.selection = selection;
    this.addFeedback = addFeedback;
    this.store = store;
    this.settingsStore = settingsStore;
    this.connectivity = connectivity;
    this.config = config;
    this.frozenOrder = frozenOrder;
  }

  protected createView(): InventoryListView<Category> {
    const {
      items,
      loading,
      awaitingServer,
      loadFailed,
      rejectedName,
      rejectedStatusId,
      editFailed,
    } = this.store.state.getState();
    const settings = this.activeSettings();
    const compare = this.comparator(settings);
    const ordered = this.order(items, compare);
    const rejectedItem = items.find(({ id }): boolean => id === rejectedStatusId);
    const { online } = this.connectivity.getState();
    const failed = loadFailed && online;
    const offline = !online && (awaitingServer || loadFailed);
    const { texts, categories, labels, tones } = this.config;
    const addFeedback = this.addFeedback.getState();
    const selected = items.find((item): boolean => item.id === this.selection.getState().id);
    return {
      texts,
      editor: selected
        ? createItemEditorView(
            selected,
            categories.map((value): { value: Category; label: string } => ({
              value,
              label: labels[value],
            })),
          )
        : null,
      editError: editFailed ? uk.itemEditor.failed : null,
      nameMaxLength: ITEM_NAME_MAX_LENGTH,
      categories: categories.map((value): { value: Category; label: string } => ({
        value,
        label: labels[value],
      })),
      statuses: STATUSES.map((value): { value: Status; label: string } => ({
        value,
        label: this.statusLabel(value),
      })),
      rows: ordered.map(
        ({
          id,
          name,
          status,
          category,
          quantity,
        }): InventoryListView<Category>["rows"][number] => ({
          id,
          name,
          status,
          statusLabel: this.statusLabel(status),
          quantity,
          quantityLabel: formatQuantity(quantity),
          toggleLabel: texts.toggleStatus(
            name,
            this.statusLabel(status),
            this.statusLabel(nextStatus(status)),
          ),
          categoryLabel: labels[category],
          categoryTone: tones[category],
        }),
      ),
      content:
        items.length > 0
          ? "table"
          : failed
            ? null
            : offline
              ? "offline"
              : loading
                ? "loading"
                : "empty",
      loadError: failed ? texts.loadFailed : null,
      adding: addFeedback.status === "adding",
      addSuccess:
        addFeedback.addedName === null
          ? null
          : addFeedback.status === "offline"
            ? texts.addQueued(addFeedback.addedName)
            : addFeedback.status === "syncing"
              ? texts.addSyncing(addFeedback.addedName)
              : texts.addSucceeded(addFeedback.addedName),
      addError: rejectedName === null ? null : texts.addFailed(rejectedName),
      statusError: rejectedItem ? texts.statusFailed(rejectedItem.name) : null,
      settings,
      canSort: ordered.some((item, index): boolean => {
        const previous = ordered[index - 1];
        return previous !== undefined && compare(previous, item) > 0;
      }),
    };
  }

  private statusLabel(status: Item["status"]): string {
    return this.config.statuses[status];
  }

  readonly add = async (
    name: string,
    category: Category,
    status: Status = "ok",
  ): Promise<string | null> => {
    const trimmed = name.trim();
    if (trimmed === "") {
      return this.config.texts.nameRequired;
    }
    if (Array.from(trimmed).length > ITEM_NAME_MAX_LENGTH) {
      return this.config.texts.nameTooLong;
    }
    const requestId = this.addFeedback.getState().requestId + 1;
    const saved = this.store.add(trimmed, category, status);
    if (!this.connectivity.getState().online) {
      this.addFeedback.setState({
        status: "offline",
        addedName: trimmed,
        requestId,
      });
      return null;
    }
    this.addFeedback.setState({
      status: "adding",
      addedName: null,
      requestId,
    });
    let timer: ReturnType<typeof setTimeout> | undefined;
    const outcome = await Promise.race<"saved" | "failed" | "syncing">([
      saved.then((ok): "saved" | "failed" => (ok ? "saved" : "failed")),
      new Promise<"syncing">((resolve): void => {
        timer = setTimeout((): void => resolve("syncing"), ADD_SERVER_TIMEOUT_MS);
      }),
    ]);
    clearTimeout(timer);
    if (this.addFeedback.getState().requestId === requestId) {
      this.addFeedback.setState({
        status: outcome === "failed" ? "idle" : outcome,
        addedName: outcome === "failed" ? null : trimmed,
        requestId,
      });
    }
    if (outcome === "syncing") {
      void saved.then((ok): void => {
        if (this.addFeedback.getState().requestId === requestId) {
          this.addFeedback.setState({
            status: ok ? "saved" : "idle",
            addedName: ok ? trimmed : null,
            requestId,
          });
        }
      });
    }
    return outcome === "failed" ? this.config.texts.addFailed(trimmed) : null;
  };

  readonly clearAddFeedback = (): void => {
    const { status, addedName, requestId } = this.addFeedback.getState();
    if (status !== "idle" || addedName !== null) {
      this.addFeedback.setState({
        status: "idle",
        addedName: null,
        requestId: requestId + 1,
      });
    }
  };

  readonly toggleStatus = (id: string): void => {
    const item = this.store.state.getState().items.find((known): boolean => known.id === id);
    if (item) {
      this.frozenOrder.setState({ ids: this.getSnapshot().rows.map((row): string => row.id) });
      this.store.setStatus(id, nextStatus(item.status));
    }
  };

  readonly openItem = (id: string): void => {
    const item = this.store.state.getState().items.find((known): boolean => known.id === id);
    if (item) {
      this.selection.setState({
        id,
        original: {
          name: item.name,
          category: item.category,
          status: item.status,
          quantity: item.quantity,
        },
      });
    }
  };

  readonly closeItem = (): void => {
    this.selection.setState({ id: null, original: null });
  };

  readonly saveItem = (values: ItemEditorInput): string | null => {
    const item = this.store.state
      .getState()
      .items.find((known): boolean => known.id === this.selection.getState().id);
    const name = values.name.trim();
    const quantity = parseQuantity(values.quantity);
    if (quantity === undefined) {
      return uk.itemEditor.quantityInvalid;
    }
    if (!name) {
      return this.config.texts.nameRequired;
    }
    if (Array.from(name).length > ITEM_NAME_MAX_LENGTH) {
      return this.config.texts.nameTooLong;
    }
    if (
      !item ||
      !this.config.categories.some((category): boolean => category === values.category)
    ) {
      this.closeItem();
      return null;
    }
    this.store.updateItem(
      item.id,
      changedItemFields(this.selection.getState().original ?? item, { ...values, name, quantity }),
    );
    this.closeItem();
    return null;
  };

  readonly deleteItem = (): void => {
    const id = this.selection.getState().id;
    if (id) {
      this.store.deleteItem(id);
      this.closeItem();
    }
  };

  readonly retry = (): void => this.store.retry();

  readonly toggleCategory = (): void => {
    const { showCategory, sortBy } = this.settingsStore.state.getState();
    this.settingsStore.update({ showCategory: !showCategory });
    if (sortBy === "category") {
      this.applySort();
    }
  };

  readonly toggleQuantity = (): void => {
    this.settingsStore.update({ showQuantity: !this.settingsStore.state.getState().showQuantity });
  };

  readonly saveQuantity = (id: string, value: string): string | null => {
    const quantity = parseQuantity(value);
    if (quantity === undefined) {
      return uk.itemEditor.quantityInvalid;
    }
    const item = this.store.state.getState().items.find((known): boolean => known.id === id);
    if (item && item.quantity !== quantity) {
      this.store.updateItem(id, { quantity });
    }
    return null;
  };

  readonly sortBy = (column: SortColumn): void => {
    const { sortBy, sortDirection } = this.getSnapshot().settings;
    this.settingsStore.update({
      sortBy: column,
      sortDirection:
        column === sortBy && sortDirection === "ascending" ? "descending" : "ascending",
    });
    this.applySort();
  };

  readonly applySort = (): void => {
    this.frozenOrder.setState({ ids: [] });
  };

  private activeSettings(): InventoryListSettings {
    const settings = this.settingsStore.state.getState();
    return settings.sortBy === "category" && !settings.showCategory
      ? { ...settings, sortBy: "status", sortDirection: "ascending" }
      : settings;
  }

  private order(items: readonly Item[], compare: (a: Item, b: Item) => number): Item[] {
    const { ids } = this.frozenOrder.getState();
    const positions = new Map(ids.map((id, index): [string, number] => [id, index]));
    const position = ({ id }: Item): number => positions.get(id) ?? ids.length;
    return items.toSorted((a, b): number => position(a) - position(b) || compare(a, b));
  }

  private comparator({
    sortBy,
    sortDirection,
  }: InventoryListSettings): (a: Item, b: Item) => number {
    const byCategory = (a: Item, b: Item): number =>
      this.config.categories.indexOf(a.category) - this.config.categories.indexOf(b.category);
    const bySelected = sortBy === "name" ? byName : sortBy === "category" ? byCategory : byStatus;
    const sign = sortDirection === "descending" ? -1 : 1;
    return (a, b): number => sign * bySelected(a, b) || byStatus(a, b) || byName(a, b);
  }
}
