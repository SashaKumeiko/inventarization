import { ListRestart } from "lucide-react";
import { Button } from "../../../shared/ui/Button.tsx";
import { HeaderSearch } from "../../../shared/ui/HeaderSearch.tsx";
import { SettingsOption } from "../../../shared/ui/SettingsOption.tsx";
import { TableSettings } from "../../../shared/ui/TableSettings.tsx";
import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import { TripRoadViewModel } from "../viewmodels/TripRoadViewModel.ts";
import { TripActionButton } from "./TripActionButton.tsx";
import { TripConfirmSheet } from "./TripConfirmSheet.tsx";
import { TripRoadTable } from "./TripRoadTable.tsx";
import styles from "./TripRoad.module.css";

/**
 * Розділ «В дорогу» під шапкою сторінки (TRIP-04): назва, пошук і «Очистити» в шапці розділу,
 * таблиця позицій вибраного списку або порожній стан з переходом до розділів. «Прибрати зі
 * списку» й «Очистити» — лише після підтвердження.
 */
export function TripRoad(): React.JSX.Element {
  const [view, vm] = useViewModel(TripRoadViewModel);
  const { texts } = view;

  return (
    <div className={styles.section}>
      <header className={styles.header} data-searching={view.search?.expanded === true}>
        <HeaderSearch view={view.search} actions={vm.search}>
          <h2 className={styles.title}>{texts.title}</h2>
          <TableSettings
            openLabel={texts.settingsLabel}
            title={texts.settingsTitle}
            columnsLabel={texts.addingSettingsLabel}
            doneLabel={texts.done}
          >
            <SettingsOption
              label={texts.addOnlyToSelected}
              checked={view.addOnlyToSelected}
              onChange={(event): void => vm.setAddOnlyToSelected(event.currentTarget.checked)}
            />
          </TableSettings>
          {view.content === "table" && (
            <TripActionButton
              variant="secondary"
              className={styles.iconButton}
              action={view.clear}
              tooltipAlign="end"
              aria-label={texts.clear}
              aria-haspopup={view.clear.enabled ? "dialog" : undefined}
              onClick={vm.requestClear}
            >
              <ListRestart aria-hidden="true" />
            </TripActionButton>
          )}
        </HeaderSearch>
      </header>
      {view.refused !== null && (
        <p className={styles.refused} role="alert">
          {view.refused}
        </p>
      )}
      {view.content === "empty" && (
        <div className={styles.message}>
          <p>{texts.empty}</p>
          {view.addItems !== null && (
            <Button variant="secondary" onClick={vm.addItems}>
              {view.addItems}
            </Button>
          )}
        </div>
      )}
      {view.content === "table" && (
        <TripRoadTable
          texts={texts}
          rows={view.rows}
          sortBy={view.sortBy}
          sortDirection={view.sortDirection}
          readOnly={view.readOnly}
          search={view.search}
          onTogglePacked={vm.togglePacked}
          onSaveQuantity={vm.saveQuantity}
          onRemove={vm.requestRemove}
          onSort={vm.sortBy}
        />
      )}
      {view.remove && (
        <TripConfirmSheet
          key={view.remove.itemId}
          title={texts.removeTitle}
          question={view.remove.question}
          cancel={texts.cancel}
          confirm={texts.remove}
          onConfirm={vm.confirmRemove}
          onClose={vm.closeDialog}
        />
      )}
      {view.confirmClear && (
        <TripConfirmSheet
          title={texts.clearTitle}
          question={view.confirmClear.question}
          cancel={texts.cancel}
          confirm={texts.clear}
          onConfirm={vm.confirmClear}
          onClose={vm.closeDialog}
        />
      )}
    </div>
  );
}
