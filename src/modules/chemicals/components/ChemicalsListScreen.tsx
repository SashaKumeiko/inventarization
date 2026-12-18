import { ArrowUpDown, Plus } from "lucide-react";
import { useRef } from "react";
import { Button } from "../../../shared/ui/Button.tsx";
import { ItemTable } from "../../../shared/ui/ItemTable.tsx";
import { SettingsOption } from "../../../shared/ui/SettingsOption.tsx";
import { Sheet } from "../../../shared/ui/Sheet.tsx";
import { Spinner } from "../../../shared/ui/Spinner.tsx";
import screen from "../../../shared/ui/standaloneScreen.module.css";
import { TableSettings } from "../../../shared/ui/TableSettings.tsx";
import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import { ChemicalsListViewModel } from "../viewmodels/ChemicalsListViewModel.ts";
import { AddItemForm } from "./AddItemForm.tsx";
import styles from "./ChemicalsListScreen.module.css";

/** Екран «Побутова хімія» (`/chemicals`): таблиця позицій і «+» — панель швидкого додавання. */
export function ChemicalsListScreen(): React.JSX.Element {
  const [view, vm] = useViewModel(ChemicalsListViewModel);
  const nameRef = useRef<HTMLInputElement>(null);
  const addRef = useRef<HTMLDialogElement>(null);
  const openAdd = (): void => addRef.current?.showModal();
  const { texts } = view;

  return (
    <section className={styles.screen}>
      <title>{texts.documentTitle}</title>
      <header className={styles.header}>
        <h1 className={`${screen.title} ${styles.title}`}>{texts.title}</h1>
        {view.canSort && (
          <Button variant="secondary" className={styles.sort} onClick={vm.applySort}>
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
            label={texts.categoryLabel}
            checked={view.settings.showCategory}
            onChange={vm.toggleCategory}
          />
        </TableSettings>
      </header>
      <Sheet ref={addRef} title={texts.addOpen}>
        <AddItemForm
          texts={texts}
          nameMaxLength={view.nameMaxLength}
          categories={view.categories}
          nameRef={nameRef}
          onAdd={vm.add}
          onClose={(): void => addRef.current?.close()}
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
          showCategory={view.settings.showCategory}
          sortBy={view.settings.sortBy}
          sortDirection={view.settings.sortDirection}
          rows={view.rows}
          onSort={vm.sortBy}
          onToggleStatus={vm.toggleStatus}
        />
      )}
    </section>
  );
}
