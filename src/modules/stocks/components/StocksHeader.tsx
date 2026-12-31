import { ArrowUpDown, Plus } from "lucide-react";
import { uk } from "../../../shared/i18n/uk.ts";
import type { ListSearchActions, ListSearchView } from "../../../shared/types/listSearch.ts";
import { Button } from "../../../shared/ui/Button.tsx";
import { HeaderSearch } from "../../../shared/ui/HeaderSearch.tsx";
import { SettingsOption } from "../../../shared/ui/SettingsOption.tsx";
import screen from "../../../shared/ui/standaloneScreen.module.css";
import { TableSettings } from "../../../shared/ui/TableSettings.tsx";
import type { StocksListSettings, StocksTexts } from "../types/sectionView.ts";
import styles from "./StocksHeader.module.css";

interface StocksHeaderProps {
  texts: StocksTexts;
  /** Без розділу немає ні «+», ні шестерні. */
  hasSection: boolean;
  search: ListSearchView | null;
  canSort: boolean;
  settings: StocksListSettings;
  searchActions: ListSearchActions;
  onSort: () => void;
  onOpenAdd: () => void;
  onTogglePriority: () => void;
  onToggleQuantity: () => void;
  onToggleCategory: () => void;
}

/** Шапка екрана запасів: назва, «Сортувати», «+», шестерня й пошук (REQ-UX-09). */
export function StocksHeader({
  texts,
  hasSection,
  search,
  canSort,
  settings,
  searchActions,
  onSort,
  onOpenAdd,
  onTogglePriority,
  onToggleQuantity,
  onToggleCategory,
}: StocksHeaderProps): React.JSX.Element {
  return (
    <header className={styles.header} data-searching={search?.expanded === true}>
      <HeaderSearch view={search} actions={searchActions}>
        <h1 className={`${screen.title} ${styles.title}`}>{texts.title}</h1>
        {canSort && (
          <Button variant="secondary" className={styles.sort} onClick={onSort}>
            <ArrowUpDown className={styles.sortIcon} aria-hidden="true" />
            {texts.sort}
          </Button>
        )}
        {hasSection && (
          <>
            <Button
              variant="secondary"
              className={styles.iconButton}
              aria-label={texts.addOpen}
              aria-haspopup="dialog"
              onClick={onOpenAdd}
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
                checked={settings.showPriority}
                onChange={onTogglePriority}
              />
              <SettingsOption
                label={uk.itemTable.quantityLabel}
                checked={settings.showQuantity}
                onChange={onToggleQuantity}
              />
              <SettingsOption
                label={texts.categoryLabel}
                checked={settings.showCategory}
                onChange={onToggleCategory}
              />
            </TableSettings>
          </>
        )}
      </HeaderSearch>
    </header>
  );
}
