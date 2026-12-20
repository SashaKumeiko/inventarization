import { useEffect, useId, useRef, useState } from "react";

const LONG_PRESS_MS = 500;
const TOOLTIP_MS = 2500;
const TOOLTIP_EVENT = "app-tooltip-open";

interface LongPressTooltip {
  tooltipId: string;
  open: boolean;
  show: () => void;
  hide: () => void;
  consumeLongPress: () => boolean;
  triggerProps: {
    onPointerDown: (event: React.PointerEvent) => void;
    onPointerUp: () => void;
    onPointerCancel: () => void;
    onPointerLeave: () => void;
    onKeyDown: () => void;
    onContextMenu: (event: React.MouseEvent) => void;
  };
}

/**
 * Тултіп для довгого натискання на мобільних (500 мс, автосховування 2.5 с).
 * Одночасно може бути відкритий лише один тултіп.
 */
export function useLongPressTooltip(enabled = true): LongPressTooltip {
  const tooltipId = useId();
  const pressTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const longPressed = useRef(false);
  const [open, setOpen] = useState(false);

  const hide = (): void => {
    clearTimeout(hideTimer.current);
    setOpen(false);
  };

  const show = (): void => {
    window.dispatchEvent(new CustomEvent(TOOLTIP_EVENT, { detail: tooltipId }));
    setOpen(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout((): void => setOpen(false), TOOLTIP_MS);
  };

  useEffect(
    (): (() => void) => (): void => {
      clearTimeout(pressTimer.current);
      clearTimeout(hideTimer.current);
    },
    [],
  );

  useEffect((): (() => void) | undefined => {
    if (!open) {
      return undefined;
    }
    const closeIfOther = (event: Event): void => {
      if (event instanceof CustomEvent && event.detail !== tooltipId) {
        clearTimeout(hideTimer.current);
        setOpen(false);
      }
    };
    window.addEventListener(TOOLTIP_EVENT, closeIfOther);
    return (): void => window.removeEventListener(TOOLTIP_EVENT, closeIfOther);
  }, [open, tooltipId]);

  const cancelPress = (): void => {
    clearTimeout(pressTimer.current);
  };

  return {
    tooltipId,
    open,
    show,
    hide,
    consumeLongPress: (): boolean => {
      if (!longPressed.current) {
        return false;
      }
      longPressed.current = false;
      return true;
    },
    triggerProps: {
      onPointerDown: (event: React.PointerEvent): void => {
        longPressed.current = false;
        cancelPress();
        if (
          enabled &&
          (event.pointerType === "touch" || event.pointerType === "pen" || event.button === 0)
        ) {
          pressTimer.current = setTimeout((): void => {
            longPressed.current = true;
            show();
          }, LONG_PRESS_MS);
        }
      },
      onPointerUp: cancelPress,
      onPointerCancel: cancelPress,
      onPointerLeave: cancelPress,
      onKeyDown: (): void => {
        longPressed.current = false;
      },
      onContextMenu: (event: React.MouseEvent): void => {
        if (enabled) {
          event.preventDefault();
        }
      },
    },
  };
}
