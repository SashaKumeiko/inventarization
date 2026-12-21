import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import styles from "./TableFrame.module.css";

interface TableFrameProps {
  /** Таблиця; закріплені стовпці позначено `data-cart-header` і `data-sticky` у заголовку. */
  children: React.ReactNode;
}

/**
 * Рамка таблиці, ширшої за екран: горизонтальна прокрутка й підказка, що збоку є ще стовпці
 * (затемнення краю і стрілка на лінії під заголовками, `data-more-left` / `data-more-right`).
 * Меряє закріплений стовпець кошика (`th[data-cart-header]`) і назви (`thead th[data-sticky]`),
 * щоб назва стояла впритул до кошика, а підказка зліва — одразу за назвою.
 */
export function TableFrame({ children }: TableFrameProps): React.JSX.Element {
  const frameRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [hasMoreLeft, setHasMoreLeft] = useState(false);
  const [hasMoreRight, setHasMoreRight] = useState(false);

  useEffect((): (() => void) => {
    const scroll = scrollRef.current;
    const frame = frameRef.current;
    const table = scroll?.querySelector<HTMLElement>("table");
    const cartHeader = table?.querySelector<HTMLElement>("th[data-cart-header='true']");
    const nameHeader = table?.querySelector<HTMLElement>("thead th[data-sticky='true']");
    const measure = (): void => {
      if (scroll) {
        setHasMoreLeft(scroll.scrollLeft > 1);
        setHasMoreRight(scroll.scrollLeft + scroll.clientWidth < scroll.scrollWidth - 1);
      }
      // Прокручується лише частина праворуч від закріплених стовпців (кошик і назва);
      // стрілки сідають на лінію під рядком заголовків.
      if (frame && nameHeader) {
        const header = nameHeader.getBoundingClientRect();
        const { left, top } = frame.getBoundingClientRect();
        frame.style.setProperty("--scroll-start", `${Math.max(header.right - left, 0)}px`);
        frame.style.setProperty("--header-bottom", `${header.bottom - top}px`);
      }
      if (table && cartHeader) {
        const width = cartHeader.getBoundingClientRect().width;
        if (width > 0) table.style.setProperty("--cart-offset", `${width}px`);
      }
    };
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    if (scroll) observer?.observe(scroll);
    if (table) observer?.observe(table);
    if (cartHeader) observer?.observe(cartHeader);
    if (nameHeader) observer?.observe(nameHeader);
    window.addEventListener("resize", measure);
    scroll?.addEventListener("scroll", measure, { passive: true });
    return (): void => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
      scroll?.removeEventListener("scroll", measure);
    };
  }, []);

  return (
    <div
      ref={frameRef}
      className={styles.frame}
      data-more-left={hasMoreLeft}
      data-more-right={hasMoreRight}
    >
      <div className={styles.scroll} ref={scrollRef}>
        {children}
      </div>
      {hasMoreLeft && <ChevronLeft className={styles.moreLeft} aria-hidden="true" />}
      {hasMoreRight && <ChevronRight className={styles.moreRight} aria-hidden="true" />}
    </div>
  );
}
