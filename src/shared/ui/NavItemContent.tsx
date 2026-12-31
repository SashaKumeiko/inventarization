import type { LucideIcon } from "lucide-react";
import styles from "./NavItemContent.module.css";

interface NavItemContentProps {
  label: string;
  icon: LucideIcon;
  /** Лічильник на іконці; `null` — немає. */
  count?: number | null;
}

/**
 * Іконка й підпис пункту нижньої панелі: самої панелі та прев'ю розділу. Обгортка бере клас `item`
 * з `NavItemContent.module.css` через `composes`; довгий підпис обрізається.
 */
export function NavItemContent({
  label,
  icon: Icon,
  count = null,
}: NavItemContentProps): React.JSX.Element {
  return (
    <>
      <span className={styles.iconWrap}>
        <Icon className={styles.icon} aria-hidden="true" />
        {count !== null && (
          <span className={styles.count} aria-hidden="true">
            {count}
          </span>
        )}
      </span>
      <span className={styles.label}>{label}</span>
    </>
  );
}
