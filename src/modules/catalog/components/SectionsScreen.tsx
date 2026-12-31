import { Plus } from "lucide-react";
import { useParams } from "react-router";
import { Button } from "../../../shared/ui/Button.tsx";
import { Spinner } from "../../../shared/ui/Spinner.tsx";
import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import { SectionsViewModel } from "../viewmodels/SectionsViewModel.ts";
import { PageSwitch } from "./PageSwitch.tsx";
import { SectionDialog } from "./SectionDialog.tsx";
import { SectionRow } from "./SectionRow.tsx";
import styles from "./SectionsScreen.module.css";

/**
 * Розділ «Розділи» сторінки «Налаштування» (REQ-CAT-01): перемикач «Запаси | Речі», «Новий розділ»
 * і дерево розділів вибраної сторінки. Поки каталог завантажується, замість дерева лоадер; після
 * помилки над деревом повідомлення з повтором. В обох випадках дії неактивні.
 */
export function SectionsScreen(): React.JSX.Element {
  const { page } = useParams();
  const [view, vm] = useViewModel(SectionsViewModel, page);
  const { texts } = view;

  return (
    <section className={styles.screen}>
      <title>{texts.documentTitle}</title>
      <h1 className={styles.title}>{texts.title}</h1>
      <div className={styles.controls}>
        <PageSwitch label={texts.pagesLabel} pages={view.pages} />
        <Button
          variant="secondary"
          className={styles.create}
          aria-haspopup="dialog"
          disabled={!view.canEdit}
          onClick={vm.openCreate}
        >
          <Plus aria-hidden="true" />
          {texts.newSection}
        </Button>
      </div>
      {view.dialog && (
        <SectionDialog
          texts={texts}
          dialog={view.dialog}
          icons={view.icons}
          onEdit={vm.openEdit}
          onSave={vm.save}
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
      {view.content === "loading" ? (
        <output className={styles.message}>
          <Spinner />
          {texts.loading}
        </output>
      ) : (
        <ul className={styles.tree}>
          {view.sections.map((section): React.JSX.Element => (
            <SectionRow
              key={section.id}
              section={section}
              canEdit={view.canEdit}
              onMenu={vm.openMenu}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
