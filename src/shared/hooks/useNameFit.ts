import { useLayoutEffect, useRef, useState } from "react";

interface Fit {
  singleLine: boolean;
  truncated: boolean;
}

interface NameFit extends Fit {
  ref: React.RefObject<HTMLSpanElement | null>;
}

/** Ширина першого слова тексту елемента, або 0, якщо браузер не вміє її виміряти (jsdom). */
function firstWordWidth(element: HTMLElement, name: string): number {
  const node = element.firstChild;
  const word = /^\s*\S+/.exec(name);
  if (
    !(node instanceof Text) ||
    !word ||
    typeof Range.prototype.getBoundingClientRect !== "function"
  ) {
    return 0;
  }
  const range = document.createRange();
  range.setStart(node, 0);
  range.setEnd(node, word[0].length);
  return range.getBoundingClientRect().width;
}

/**
 * Як показати назву `name` в елементі `ref`: `singleLine` — перше слово ширше за елемент, тож
 * назва йде одним рядком із трьома крапками; інакше — до двох рядків з переносами між словами.
 * `truncated` — назва показана не вся. Перемірює до відмальовування і
 * щоразу, коли змінюється ширина батьківського елемента.
 */
export function useNameFit(name: string): NameFit {
  const ref = useRef<HTMLSpanElement>(null);
  const [fit, setFit] = useState<Fit>({ singleLine: false, truncated: false });

  useLayoutEffect((): (() => void) => {
    const element = ref.current;
    const measure = (): void => {
      if (element?.textContent !== name) return;
      const singleLine = firstWordWidth(element, name) - element.clientWidth > 0.5;
      // truncated залежить від того, як показана назва, тож одразу показуємо її так, як покаже
      // наступний рендер (React поставить той самий атрибут).
      element.dataset.singleLine = String(singleLine);
      const truncated =
        singleLine ||
        element.scrollWidth > element.clientWidth ||
        element.scrollHeight > element.clientHeight;
      setFit((previous): Fit =>
        previous.singleLine === singleLine && previous.truncated === truncated
          ? previous
          : { singleLine, truncated },
      );
    };
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    // Стежимо за батьком, а не за самим елементом: measure змінює висоту елемента (data-single-line),
    // і спостереження за ним дало б «ResizeObserver loop». Висоту батька тримає min-height, тож він
    // змінюється лише за шириною — а важлива тільки вона.
    const parent = element?.parentElement;
    if (parent) observer?.observe(parent);
    return (): void => {
      observer?.disconnect();
    };
  }, [name]);

  return { ref, ...fit };
}
