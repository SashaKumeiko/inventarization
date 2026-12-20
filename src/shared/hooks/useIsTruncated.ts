import { useEffect, useRef, useState } from "react";

interface IsTruncated {
  ref: React.RefObject<HTMLSpanElement | null>;
  truncated: boolean;
}

/**
 * Чи не влазить текст `text` в елемент `ref`: по ширині (один рядок із трьома крапками) чи по
 * висоті (обрізані рядки). Перемірює, коли змінюється розмір елемента.
 */
export function useIsTruncated(text: string, axis: "width" | "height"): IsTruncated {
  const ref = useRef<HTMLSpanElement>(null);
  const [truncated, setTruncated] = useState(false);

  useEffect((): (() => void) => {
    const element = ref.current;
    const measure = (): void => {
      if (element?.textContent !== text) return;
      setTruncated(
        axis === "width"
          ? element.scrollWidth > element.clientWidth
          : element.scrollHeight > element.clientHeight,
      );
    };
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    if (element) observer?.observe(element);
    return (): void => {
      observer?.disconnect();
    };
  }, [text, axis]);

  return { ref, truncated };
}
