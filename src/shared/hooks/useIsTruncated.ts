import { useEffect, useRef, useState } from "react";

interface IsTruncated {
  ref: React.RefObject<HTMLSpanElement | null>;
  truncated: boolean;
}

/**
 * Чи не влазить текст `text` в елемент `ref`: зайві рядки сховані (по висоті) або слово чи рядок
 * обрізано трьома крапками (по ширині). Перемірює, коли змінюється розмір елемента.
 */
export function useIsTruncated(text: string): IsTruncated {
  const ref = useRef<HTMLSpanElement>(null);
  const [truncated, setTruncated] = useState(false);

  useEffect((): (() => void) => {
    const element = ref.current;
    const measure = (): void => {
      if (element?.textContent !== text) return;
      setTruncated(
        element.scrollWidth > element.clientWidth || element.scrollHeight > element.clientHeight,
      );
    };
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    if (element) observer?.observe(element);
    return (): void => {
      observer?.disconnect();
    };
  }, [text]);

  return { ref, truncated };
}
