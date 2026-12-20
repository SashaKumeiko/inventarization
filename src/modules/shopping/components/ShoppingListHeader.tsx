import { CheckCheck } from "lucide-react";
import { uk } from "../../../shared/i18n/uk.ts";
import { useLongPressTooltip } from "../../../shared/hooks/useLongPressTooltip.ts";
import type { ListSearchActions, ListSearchView } from "../../../shared/types/listSearch.ts";
import { Button } from "../../../shared/ui/Button.tsx";
import { HeaderSearch } from "../../../shared/ui/HeaderSearch.tsx";
import { SettingsOption } from "../../../shared/ui/SettingsOption.tsx";
import screen from "../../../shared/ui/standaloneScreen.module.css";
import { TableSettings } from "../../../shared/ui/TableSettings.tsx";
import type { ShoppingListView } from "../viewmodels/ShoppingListViewModel.ts";
import styles from "./ShoppingListHeader.module.css";

interface ShoppingListHeaderProps {
  texts: ShoppingListView["texts"];
  search: ListSearchView | null;
  /** Кнопка «Відмітити всі» — лише над таблицею. */
  showMarkAll: boolean;
  allMarked: boolean;
  markAllLabel: string;
  settings: ShoppingListView["settings"];
  searchActions: ListSearchActions;
  onMarkAll: () => void;
  onToggleOnlyNecessary: () => void;
  onToggleModule: () => void;
  onTogglePriority: () => void;
  onToggleQuantity: () => void;
  onToggleStatus: () => void;
  onToggleCategory: () => void;
}

/** Шапка «Покупок»: назва, «Відмітити всі» з підказкою, шестерня й пошук (REQ-UX-09). */
export function ShoppingListHeader({
  texts,
  search,
  showMarkAll,
  allMarked,
  markAllLabel,
  settings,
  searchActions,
  onMarkAll,
  onToggleOnlyNecessary,
  onToggleModule,
  onTogglePriority,
  onToggleQuantity,
  onToggleStatus,
  onToggleCategory,
}: ShoppingListHeaderProps): React.JSX.Element {
  const { tooltipId, open, hide, consumeLongPress, triggerProps } = useLongPressTooltip();

  return (
    <header className={styles.header} data-searching={search?.expanded === true}>
      <HeaderSearch view={search} actions={searchActions}>
        <h1 className={`${screen.title} ${styles.title}`}>{texts.title}</h1>
        {showMarkAll && (
          <span className={styles.markAllWrapper}>
            <Button
              variant="secondary"
              className={styles.markAll}
              data-active={allMarked}
              aria-label={markAllLabel}
              aria-pressed={allMarked}
              aria-describedby={tooltipId}
              {...triggerProps}
              onClick={(event): void => {
                if (consumeLongPress()) {
                  event.preventDefault();
                  return;
                }
                hide();
                onMarkAll();
              }}
            >
              <CheckCheck aria-hidden="true" />
            </Button>
            <span id={tooltipId} role="tooltip" className={styles.tooltip} data-open={open}>
              {markAllLabel}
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
              checked={settings.onlyNecessary}
              onChange={onToggleOnlyNecessary}
            />
          }
        >
          <SettingsOption label={texts.nameLabel} checked disabled />
          <SettingsOption
            label={texts.moduleLabel}
            checked={settings.showModule}
            onChange={onToggleModule}
          />
          <SettingsOption
            label={uk.priority.label}
            checked={settings.showPriority}
            onChange={onTogglePriority}
          />
          <SettingsOption
            label={uk.itemTable.quantityLabel}
            checked={settings.showQuantity}
            onChange={onToggleQuantity}
          />
          <SettingsOption
            label={texts.statusLabel}
            checked={settings.showStatus}
            onChange={onToggleStatus}
          />
          <SettingsOption
            label={texts.categoryLabel}
            checked={settings.showCategory}
            onChange={onToggleCategory}
          />
        </TableSettings>
      </HeaderSearch>
    </header>
  );
}
