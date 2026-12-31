import { Button } from "../../../shared/ui/Button.tsx";
import type { SectionsView } from "../types/sectionsView.ts";
import { TreeGroup } from "./TreeGroup.tsx";
import styles from "./TreeGroup.module.css";

interface HiddenSectionsProps {
  hidden: NonNullable<SectionsView["hidden"]>;
  restoreText: string;
  canEdit: boolean;
  onRestore: (sectionId: string) => void;
}

/** Приховані розділи з дією «Повернути». */
export function HiddenSections({
  hidden,
  restoreText,
  canEdit,
  onRestore,
}: HiddenSectionsProps): React.JSX.Element {
  return (
    <TreeGroup label={hidden.label}>
      {hidden.sections.map(({ id, name, icon: Icon, restoreLabel }): React.JSX.Element => (
        <li key={id} className={styles.row}>
          <Icon className={styles.icon} aria-hidden="true" />
          <span className={styles.name}>{name}</span>
          <Button
            variant="secondary"
            className={styles.action}
            aria-label={restoreLabel}
            disabled={!canEdit}
            onClick={(): void => onRestore(id)}
          >
            {restoreText}
          </Button>
        </li>
      ))}
    </TreeGroup>
  );
}
