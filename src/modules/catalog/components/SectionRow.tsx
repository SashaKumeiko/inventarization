import { ChevronDown, Ellipsis } from "lucide-react";
import { useId, useState } from "react";
import { Badge } from "../../../shared/ui/Badge.tsx";
import { Button } from "../../../shared/ui/Button.tsx";
import type { SectionRowView } from "../types/sectionsView.ts";
import styles from "./SectionRow.module.css";

interface SectionRowProps {
  section: SectionRowView;
  canEdit: boolean;
  onMenu: (sectionId: string) => void;
}

/**
 * Розділ у дереві: дотик до рядка розгортає й згортає категорії з кількістю позицій, [⋯] відкриває
 * меню розділу (REQ-CAT-01).
 */
export function SectionRow({ section, canEdit, onMenu }: SectionRowProps): React.JSX.Element {
  const [expanded, setExpanded] = useState(false);
  const categoriesId = useId();
  const { icon: Icon } = section;

  return (
    <li className={styles.section}>
      <div className={styles.row}>
        <button
          type="button"
          className={styles.toggle}
          aria-expanded={expanded}
          aria-controls={categoriesId}
          onClick={(): void => setExpanded(!expanded)}
        >
          <ChevronDown className={styles.chevron} aria-hidden="true" />
          <Icon className={styles.icon} aria-hidden="true" />
          <span className={styles.text}>
            <span className={styles.name}>{section.name}</span>
            <span className={styles.count}>{section.categoryCount}</span>
          </span>
        </button>
        <Button
          variant="secondary"
          className={styles.menu}
          aria-label={section.actionsLabel}
          aria-haspopup="dialog"
          disabled={!canEdit}
          onClick={(): void => onMenu(section.id)}
        >
          <Ellipsis aria-hidden="true" />
        </Button>
      </div>
      <ul id={categoriesId} className={styles.categories} hidden={!expanded}>
        {section.categories.map(({ id, name, tone, itemCount }): React.JSX.Element => (
          <li key={id} className={styles.category}>
            <Badge tone={tone}>{name}</Badge>
            <span className={styles.count}>{itemCount}</span>
          </li>
        ))}
      </ul>
    </li>
  );
}
