import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  useHorizontalSwipe,
  type SwipeDirection,
} from "../../../shared/hooks/useHorizontalSwipe.ts";
import type { NavGroup, PageNav } from "../types/nav.ts";
import { BottomNavArrow } from "./BottomNavArrow.tsx";
import { BottomNavItem } from "./BottomNavItem.tsx";
import styles from "./BottomNav.module.css";

interface BottomNavProps {
  nav: PageNav;
  /** Група з активним розділом (`AppLayoutViewModel.activeNavGroup`); `null` — не гортати. */
  activeGroup: number | null;
  /** Ключ поточної адреси: після переходу панель знову показує групу активного розділу. */
  locationKey: string;
  /** Панель недоступна, поки над нею відкрите бічне меню. */
  inert: boolean;
}

/**
 * Нижня панель (REQ-UX-12, ADR-031): закріплений розділ і показана група решти. Коли груп кілька
 * (`nav.paged`), стрілки ‹ › по краях і свайп гортають групи; поля під стрілки є по обидва боки
 * весь час, тож пункти не зсуваються, а стрілка з'являється, лише коли в той бік є розділи. Коли
 * група одна, полів і стрілок немає: пункти на всю ширину. Показана група — стан інтерфейсу: під час відкриття
 * сторінки, після кожного переходу й коли активний розділ опинився в іншій групі (змінився каталог,
 * ADR-039) це група активного розділу. Коли натиснута стрілка зникає в
 * кінці гортання, фокус переходить на протилежну, щоб не губитися.
 */
export function BottomNav({
  nav,
  activeGroup,
  locationKey,
  inert,
}: BottomNavProps): React.JSX.Element {
  const [selectedGroup, setSelectedGroup] = useState(activeGroup ?? 0);
  const [active, setActive] = useState({ locationKey, group: activeGroup });
  // Зміна стану під час рендеру — без рендеру зі схованим активним розділом.
  if (active.locationKey !== locationKey || active.group !== activeGroup) {
    setActive({ locationKey, group: activeGroup });
    if (activeGroup !== null) {
      setSelectedGroup(activeGroup);
    }
  }
  // Груп могло стати менше, поки панель відкрита.
  const shownGroup = Math.min(selectedGroup, Math.max(nav.groups.length - 1, 0));
  // `undefined` — на сторінці немає розділів (тип масиву не враховує індекс за межами).
  const group = nav.groups[shownGroup] as NavGroup | undefined;
  const previousArrow = useRef<HTMLButtonElement>(null);
  const nextArrow = useRef<HTMLButtonElement>(null);

  const show = (direction: SwipeDirection): void => {
    if (direction === "previous" && group?.hasPrevious === true) {
      setSelectedGroup(shownGroup - 1);
    }
    if (direction === "next" && group?.hasNext === true) {
      setSelectedGroup(shownGroup + 1);
    }
  };
  const swipe = useHorizontalSwipe(show);

  const showByArrow = (direction: SwipeDirection): void => {
    // Синхронний рендер: після нього видно, чи лишилася натиснута стрілка.
    flushSync((): void => show(direction));
    const [clicked, opposite] =
      direction === "next" ? [nextArrow, previousArrow] : [previousArrow, nextArrow];
    if (clicked.current === null) {
      opposite.current?.focus();
    }
  };

  return (
    <nav className={styles.nav} aria-label={nav.ariaLabel} inert={inert} {...swipe}>
      {nav.paged && (
        <div className={styles.gutter}>
          {group?.hasPrevious === true && (
            <BottomNavArrow
              ref={previousArrow}
              direction="previous"
              label={nav.previousLabel}
              onClick={(): void => showByArrow("previous")}
            />
          )}
        </div>
      )}
      <ul className={nav.paged ? `${styles.list} ${styles.paged}` : styles.list}>
        {nav.pinned !== null && <BottomNavItem item={nav.pinned} />}
        {group?.items.map((item): React.JSX.Element => (
          <BottomNavItem key={item.path} item={item} />
        ))}
      </ul>
      {nav.paged && (
        <div className={styles.gutter}>
          {group?.hasNext === true && (
            <BottomNavArrow
              ref={nextArrow}
              direction="next"
              label={nav.nextLabel}
              onClick={(): void => showByArrow("next")}
            />
          )}
        </div>
      )}
    </nav>
  );
}
