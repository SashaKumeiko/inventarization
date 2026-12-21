import { Navigate, useParams } from "react-router";
import { Button } from "../../../shared/ui/Button.tsx";
import { HeaderSearch } from "../../../shared/ui/HeaderSearch.tsx";
import { Spinner } from "../../../shared/ui/Spinner.tsx";
import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import { BelongingsSectionViewModel } from "../viewmodels/BelongingsSectionViewModel.ts";
import { BelongingsTable } from "./BelongingsTable.tsx";
import styles from "./BelongingsSectionScreen.module.css";

/**
 * Екран розділу сторінки «Речі»: шапка з назвою розділу й пошуком, таблиця речей розділу або
 * завантаження, офлайн, помилка чи порожній стан. Розділ — з адреси; без нього чи з невідомим —
 * перехід на перший розділ. Додавання й картка речі — BEL-03.
 */
export function BelongingsSectionScreen(): React.JSX.Element {
  const { section } = useParams();
  const [view, vm] = useViewModel(BelongingsSectionViewModel, section);
  const { texts } = view;

  if (view.redirect !== null) {
    return <Navigate to={view.redirect} replace />;
  }

  return (
    <section className={styles.screen}>
      <title>{texts.documentTitle}</title>
      <header className={styles.header} data-searching={view.search?.expanded === true}>
        <HeaderSearch view={view.search} actions={vm.search}>
          <h1 className={styles.title}>{texts.title}</h1>
        </HeaderSearch>
      </header>
      {view.loadError && (
        <div className={styles.message} role="alert">
          <p>{view.loadError}</p>
          <Button variant="secondary" onClick={vm.retry}>
            {texts.retry}
          </Button>
        </div>
      )}
      {view.content === "loading" && (
        <output className={styles.message}>
          <Spinner />
          {texts.loading}
        </output>
      )}
      {view.content === "offline" && <output className={styles.message}>{texts.offline}</output>}
      {view.content === "empty" && <p className={styles.message}>{texts.empty}</p>}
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
        />
      )}
    </section>
  );
}
