import { useRef } from "react";
import { Button } from "../../../shared/ui/Button.tsx";
import { ItemTable } from "../../../shared/ui/ItemTable.tsx";
import { Spinner } from "../../../shared/ui/Spinner.tsx";
import screen from "../../../shared/ui/standaloneScreen.module.css";
import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import { ChemicalsListViewModel } from "../viewmodels/ChemicalsListViewModel.ts";
import { AddItemForm } from "./AddItemForm.tsx";
import styles from "./ChemicalsListScreen.module.css";
import { TableSettings } from "./TableSettings.tsx";

/** Екран «Побутова хімія» (`/chemicals`): швидке додавання і таблиця позицій. */
export function ChemicalsListScreen(): React.JSX.Element {
  const [view, vm] = useViewModel(ChemicalsListViewModel);
  const nameRef = useRef<HTMLInputElement>(null);
  const { texts } = view;

  return (
    <section className={styles.screen}>
      <title>{texts.documentTitle}</title>
      <header className={styles.header}>
        <h1 className={screen.title}>{texts.title}</h1>
        <TableSettings texts={texts} settings={view.settings} onChange={vm.changeSettings} />
      </header>
      <AddItemForm
        texts={texts}
        nameMaxLength={view.nameMaxLength}
        categories={view.categories}
        error={view.addError}
        nameRef={nameRef}
        onAdd={vm.add}
      />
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
          <Button onClick={(): void => nameRef.current?.focus()}>{texts.addFirst}</Button>
        </div>
      )}
      {view.content === "table" && (
        <ItemTable
          label={texts.title}
          nameLabel={texts.nameLabel}
          statusLabel={texts.statusLabel}
          categoryLabel={texts.categoryLabel}
          showCategory={view.settings.showCategory}
          rows={view.rows}
        />
      )}
    </section>
  );
}
