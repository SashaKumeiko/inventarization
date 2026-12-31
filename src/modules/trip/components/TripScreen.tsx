import { Navigate, useParams } from "react-router";
import { Button } from "../../../shared/ui/Button.tsx";
import { Spinner } from "../../../shared/ui/Spinner.tsx";
import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import { TRIP_ROAD_SECTION } from "../consts/sections.ts";
import { TripViewModel } from "../viewmodels/TripViewModel.ts";
import { TripActionButton } from "./TripActionButton.tsx";
import { TripCopyButton } from "./TripCopyButton.tsx";
import { TripListDialog } from "./TripListDialog.tsx";
import { TripListHeader } from "./TripListHeader.tsx";
import { TripRoad } from "./TripRoad.tsx";
import { TripSection } from "./TripSection.tsx";
import styles from "./TripScreen.module.css";

/**
 * Сторінка «Валіза» (TRIP-02): угорі вибір списку, [+] «Новий список» і меню [⋯]; архівний список —
 * з плашкою «Список в архіві · Розархівувати»; без активних списків — порожній стан зі «Створити
 * список» і «Відкрити архів (N)». Під шапкою — розділ з адреси (TRIP-03): «В дорогу» (TRIP-04,
 * над ним — плашка «Усе зібрано · Архівувати список», коли список зібрано) або розділ з позиціями
 * запасів чи речей; без розділу, з прихованим чи невідомим — перехід на «В дорогу».
 */
export function TripScreen(): React.JSX.Element {
  const { section } = useParams();
  const [view, vm] = useViewModel(TripViewModel, section);
  const { texts, selected } = view;

  if (view.redirect !== null) {
    return <Navigate to={view.redirect} replace />;
  }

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
      {view.refused && (
        <p className={styles.alert} role="alert">
          {view.refused}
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
          <div className={styles.bannerActions}>
            <TripActionButton
              variant="secondary"
              action={view.activeLimit}
              onClick={(): void => vm.unarchive(selected.id)}
            >
              {texts.unarchive}
            </TripActionButton>
            <TripCopyButton
              label={texts.copyList}
              action={view.activeLimit}
              className={styles.iconButton}
              onClick={(): void => vm.openCopy(selected.id)}
            />
          </div>
        </div>
      )}
      {view.content === "list" && view.allPacked && (
        <output className={styles.banner}>
          <span className={styles.bannerText}>{texts.allPacked}</span>
          <Button variant="secondary" onClick={vm.archiveSelected}>
            {texts.archiveList}
          </Button>
        </output>
      )}
      {view.content === "list" &&
        view.section !== null &&
        (view.section === TRIP_ROAD_SECTION ? (
          <TripRoad />
        ) : (
          <TripSection section={view.section} />
        ))}
    </section>
  );
}
