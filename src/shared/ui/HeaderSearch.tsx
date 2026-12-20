import { ChevronDown, ChevronUp, Search, X } from "lucide-react";
import { useRef } from "react";
import { flushSync } from "react-dom";
import { useScrollToRow } from "../hooks/useScrollToRow.ts";
import { uk } from "../i18n/uk.ts";
import type { ListSearchActions, ListSearchView } from "../types/listSearch.ts";
import { Button } from "./Button.tsx";
import styles from "./HeaderSearch.module.css";

interface HeaderSearchProps {
  /** `null` — шукати нема де (таблиці немає): лише `children`, без кнопки пошуку. */
  view: ListSearchView | null;
  actions: ListSearchActions;
  /** Решта шапки екрана (назва, кнопки): видно, поки поле згорнуте. */
  children: React.ReactNode;
}

/**
 * Не дає кнопкам пошуку забрати фокус у поля: інакше `blur` порожнього поля згорнув би пошук
 * між натисканням і дотиком, і кнопка не отримала б `click`; а клавіатура телефона лишається.
 */
function keepFieldFocus(event: React.MouseEvent): void {
  event.preventDefault();
}

/**
 * Пошук за назвою в шапці списку (REQ-UX-09). Згорнутий — `children` і кнопка-іконка;
 * розгорнутий — поле на всю шапку замість `children`, а список прокручується до поточного збігу.
 * Поле фокусується синхронно в обробнику дотику, інакше iPhone не покаже клавіатуру.
 */
export function HeaderSearch({ view, actions, children }: HeaderSearchProps): React.JSX.Element {
  const rootRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const openRef = useRef<HTMLButtonElement>(null);
  useScrollToRow(rootRef, view?.currentId ?? null);

  const open = (): void => {
    flushSync(actions.open);
    inputRef.current?.focus();
  };
  const close = (): void => {
    flushSync(actions.close);
    openRef.current?.focus();
  };

  if (view === null) return <>{children}</>;

  if (!view.expanded) {
    return (
      <>
        {children}
        <Button
          ref={openRef}
          variant="secondary"
          className={styles.button}
          aria-label={uk.search.open}
          onClick={open}
        >
          <Search aria-hidden="true" />
        </Button>
      </>
    );
  }

  return (
    <search ref={rootRef} className={styles.search}>
      <div className={styles.field}>
        <Search className={styles.icon} aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          className={styles.input}
          aria-label={uk.search.field}
          placeholder={uk.search.placeholder}
          value={view.query}
          enterKeyHint="search"
          autoComplete="off"
          spellCheck={false}
          onChange={(event): void => actions.change(event.currentTarget.value)}
          onKeyDown={(event): void => {
            if (event.key === "Escape") {
              event.preventDefault();
              close();
            } else if (event.key === "Enter") {
              event.preventDefault();
              if (event.shiftKey) actions.previous();
              else actions.next();
            }
          }}
          onBlur={actions.blur}
        />
      </div>
      {view.counter !== null && (
        <>
          <output className={styles.counter} aria-live="polite">
            {view.counter}
          </output>
          <Button
            variant="secondary"
            className={styles.button}
            aria-label={uk.search.previous}
            onMouseDown={keepFieldFocus}
            onClick={actions.previous}
          >
            <ChevronUp aria-hidden="true" />
          </Button>
          <Button
            variant="secondary"
            className={styles.button}
            aria-label={uk.search.next}
            onMouseDown={keepFieldFocus}
            onClick={actions.next}
          >
            <ChevronDown aria-hidden="true" />
          </Button>
        </>
      )}
      <Button
        variant="secondary"
        className={styles.button}
        aria-label={uk.search.clear}
        onMouseDown={keepFieldFocus}
        onClick={close}
      >
        <X aria-hidden="true" />
      </Button>
      {view.noMatches && <output className={styles.noMatches}>{uk.search.noMatches}</output>}
    </search>
  );
}
