import { useRef, useState } from "react";
import { uk } from "../../../shared/i18n/uk.ts";
import { Button } from "../../../shared/ui/Button.tsx";
import { ItemEditorSheet } from "../../../shared/ui/ItemEditorSheet.tsx";
import { ItemTable } from "../../../shared/ui/ItemTable.tsx";
import { Sheet } from "../../../shared/ui/Sheet.tsx";
import { Spinner } from "../../../shared/ui/Spinner.tsx";
import type { StocksSectionView } from "../types/sectionView.ts";
import type { StocksSectionViewModel } from "../viewmodels/StocksSectionViewModel.ts";
import { AddItemForm } from "./AddItemForm.tsx";
import { StocksHeader } from "./StocksHeader.tsx";
import styles from "./StocksSection.module.css";

interface StocksSectionProps {
  view: StocksSectionView;
  vm: StocksSectionViewModel;
}

/** Розділ запасів: шапка, таблиця або те, що на її місці, панель додавання й картка позиції. */
export function StocksSection({ view, vm }: StocksSectionProps): React.JSX.Element {
  const nameRef = useRef<HTMLInputElement>(null);
  const addRef = useRef<HTMLDialogElement>(null);
  const [addSession, setAddSession] = useState(0);
  const openAdd = (): void => {
    vm.clearAddFeedback();
    setAddSession((session): number => session + 1);
    addRef.current?.showModal();
  };
  const { texts } = view;

  return (
    <section className={styles.screen}>
      <title>{texts.documentTitle}</title>
      <StocksHeader
        texts={texts}
        hasSection={view.hasSection}
        search={view.search}
        canSort={view.canSort}
        settings={view.settings}
        searchActions={vm.search}
        onSort={vm.applySort}
        onOpenAdd={openAdd}
        onTogglePriority={vm.togglePriorityColumn}
        onToggleQuantity={vm.toggleQuantity}
        onToggleCategory={vm.toggleCategory}
      />
      <Sheet ref={addRef} title={texts.addOpen} closable onClose={vm.clearAddFeedback}>
        <AddItemForm
          key={addSession}
          texts={texts}
          nameMaxLength={view.nameMaxLength}
          addDefaults={view.addDefaults}
          otherCategory={view.otherCategory}
          categories={view.categories}
          statuses={view.statuses}
          priorities={view.priorities}
          adding={view.adding}
          addSuccess={view.addSuccess}
          nameRef={nameRef}
          onAdd={vm.add}
          onClearFeedback={vm.clearAddFeedback}
        />
      </Sheet>
      {view.loadError && (
        <div className={styles.message} role="alert">
          <p>{view.loadError}</p>
          <Button variant="secondary" onClick={vm.retry}>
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
      {(view.content === "empty" || view.content === "noSections") && (
        <div className={styles.message}>
          <p>{texts.emptyMessage}</p>
          {view.content === "empty" && <Button onClick={openAdd}>{texts.addFirst}</Button>}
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
          onSave={vm.saveItem}
          onDelete={vm.deleteItem}
          onClose={vm.closeItem}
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
          search={view.search}
          onSort={vm.sortBy}
          onOpenItem={vm.openItem}
          onToggleStatus={vm.toggleStatus}
          onTogglePriority={vm.togglePriority}
          onSaveQuantity={vm.saveQuantity}
        />
      )}
    </section>
  );
}
