import { Check } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import type { IconOption } from "../types/sectionsView.ts";
import styles from "./IconPicker.module.css";

interface IconPickerProps {
  label: string;
  icons: readonly IconOption[];
  /** Ключ вибраної іконки. */
  selected: string;
  onSelect: (key: string) => void;
}

/**
 * Сітка іконок — група рідних перемикачів: читач екрана називає кожну, стрілки клавіатури
 * змінюють вибір. Вибрану видно за рамкою й галочкою; сітка відкривається прокрученою до неї.
 */
export function IconPicker({
  label,
  icons,
  selected,
  onSelect,
}: IconPickerProps): React.JSX.Element {
  const group = useId();
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect((): void => {
    const grid = gridRef.current;
    const checked = grid?.querySelector("input:checked")?.parentElement;
    if (grid && checked) {
      grid.scrollTop = checked.offsetTop - (grid.clientHeight - checked.offsetHeight) / 2;
    }
  }, []);

  return (
    <fieldset className={styles.picker}>
      <legend className={styles.legend}>{label}</legend>
      <div ref={gridRef} className={styles.grid}>
        {icons.map(({ key, icon: Icon, label: iconLabel }): React.JSX.Element => (
          <label key={key} className={styles.option}>
            <input
              type="radio"
              className={styles.input}
              name={group}
              aria-label={iconLabel}
              checked={key === selected}
              onChange={(): void => onSelect(key)}
            />
            <Icon aria-hidden="true" />
            {key === selected && <Check className={styles.check} aria-hidden="true" />}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
