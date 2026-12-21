import type { ComponentProps } from "react";
import { SortDirection } from "../consts/tableSort.ts";
import { ArrowDown, ArrowUp, type LucideIcon } from "lucide-react";
import type { SortDirection as SortDirectionValue } from "../types/tableSort.ts";
import hidden from "./visuallyHidden.module.css";
import styles from "./SortableHeader.module.css";

interface SortableHeaderProps extends Omit<ComponentProps<"th">, "children" | "onClick"> {
  label: string;
  /** Напрям, якщо таблицю відсортовано за цим стовпцем. */
  direction: SortDirectionValue | undefined;
  sticky?: boolean;
  /** Іконка замість видимого підпису — для вузького стовпця; підпис лишається для читача екрана. */
  icon?: LucideIcon;
  onSort: () => void;
}

/**
 * Заголовок стовпця — кнопка сортування; стрілка є лише в активного стовпця. Решта атрибутів
 * (клас, `data-cart-header` закріпленого стовпця) — на клітинці заголовка.
 */
export function SortableHeader({
  label,
  direction,
  sticky = false,
  icon: Icon,
  onSort,
  ...rest
}: SortableHeaderProps): React.JSX.Element {
  const Arrow = direction === SortDirection.Descending ? ArrowDown : ArrowUp;
  return (
    <th scope="col" aria-sort={direction} data-sticky={sticky || undefined} {...rest}>
      <button type="button" className={styles.button} onClick={onSort}>
        {Icon ? (
          <>
            <Icon className={styles.icon} aria-hidden="true" />
            <span className={hidden.hidden}>{label}</span>
          </>
        ) : (
          label
        )}
        {direction && <Arrow className={styles.arrow} aria-hidden="true" />}
      </button>
    </th>
  );
}
