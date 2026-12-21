import { Button } from "../../../shared/ui/Button.tsx";
import { HeaderSearch } from "../../../shared/ui/HeaderSearch.tsx";
import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import type { TripItemSection } from "../types/sections.ts";
import { TripSectionViewModel } from "../viewmodels/TripSectionViewModel.ts";
import { TripAddToListsSheet } from "./TripAddToListsSheet.tsx";
import { TripConfirmSheet } from "./TripConfirmSheet.tsx";
import { TripSectionTable } from "./TripSectionTable.tsx";
import styles from "./TripSection.module.css";

interface TripSectionProps {
  section: TripItemSection;
}

/**
 * Розділ «Валізи» з позиціями запасів чи речей під шапкою сторінки: назва розділу й пошук, таблиця
 * зі статусом у вибраному списку або порожній стан з переходом туди, де такі позиції додають.
 * Дотик до назви відкриває «Додати в списки».
 */
export function TripSection({ section }: TripSectionProps): React.JSX.Element {
  const [view, vm] = useViewModel(TripSectionViewModel, section);
  const { texts } = view;

  return (
    <div className={styles.section}>
      <header className={styles.header} data-searching={view.search?.expanded === true}>
        <HeaderSearch view={view.search} actions={vm.search}>
          <h2 className={styles.title}>{texts.title}</h2>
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
          <Button variant="secondary" onClick={vm.openSource}>
            {texts.openSource}
          </Button>
        </div>
      )}
      {view.content === "table" && (
        <TripSectionTable
          texts={texts}
          sortBy={view.sortBy}
          sortDirection={view.sortDirection}
          rows={view.rows}
          readOnly={view.readOnly}
          search={view.search}
          onSort={vm.sortBy}
          onToggle={vm.toggle}
          onOpenItem={vm.openAdd}
        />
      )}
      {view.add && (
        <TripAddToListsSheet
          key={view.add.itemId}
          texts={texts}
          add={view.add}
          onDone={vm.addToLists}
          onClose={vm.closeDialog}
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
    </div>
  );
}
