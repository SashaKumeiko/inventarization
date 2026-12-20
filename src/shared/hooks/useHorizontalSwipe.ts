import { useRef } from "react";

/** Найменший горизонтальний зсув пальця, який вважається свайпом. */
const SWIPE_MIN_PX = 40;

/** `next` — палець рухався ліворуч (вміст праворуч), `previous` — праворуч. */
export type SwipeDirection = "previous" | "next";

interface HorizontalSwipeHandlers {
  onPointerDown: (event: React.PointerEvent) => void;
  onPointerUp: (event: React.PointerEvent) => void;
  onPointerCancel: () => void;
  onClickCapture: (event: React.MouseEvent) => void;
}

/**
 * Горизонтальний свайп по елементу: обробники для його кореня. Рух переважно по вертикалі — не
 * свайп; другий палець (не основний вказівник) не враховується. Клік, який браузер шле після
 * свайпу, що почався й закінчився на посиланні, не доходить до посилання; клік з клавіатури чи
 * читача екрана (`detail === 0`) проходить завжди. Елементу потрібен `touch-action: pan-y`,
 * інакше браузер може забрати жест собі.
 */
export function useHorizontalSwipe(
  onSwipe: (direction: SwipeDirection) => void,
): HorizontalSwipeHandlers {
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);

  return {
    onPointerDown: (event): void => {
      if (!event.isPrimary) {
        return;
      }
      start.current = { x: event.clientX, y: event.clientY };
      swiped.current = false;
    },
    onPointerUp: (event): void => {
      if (!event.isPrimary) {
        return;
      }
      const from = start.current;
      start.current = null;
      if (from === null) {
        return;
      }
      const dx = event.clientX - from.x;
      if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) <= Math.abs(event.clientY - from.y)) {
        return;
      }
      swiped.current = true;
      onSwipe(dx < 0 ? "next" : "previous");
    },
    onPointerCancel: (): void => {
      start.current = null;
    },
    onClickCapture: (event): void => {
      if (!swiped.current) {
        return;
      }
      swiped.current = false;
      // Клік не від вказівника (Enter, читач екрана) — не наслідок свайпу.
      if (event.detail !== 0) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
  };
}
