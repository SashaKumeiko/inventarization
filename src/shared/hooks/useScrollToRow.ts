import { useEffect } from "react";

/**
 * Нижній край видимої області: над клавіатурою, а без неї — над нижньою панеллю навігації.
 * Місце під панель разом із домашнім індикатором iPhone резервує нижній відступ `<main>`
 * макета (`--nav-height` + `env(safe-area-inset-bottom)`): обчислений, він уже в пікселях.
 */
function visibleBottom(anchor: HTMLElement): number {
  const viewport = window.visualViewport;
  const keyboardFree = viewport ? viewport.offsetTop + viewport.height : window.innerHeight;
  const main = anchor.closest("main");
  const reserved = main ? Number.parseFloat(getComputedStyle(main).paddingBottom) : 0;
  return Math.min(keyboardFree, window.innerHeight - (Number.isNaN(reserved) ? 0 : reserved));
}

/**
 * Прокручує сторінку до рядка з `data-row-id` = `rowId` у тому ж `<section>`, що й `anchorRef`,
 * щойно змінюється `rowId` (REQ-UX-09). Рядок стає під шапкою (`<header>` навколо `anchorRef`)
 * з одним сусідом зверху; видимий рядок не рухається.
 */
export function useScrollToRow(
  anchorRef: React.RefObject<HTMLElement | null>,
  rowId: string | null,
): void {
  useEffect((): void => {
    const anchor = anchorRef.current;
    if (!anchor || rowId === null) return;
    const scope = anchor.closest("section") ?? document;
    const row = Array.from(scope.querySelectorAll<HTMLElement>("[data-row-id]")).find(
      (candidate): boolean => candidate.dataset.rowId === rowId,
    );
    if (!row) return;
    const top = (anchor.closest("header") ?? anchor).getBoundingClientRect().bottom;
    const { top: rowTop, bottom: rowBottom, height } = row.getBoundingClientRect();
    if (rowTop >= top && rowBottom <= visibleBottom(anchor)) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollBy({ top: rowTop - top - height, behavior: reduceMotion ? "auto" : "smooth" });
  }, [anchorRef, rowId]);
}
