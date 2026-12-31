import { Trash2 } from "lucide-react";
import { Button } from "../../../shared/ui/Button.tsx";
import type { SectionsView } from "../types/sectionsView.ts";
import { TreeGroup } from "./TreeGroup.tsx";
import styles from "./TreeGroup.module.css";

interface ItemsWithoutSectionProps {
  group: NonNullable<SectionsView["withoutSection"]>;
  hint: string;
  onDelete: (itemId: string) => void;
}

/** Позиції, розділ яких видалено: переглянути й видалити з підтвердженням (CAT-09). */
export function ItemsWithoutSection({
  group,
  hint,
  onDelete,
}: ItemsWithoutSectionProps): React.JSX.Element {
  return (
    <TreeGroup label={group.label}>
      <li className={styles.hint}>{hint}</li>
      {group.items.map(({ id, name, deleteLabel }): React.JSX.Element => (
        <li key={id} className={styles.row}>
          <span className={styles.name}>{name}</span>
          <Button
            variant="danger"
            className={styles.delete}
            aria-label={deleteLabel}
            aria-haspopup="dialog"
            onClick={(): void => onDelete(id)}
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </li>
      ))}
    </TreeGroup>
  );
}
