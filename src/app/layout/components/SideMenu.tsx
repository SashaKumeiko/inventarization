import { useEffect, useRef } from "react";
import { Link } from "react-router";
import type { PageId } from "../../registry/types.ts";
import type { AppLayoutView } from "../viewmodels/AppLayoutViewModel.ts";
import styles from "./SideMenu.module.css";

interface SideMenuProps {
  id: string;
  open: boolean;
  ariaLabel: string;
  items: AppLayoutView["menu"]["items"];
  activePage: PageId | null;
  onClose: () => void;
}

/**
 * Бічне меню сторінок під шапкою: бургер у шапці лишається видимим і закриває його. Коли меню
 * відкривається, фокус переходить на перший пункт; закривають його також тап по затемненню, Esc
 * і вибір пункту.
 * Активна сторінка має `aria-current="page"`, а стилі виділяють її формою й жирним підписом.
 */
export function SideMenu({
  id,
  open,
  ariaLabel,
  items,
  activePage,
  onClose,
}: SideMenuProps): React.JSX.Element {
  const firstLinkRef = useRef<HTMLAnchorElement>(null);

  useEffect((): void => {
    if (open) {
      firstLinkRef.current?.focus();
    }
  }, [open]);

  // Поки меню відкрите, сторінка під ним не прокручується, а Esc закриває меню.
  useEffect((): (() => void) | undefined => {
    if (!open) {
      return undefined;
    }
    const root = document.documentElement;
    root.style.overflow = "hidden";
    const closeOnEscape = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("keydown", closeOnEscape);
    return (): void => {
      root.style.overflow = "";
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open, onClose]);

  return (
    <>
      {open && <div className={styles.backdrop} onClick={onClose} aria-hidden="true" />}
      <nav id={id} className={styles.panel} aria-label={ariaLabel} hidden={!open}>
        <ul className={styles.list}>
          {items.map(({ page, path, label, icon: Icon }, index): React.JSX.Element => (
            <li key={page}>
              <Link
                ref={index === 0 ? firstLinkRef : undefined}
                to={path}
                className={styles.link}
                aria-current={page === activePage ? "page" : undefined}
                onClick={onClose}
              >
                <Icon className={styles.icon} aria-hidden="true" />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
