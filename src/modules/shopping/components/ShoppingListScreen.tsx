import { CheckCheck } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { uk } from "../../../shared/i18n/uk.ts";
import { ItemEditorSheet } from "../../../shared/ui/ItemEditorSheet.tsx";
import { Button } from "../../../shared/ui/Button.tsx";
import { ItemTable } from "../../../shared/ui/ItemTable.tsx";
import { SettingsOption } from "../../../shared/ui/SettingsOption.tsx";
import { Spinner } from "../../../shared/ui/Spinner.tsx";
import screen from "../../../shared/ui/standaloneScreen.module.css";
import { TableSettings } from "../../../shared/ui/TableSettings.tsx";
import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import { ShoppingListViewModel } from "../viewmodels/ShoppingListViewModel.ts";
import styles from "./ShoppingListScreen.module.css";

const LONG_PRESS_MS = 500;
const TOOLTIP_MS = 2500;

/** Екран «Список покупок»: що треба купити з усіх модулів. Стартовий екран у MVP. */
export function ShoppingListScreen(): React.JSX.Element {
  const [view, vm] = useViewModel(ShoppingListViewModel);
  const { texts } = view;
  const tooltipId = useId();
  const pressTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const longPressed = useRef(false);
  const [showTooltip, setShowTooltip] = useState(false);

  useEffect(
    (): (() => void) => (): void => {
      clearTimeout(pressTimer.current);
      clearTimeout(hideTimer.current);
    },
    [],
  );

  return (
    <section className={styles.screen}>
      <title>{texts.documentTitle}</title>
      <header className={styles.header}>
        <h1 className={`${screen.title} ${styles.title}`}>{texts.title}</h1>
        {view.content === "table" && (
          <span className={styles.markAllWrapper}>
            <Button
              variant="secondary"
              className={styles.markAll}
              data-active={view.allMarked}
              aria-label={view.markAllLabel}
              aria-pressed={view.allMarked}
              aria-describedby={tooltipId}
              onPointerDown={(event): void => {
                longPressed.current = false;
                clearTimeout(pressTimer.current);
                if (event.button === 0) {
                  pressTimer.current = setTimeout((): void => {
                    longPressed.current = true;
                    setShowTooltip(true);
                    clearTimeout(hideTimer.current);
                    hideTimer.current = setTimeout((): void => setShowTooltip(false), TOOLTIP_MS);
                  }, LONG_PRESS_MS);
                }
              }}
              onPointerUp={(): void => clearTimeout(pressTimer.current)}
              onPointerCancel={(): void => clearTimeout(pressTimer.current)}
              onPointerLeave={(): void => clearTimeout(pressTimer.current)}
              onKeyDown={(): void => {
                longPressed.current = false;
              }}
              onContextMenu={(event): void => event.preventDefault()}
              onClick={(event): void => {
                if (longPressed.current) {
                  longPressed.current = false;
                  event.preventDefault();
                  return;
                }
                setShowTooltip(false);
                vm.markAll();
              }}
            >
              <CheckCheck aria-hidden="true" />
            </Button>
            <span id={tooltipId} role="tooltip" className={styles.tooltip} data-open={showTooltip}>
              {view.markAllLabel}
            </span>
          </span>
        )}
        <TableSettings
          openLabel={texts.settingsOpen}
          title={texts.settingsTitle}
          columnsLabel={texts.settingsColumns}
          doneLabel={texts.settingsDone}
          filters={
            <SettingsOption
              label={uk.priority.onlyNecessary}
              checked={view.settings.onlyNecessary}
              onChange={vm.toggleOnlyNecessary}
            />
          }
        >
          <SettingsOption label={texts.nameLabel} checked disabled />
          <SettingsOption
            label={texts.moduleLabel}
            checked={view.settings.showModule}
            onChange={vm.toggleModuleColumn}
          />
          <SettingsOption
            label={uk.priority.label}
            checked={view.settings.showPriority}
            onChange={vm.togglePriorityColumn}
          />
          <SettingsOption
            label={uk.itemTable.quantityLabel}
            checked={view.settings.showQuantity}
            onChange={vm.toggleQuantityColumn}
          />
          <SettingsOption
            label={texts.statusLabel}
            checked={view.settings.showStatus}
            onChange={vm.toggleStatusColumn}
          />
          <SettingsOption
            label={texts.categoryLabel}
            checked={view.settings.showCategory}
            onChange={vm.toggleCategoryColumn}
          />
        </TableSettings>
      </header>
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
          <Button onClick={vm.openChemicals}>{texts.openChemicals}</Button>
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
          onSort={vm.sortBy}
          onOpenItem={vm.openItem}
          onToggleCart={vm.toggleCart}
          onSaveQuantity={vm.saveQuantity}
        />
      )}
      <Button disabled={view.cartCount === 0} onClick={vm.finishShopping}>
        {texts.finish(view.cartCount)}
      </Button>
    </section>
  );
}
