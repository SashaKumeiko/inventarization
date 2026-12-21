import { Menu, WifiOff, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Outlet, useLocation, useMatches } from "react-router";
import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import { BottomNav } from "./BottomNav.tsx";
import { SideMenu } from "./SideMenu.tsx";
import styles from "./AppLayout.module.css";
import { AppLayoutViewModel } from "../viewmodels/AppLayoutViewModel.ts";

/**
 * Макет екранів учасника домогосподарства: шапка з бургером і бічне меню сторінок, вміст
 * поточного екрана і нижня панель з розділами поточної сторінки, якщо вони в неї є (ADR-033). Панель
 * перемонтовується з новою сторінкою, тож показана група не переходить на чужу панель. Відкрите меню — стан
 * інтерфейсу компонента; будь-яка зміна адреси закриває його, зокрема без пункту меню (кнопка
 * «Назад» Android, жест назад). Поки меню відкрите, вміст і нижня панель під ним недоступні
 * (`inert`). Область `aria-live` існує завжди, щоб читач екрана оголосив офлайн, коли зникне
 * мережа.
 */
export function AppLayout(): React.JSX.Element {
  const [view, vm] = useViewModel(AppLayoutViewModel);
  const matches = useMatches();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuLocationKey, setMenuLocationKey] = useState(location.key);
  // Зміна стану під час рендеру при зміні адреси — без зайвого рендеру з відкритим меню.
  if (menuLocationKey !== location.key) {
    setMenuLocationKey(location.key);
    setMenuOpen(false);
  }
  const burgerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const activePage = vm.activePage(matches);
  const nav = activePage === null ? undefined : view.nav[activePage];

  const closeMenu = (): void => {
    setMenuOpen(false);
    burgerRef.current?.focus();
  };

  return (
    <div className={styles.layout}>
      <header className={styles.header}>
        <button
          ref={burgerRef}
          type="button"
          className={styles.burger}
          aria-expanded={menuOpen}
          aria-controls={menuId}
          aria-label={menuOpen ? view.menu.closeLabel : view.menu.openLabel}
          onClick={menuOpen ? closeMenu : (): void => setMenuOpen(true)}
        >
          <Menu className={styles.burgerIcon} data-icon="open" aria-hidden="true" />
          <X className={styles.burgerIcon} data-icon="close" aria-hidden="true" />
        </button>
        <span className={styles.appTitle}>{vm.pageTitle(activePage)}</span>
        <div className={styles.offline} aria-live="polite">
          {view.offlineMessage !== null && (
            <>
              <WifiOff className={styles.offlineIcon} aria-hidden="true" />
              {view.offlineMessage}
            </>
          )}
        </div>
      </header>
      <SideMenu
        id={menuId}
        open={menuOpen}
        ariaLabel={view.menu.ariaLabel}
        items={view.menu.items}
        activePage={activePage}
        onClose={closeMenu}
      />
      <main
        className={nav ? `${styles.main} ${styles.aboveBottomNav}` : styles.main}
        inert={menuOpen}
      >
        <Outlet />
      </main>
      {activePage !== null && nav && (
        <BottomNav
          key={activePage}
          nav={nav}
          activeGroup={vm.activeNavGroup(activePage, location.pathname)}
          locationKey={location.key}
          inert={menuOpen}
        />
      )}
    </div>
  );
}
