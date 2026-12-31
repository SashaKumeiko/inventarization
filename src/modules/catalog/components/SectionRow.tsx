import { ChevronDown, Ellipsis, Plus } from "lucide-react";
import { useId, useState } from "react";
import { Badge } from "../../../shared/ui/Badge.tsx";
import { Button } from "../../../shared/ui/Button.tsx";
import type { SectionRowView } from "../types/sectionsView.ts";
import styles from "./SectionRow.module.css";

interface SectionRowProps {
  section: SectionRowView;
  canEdit: boolean;
  addCategoryText: string;
  onMenu: (sectionId: string) => void;
  onAddCategory: (sectionId: string) => void;
  onCategoryMenu: (sectionId: string, categoryId: string) => void;
}

/**
 * Розділ у дереві: дотик до рядка розгортає й згортає категорії з кількістю позицій, [⋯] відкриває
 * меню розділу чи категорії (REQ-CAT-01, REQ-CAT-05).
 */
export function SectionRow({
  section,
  canEdit,
  addCategoryText,
  onMenu,
  onAddCategory,
  onCategoryMenu,
}: SectionRowProps): React.JSX.Element {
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
        {section.categories.map(
          ({ id, name, tone, itemCount, actionsLabel }): React.JSX.Element => (
            <li key={id} className={styles.category}>
              <Badge tone={tone}>{name}</Badge>
              <span className={styles.count}>{itemCount}</span>
              <Button
                variant="secondary"
                className={styles.menu}
                aria-label={actionsLabel}
                aria-haspopup="dialog"
                disabled={!canEdit}
                onClick={(): void => onCategoryMenu(section.id, id)}
              >
                <Ellipsis aria-hidden="true" />
              </Button>
            </li>
          ),
        )}
        <li>
          <Button
            variant="secondary"
            className={styles.addCategory}
            aria-label={section.addCategoryLabel}
            aria-haspopup="dialog"
            disabled={!canEdit}
            onClick={(): void => onAddCategory(section.id)}
          >
            <Plus aria-hidden="true" />
            {addCategoryText}
          </Button>
        </li>
      </ul>
    </li>
  );
}
