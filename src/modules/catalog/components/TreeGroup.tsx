import { ChevronDown } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import styles from "./TreeGroup.module.css";

interface TreeGroupProps {
  label: string;
  /** Рядки групи — `<li>`. */
  children: ReactNode;
}

/** Згорнута група під деревом: «Приховані (N)» чи «Без розділу (N)» (REQ-CAT-03). */
export function TreeGroup({ label, children }: TreeGroupProps): React.JSX.Element {
  const [expanded, setExpanded] = useState(false);
  const listId = useId();
  return (
    <div className={styles.group}>
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={expanded}
        aria-controls={listId}
        onClick={(): void => setExpanded(!expanded)}
      >
        <ChevronDown className={styles.chevron} aria-hidden="true" />
        {label}
      </button>
      <ul id={listId} className={styles.list} hidden={!expanded}>
        {children}
      </ul>
    </div>
  );
}
