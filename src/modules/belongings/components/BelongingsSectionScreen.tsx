import { Plus } from "lucide-react";
import { useRef, useState } from "react";
import { Navigate, useParams } from "react-router";
import { Button } from "../../../shared/ui/Button.tsx";
import { HeaderSearch } from "../../../shared/ui/HeaderSearch.tsx";
import { Sheet } from "../../../shared/ui/Sheet.tsx";
import { Spinner } from "../../../shared/ui/Spinner.tsx";
import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import { BelongingsSectionViewModel } from "../viewmodels/BelongingsSectionViewModel.ts";
import { BelongingAddForm } from "./BelongingAddForm.tsx";
import { BelongingEditorSheet } from "./BelongingEditorSheet.tsx";
import { BelongingsTable } from "./BelongingsTable.tsx";
import styles from "./BelongingsSectionScreen.module.css";

/**
 * Екран розділу сторінки «Речі»: шапка з назвою розділу, «+» і пошуком, таблиця речей розділу або
 * завантаження, офлайн, помилка чи порожній стан із «Додати першу річ». Дотик до назви відкриває
 * картку речі. Розділ — з адреси; без нього, з невідомим чи прихованим — перехід на перший видимий.
 */
export function BelongingsSectionScreen(): React.JSX.Element {
  const { section } = useParams();
  const [view, vm] = useViewModel(BelongingsSectionViewModel, section);
  const nameRef = useRef<HTMLInputElement>(null);
  const addRef = useRef<HTMLDialogElement>(null);
  const [addSession, setAddSession] = useState(0);
  const { texts } = view;

  if (view.redirect !== null) {
    return <Navigate to={view.redirect} replace />;
  }

  const openAdd = (): void => {
    vm.clearAddFeedback();
    setAddSession((session): number => session + 1);
    addRef.current?.showModal();
  };

  return (
    <section className={styles.screen}>
      <title>{texts.documentTitle}</title>
      <header className={styles.header} data-searching={view.search?.expanded === true}>
        <HeaderSearch view={view.search} actions={vm.search}>
          <h1 className={styles.title}>{texts.title}</h1>
          {view.hasSection && (
            <Button
              variant="secondary"
              className={styles.iconButton}
              aria-label={texts.addOpen}
              aria-haspopup="dialog"
              onClick={openAdd}
            >
              <Plus aria-hidden="true" />
            </Button>
          )}
        </HeaderSearch>
      </header>
      <Sheet ref={addRef} title={texts.addOpen} closable onClose={vm.clearAddFeedback}>
        <BelongingAddForm
          key={addSession}
          texts={texts}
          nameMaxLength={view.nameMaxLength}
          categories={view.categories}
          defaultCategory={view.defaultCategory}
          otherCategory={view.otherCategory}
          adding={view.adding}
          addSuccess={view.addSuccess}
          nameRef={nameRef}
          onAdd={vm.add}
          onClearFeedback={vm.clearAddFeedback}
        />
      </Sheet>
      {view.editor && (
        <BelongingEditorSheet
          key={view.editor.id}
          texts={texts}
          nameMaxLength={view.nameMaxLength}
          categories={view.categories}
          editor={view.editor}
          onSave={vm.saveItem}
          onRequestDelete={vm.requestDelete}
          onCancelDelete={vm.cancelDelete}
          onDelete={vm.deleteItem}
          onClose={vm.closeItem}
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
      {view.addError && (
        <p className={styles.alert} role="alert">
          {view.addError}
        </p>
      )}
      {view.editError && (
        <p className={styles.alert} role="alert">
          {view.editError}
        </p>
      )}
      {view.content === "loading" && (
        <output className={styles.message}>
          <Spinner />
          {texts.loading}
        </output>
      )}
      {view.content === "offline" && <output className={styles.message}>{texts.offline}</output>}
      {view.content === "noSections" && (
        <div className={styles.message}>
          <p>{texts.noSections}</p>
        </div>
      )}
      {view.content === "empty" && (
        <div className={styles.message}>
          <p>{texts.empty}</p>
          <Button onClick={openAdd}>{texts.addFirst}</Button>
        </div>
      )}
      {view.content === "table" && (
        <BelongingsTable
          label={texts.title}
          nameLabel={texts.nameLabel}
          categoryLabel={texts.categoryLabel}
          sortBy={view.sortBy}
          sortDirection={view.sortDirection}
          rows={view.rows}
          search={view.search}
          onSort={vm.sortBy}
          onOpenItem={vm.openItem}
        />
      )}
    </section>
  );
}
