import { Button } from "../../../shared/ui/Button.tsx";
import { Spinner } from "../../../shared/ui/Spinner.tsx";
import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import { TripViewModel } from "../viewmodels/TripViewModel.ts";
import { TripActionButton } from "./TripActionButton.tsx";
import { TripListDialog } from "./TripListDialog.tsx";
import { TripListHeader } from "./TripListHeader.tsx";
import styles from "./TripScreen.module.css";

/**
 * Сторінка «Валіза» (TRIP-02): угорі вибір списку, [+] «Новий список» і меню [⋯]; архівний список —
 * з плашкою «Список в архіві · Розархівувати»; без активних списків — порожній стан зі «Створити
 * список» і «Відкрити архів (N)». Розділи списку додадуть TRIP-03 і TRIP-04.
 */
export function TripScreen(): React.JSX.Element {
  const [view, vm] = useViewModel(TripViewModel);
  const { texts, selected } = view;

  return (
    <section className={styles.screen}>
      <title>{texts.documentTitle}</title>
      <h1 className={styles.srOnly}>{texts.title}</h1>
      {view.content === "list" && selected && (
        <TripListHeader
          texts={texts}
          listGroups={view.listGroups}
          selectedId={selected.id}
          create={view.activeLimit}
          onSelect={vm.select}
          onCreate={vm.openCreate}
          onMenu={vm.openMenu}
        />
      )}
      {view.dialog && (
        <TripListDialog
          texts={texts}
          dialog={view.dialog}
          activeLimit={view.activeLimit}
          nameMaxLength={view.nameMaxLength}
          onSave={vm.saveName}
          onRename={vm.requestRename}
          onArchive={vm.requestArchive}
          onUnarchive={vm.unarchiveMenuList}
          onDelete={vm.requestDelete}
          onConfirmDelete={vm.confirmDelete}
          onConfirmArchive={vm.confirmArchive}
          onClose={vm.closeDialog}
        />
      )}
      {view.loadError && (
        <div className={styles.message} role="alert">
          <p>{view.loadError}</p>
          <Button variant="secondary" onClick={vm.retry}>
            {texts.retry}
          </Button>
        </div>
      )}
      {view.writeError && (
        <p className={styles.alert} role="alert">
          {view.writeError}
        </p>
      )}
      {view.content === "loading" && (
        <output className={styles.message}>
          <Spinner />
          {texts.loading}
        </output>
      )}
      {view.content === "offline" && <output className={styles.message}>{texts.offline}</output>}
      {view.content === "empty" && (
        <div className={styles.message}>
          <p>{texts.empty}</p>
          <Button disabled={!view.activeLimit.enabled} onClick={vm.openCreate}>
            {texts.createList}
          </Button>
          {view.openArchive && (
            <Button variant="secondary" onClick={vm.openArchive}>
              {view.openArchive}
            </Button>
          )}
        </div>
      )}
      {view.content === "list" && selected?.archived && (
        <div className={styles.banner}>
          <span className={styles.bannerText}>{texts.archivedBanner}</span>
          <TripActionButton
            variant="secondary"
            action={view.activeLimit}
            onClick={(): void => vm.unarchive(selected.id)}
          >
            {texts.unarchive}
          </TripActionButton>
        </div>
      )}
      {view.content === "list" && <p className={styles.placeholder}>{texts.listPlaceholder}</p>}
    </section>
  );
}
