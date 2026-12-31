import { Plus } from "lucide-react";
import { useRef } from "react";
import { useParams } from "react-router";
import { Button } from "../../../shared/ui/Button.tsx";
import { Spinner } from "../../../shared/ui/Spinner.tsx";
import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import { SectionsViewModel } from "../viewmodels/SectionsViewModel.ts";
import { CatalogDialogSheet } from "./CatalogDialogSheet.tsx";
import { HiddenSections } from "./HiddenSections.tsx";
import { ItemsWithoutSection } from "./ItemsWithoutSection.tsx";
import { PageSwitch } from "./PageSwitch.tsx";
import { SectionRow } from "./SectionRow.tsx";
import styles from "./SectionsScreen.module.css";

/**
 * Розділ «Розділи» сторінки «Налаштування» (REQ-CAT-01): перемикач «Запаси | Речі», «Новий розділ»
 * і дерево розділів вибраної сторінки з групами «Приховані» й «Без розділу». Поки каталог
 * завантажується, замість дерева лоадер; після помилки над деревом повідомлення з повтором. В обох
 * випадках дії неактивні.
 */
export function SectionsScreen(): React.JSX.Element {
  const { page } = useParams();
  const [view, vm] = useViewModel(SectionsViewModel, page);
  const { texts } = view;
  const { dialog } = vm;
  const titleRef = useRef<HTMLHeadingElement>(null);
  // Рядок зник разом із кнопкою, що була у фокусі.
  const focusTitle = (): void => titleRef.current?.focus({ preventScroll: true });

  return (
    <section className={styles.screen}>
      <title>{texts.documentTitle}</title>
      <h1 ref={titleRef} tabIndex={-1} className={styles.title}>
        {texts.title}
      </h1>
      <div className={styles.controls}>
        <PageSwitch label={texts.pagesLabel} pages={view.pages} />
        <Button
          variant="secondary"
          className={styles.create}
          aria-haspopup="dialog"
          disabled={!view.canEdit}
          onClick={dialog.openCreateSection}
        >
          <Plus aria-hidden="true" />
          {texts.newSection}
        </Button>
      </div>
      {view.dialog && (
        <CatalogDialogSheet
          texts={texts}
          dialog={view.dialog}
          icons={view.icons}
          onAction={dialog.run}
          onSaveSection={dialog.saveSection}
          onSaveCategory={dialog.saveCategory}
          onConfirm={dialog.confirm}
          onClose={dialog.close}
          onRemoved={focusTitle}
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
        <>
          <ul className={styles.tree}>
            {view.sections.map((section): React.JSX.Element => (
              <SectionRow
                key={section.id}
                section={section}
                canEdit={view.canEdit}
                addCategoryText={texts.addCategory}
                onMenu={dialog.openSectionMenu}
                onAddCategory={dialog.openCreateCategory}
                onCategoryMenu={dialog.openCategoryMenu}
              />
            ))}
          </ul>
          {view.hidden && (
            <HiddenSections
              hidden={view.hidden}
              restoreText={texts.restore}
              canEdit={view.canEdit}
              onRestore={(sectionId): void => {
                vm.restoreSection(sectionId);
                focusTitle();
              }}
            />
          )}
          {view.withoutSection && (
            <ItemsWithoutSection
              group={view.withoutSection}
              hint={texts.itemsWithoutSectionHint}
              onDelete={dialog.openDeleteItem}
            />
          )}
        </>
      )}
    </section>
  );
}
