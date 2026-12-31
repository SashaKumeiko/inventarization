import { uk } from "../../../shared/i18n/uk.ts";
import { ItemEditorSheet } from "../../../shared/ui/ItemEditorSheet.tsx";
import { Button } from "../../../shared/ui/Button.tsx";
import { ItemTable } from "../../../shared/ui/ItemTable.tsx";
import { Spinner } from "../../../shared/ui/Spinner.tsx";
import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import { ShoppingListViewModel } from "../viewmodels/ShoppingListViewModel.ts";
import { ShoppingListHeader } from "./ShoppingListHeader.tsx";
import styles from "./ShoppingListScreen.module.css";

/** Екран «Список покупок»: що треба купити з усіх модулів. Стартовий екран у MVP. */
export function ShoppingListScreen(): React.JSX.Element {
  const [view, vm] = useViewModel(ShoppingListViewModel);
  const { texts } = view;

  return (
    <section className={styles.screen}>
      <title>{texts.documentTitle}</title>
      <ShoppingListHeader
        texts={texts}
        search={view.search}
        showMarkAll={view.content === "table"}
        allMarked={view.allMarked}
        markAllLabel={view.markAllLabel}
        settings={view.settings}
        searchActions={vm.search}
        onMarkAll={vm.markAll}
        onToggleOnlyNecessary={vm.toggleOnlyNecessary}
        onToggleModule={vm.toggleModuleColumn}
        onTogglePriority={vm.togglePriorityColumn}
        onToggleQuantity={vm.toggleQuantityColumn}
        onToggleStatus={vm.toggleStatusColumn}
        onToggleCategory={vm.toggleCategoryColumn}
      />
      {view.loadError && (
        <div className={styles.message} role="alert">
          <p>{view.loadError}</p>
          <Button variant="secondary" onClick={vm.retry}>
            {texts.retry}
          </Button>
        </div>
      )}
      {view.editError && <p role="alert">{view.editError}</p>}
      {view.editor && (
        <ItemEditorSheet
          key={view.editor.id}
          view={view.editor}
          onSave={vm.saveItem}
          onDelete={vm.deleteItem}
          onClose={vm.closeItem}
        />
      )}
      {view.finishError && <p role="alert">{view.finishError}</p>}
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
          {view.openSection !== null && (
            <Button onClick={vm.openSection}>{view.openSection}</Button>
          )}
        </div>
      )}
      {view.content === "filtered" && (
        <div className={styles.message}>
          <p>{uk.shopping.noNecessary}</p>
          <Button variant="secondary" onClick={vm.toggleOnlyNecessary}>
            {uk.shopping.showAll}
          </Button>
        </div>
      )}
      {view.content === "table" && (
        <ItemTable
          label={texts.title}
          nameLabel={texts.nameLabel}
          statusLabel={texts.statusLabel}
          categoryLabel={texts.categoryLabel}
          cartLabel={texts.cartLabel}
          showStatus={view.settings.showStatus}
          showQuantity={view.settings.showQuantity}
          quantityLabel={uk.itemTable.quantityLabel}
          showCategory={view.settings.showCategory}
          showPriority={view.settings.showPriority}
          showModule={view.settings.showModule}
          moduleLabel={texts.moduleLabel}
          sortBy={view.settings.sortBy}
          sortDirection={view.settings.sortDirection}
          rows={view.rows}
          search={view.search}
          onSort={vm.sortBy}
          onOpenItem={vm.openItem}
          onTogglePriority={vm.togglePriority}
          onToggleCart={vm.toggleCart}
          onSaveQuantity={vm.saveQuantity}
        />
      )}
      <Button disabled={view.cartCount === 0} loading={view.finishing} onClick={vm.finishShopping}>
        {texts.finish(view.cartCount)}
      </Button>
    </section>
  );
}
