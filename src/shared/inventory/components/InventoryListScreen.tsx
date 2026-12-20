import type { Priority } from "../../types/priority.ts";
import type { ItemEditorInput } from "../../types/itemChanges.ts";
import { uk } from "../../i18n/uk.ts";
import { ItemEditorSheet } from "../../ui/ItemEditorSheet.tsx";
import { ArrowUpDown, Plus } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "../../ui/Button.tsx";
import { ItemTable } from "../../ui/ItemTable.tsx";
import { SettingsOption } from "../../ui/SettingsOption.tsx";
import { Sheet } from "../../ui/Sheet.tsx";
import { Spinner } from "../../ui/Spinner.tsx";
import screen from "../../ui/standaloneScreen.module.css";
import { TableSettings } from "../../ui/TableSettings.tsx";
import type { Status } from "../../types/status.ts";
import type { SortColumn } from "../../types/tableSort.ts";
import type { InventoryListView } from "../types/list.ts";
import { AddItemForm } from "./AddItemForm.tsx";
import styles from "./InventoryListScreen.module.css";

interface InventoryListScreenProps<Category extends string> {
  view: InventoryListView<Category>;
  defaultCategory: Category;
  actions: {
    applySort: () => void;
    toggleCategory: () => void;
    toggleQuantity: () => void;
    togglePriorityColumn: () => void;
    saveQuantity: (id: string, value: string) => string | null;
    add: (
      name: string,
      category: Category,
      status: Status,
      priority: Priority,
      quantity: string,
    ) => Promise<string | null>;
    clearAddFeedback: () => void;
    retry: () => void;
    sortBy: (column: SortColumn) => void;
    toggleStatus: (id: string) => void;
    togglePriority: (id: string) => void;
    openItem: (id: string) => void;
    closeItem: () => void;
    saveItem: (values: ItemEditorInput) => string | null;
    deleteItem: () => void;
  };
}

export function InventoryListScreen<Category extends string>({
  view,
  defaultCategory,
  actions,
}: InventoryListScreenProps<Category>): React.JSX.Element {
  const nameRef = useRef<HTMLInputElement>(null);
  const addRef = useRef<HTMLDialogElement>(null);
  const [addSession, setAddSession] = useState(0);
  const openAdd = (): void => {
    actions.clearAddFeedback();
    setAddSession((session): number => session + 1);
    addRef.current?.showModal();
  };
  const closeAdd = (): void => {
    actions.clearAddFeedback();
    addRef.current?.close();
  };
  const { texts } = view;

  return (
    <section className={styles.screen}>
      <title>{texts.documentTitle}</title>
      <header className={styles.header}>
        <h1 className={`${screen.title} ${styles.title}`}>{texts.title}</h1>
        {view.canSort && (
          <Button variant="secondary" className={styles.sort} onClick={actions.applySort}>
            <ArrowUpDown className={styles.sortIcon} aria-hidden="true" />
            {texts.sort}
          </Button>
        )}
        <Button
          variant="secondary"
          className={styles.iconButton}
          aria-label={texts.addOpen}
          aria-haspopup="dialog"
          onClick={openAdd}
        >
          <Plus aria-hidden="true" />
        </Button>
        <TableSettings
          openLabel={texts.settingsOpen}
          title={texts.settingsTitle}
          columnsLabel={texts.settingsColumns}
          doneLabel={texts.settingsDone}
        >
          <SettingsOption label={texts.nameLabel} checked disabled />
          <SettingsOption label={texts.statusLabel} checked disabled />
          <SettingsOption
            label={uk.priority.label}
            checked={view.settings.showPriority}
            onChange={actions.togglePriorityColumn}
          />
          <SettingsOption
            label={uk.itemTable.quantityLabel}
            checked={view.settings.showQuantity}
            onChange={actions.toggleQuantity}
          />
          <SettingsOption
            label={texts.categoryLabel}
            checked={view.settings.showCategory}
            onChange={actions.toggleCategory}
          />
        </TableSettings>
      </header>
      <Sheet
        ref={addRef}
        title={texts.addOpen}
        closeLabel={texts.addDone}
        onClose={actions.clearAddFeedback}
      >
        <AddItemForm
          key={addSession}
          defaultCategory={defaultCategory}
          texts={texts}
          nameMaxLength={view.nameMaxLength}
          categories={view.categories}
          statuses={view.statuses}
          priorities={view.priorities}
          adding={view.adding}
          addSuccess={view.addSuccess}
          nameRef={nameRef}
          onAdd={actions.add}
          onClearFeedback={actions.clearAddFeedback}
          onClose={closeAdd}
        />
      </Sheet>
      {view.loadError && (
        <div className={styles.message} role="alert">
          <p>{view.loadError}</p>
          <Button variant="secondary" onClick={actions.retry}>
            {texts.retry}
          </Button>
        </div>
      )}
      {view.content === "loading" && (
        <output className={styles.message}>
          <Spinner />
          {texts.loading}
        </output>
      )}
      {view.content === "offline" && (
        <output className={styles.message}>{texts.offlineMessage}</output>
      )}
      {view.content === "empty" && (
        <div className={styles.message}>
          <p>{texts.emptyMessage}</p>
          <Button onClick={openAdd}>{texts.addFirst}</Button>
        </div>
      )}
      {view.addError && (
        <p className={styles.alert} role="alert">
          {view.addError}
        </p>
      )}
      {view.editError && (
        <p className={styles.alert} role="alert">
          {view.editError}
        </p>
      )}
      {view.editor && (
        <ItemEditorSheet
          key={view.editor.id}
          view={view.editor}
          onSave={actions.saveItem}
          onDelete={actions.deleteItem}
          onClose={actions.closeItem}
        />
      )}
      {view.statusError && (
        <p className={styles.alert} role="alert">
          {view.statusError}
        </p>
      )}
      {view.content === "table" && (
        <ItemTable
          label={texts.title}
          nameLabel={texts.nameLabel}
          statusLabel={texts.statusLabel}
          categoryLabel={texts.categoryLabel}
          showStatus
          showQuantity={view.settings.showQuantity}
          quantityLabel={uk.itemTable.quantityLabel}
          showCategory={view.settings.showCategory}
          showPriority={view.settings.showPriority}
          sortBy={view.settings.sortBy}
          sortDirection={view.settings.sortDirection}
          rows={view.rows}
          onSort={actions.sortBy}
          onOpenItem={actions.openItem}
          onToggleStatus={actions.toggleStatus}
          onTogglePriority={actions.togglePriority}
          onSaveQuantity={actions.saveQuantity}
        />
      )}
    </section>
  );
}
