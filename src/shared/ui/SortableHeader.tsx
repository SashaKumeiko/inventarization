import { SortDirection } from "../consts/tableSort.ts";
import { ArrowDown, ArrowUp } from "lucide-react";
import type { SortDirection as SortDirectionValue } from "../types/tableSort.ts";
import styles from "./SortableHeader.module.css";

interface SortableHeaderProps {
  label: string;
  /** Напрям, якщо таблицю відсортовано за цим стовпцем. */
  direction: SortDirectionValue | undefined;
  alignStart?: boolean;
  onSort: () => void;
}

/** Заголовок стовпця — кнопка сортування; стрілка є лише в активного стовпця. */
export function SortableHeader({
  label,
  direction,
  alignStart = false,
  onSort,
}: SortableHeaderProps): React.JSX.Element {
  const Arrow = direction === SortDirection.Descending ? ArrowDown : ArrowUp;
  return (
    <th
      scope="col"
      aria-sort={direction}
      className={styles.header}
      data-align={alignStart ? "start" : undefined}
    >
      <button type="button" className={styles.button} onClick={onSort}>
        {label}
        {direction && <Arrow className={styles.arrow} aria-hidden="true" />}
      </button>
    </th>
  );
}
