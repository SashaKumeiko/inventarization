import { useState } from "react";
import { Button } from "../../../shared/ui/Button.tsx";
import { NavItemContent } from "../../../shared/ui/NavItemContent.tsx";
import type { SectionInput } from "../types/sectionInput.ts";
import type { CatalogDialogView, SectionsView } from "../types/sectionsView.ts";
import { sectionIcon } from "../utils/sectionIcon.ts";
import { IconPicker } from "./IconPicker.tsx";
import { NameField } from "./NameField.tsx";
import styles from "./SectionForm.module.css";

interface SectionFormProps {
  texts: SectionsView["texts"];
  dialog: Extract<CatalogDialogView, { kind: "section" }>;
  icons: SectionsView["icons"];
  /** Повертає текст помилки або `null`, і тоді панель закривається. */
  onSave: (input: SectionInput) => string | null;
}

/** Назва й іконка розділу з прев'ю пункту нижньої панелі (REQ-CAT-02). */
export function SectionForm({ texts, dialog, icons, onSave }: SectionFormProps): React.JSX.Element {
  const [name, setName] = useState(dialog.name);
  const [icon, setIcon] = useState(dialog.icon);
  const [error, setError] = useState<string | null>(null);
  const unchanged = !dialog.isNew && name === dialog.name && icon === dialog.icon;

  return (
    <form
      className={styles.form}
      onSubmit={(event): void => {
        event.preventDefault();
        setError(onSave({ name, icon }));
      }}
    >
      <NameField
        label={texts.nameLabel}
        value={name}
        error={error}
        onChange={(value): void => {
          setName(value);
          setError(null);
        }}
      />
      {/* Для читача екрана прев'ю лише повторює назву й вибрану іконку. */}
      <div className={styles.preview} aria-hidden="true">
        <span className={styles.previewLabel}>{texts.previewLabel}</span>
        <div className={styles.navItem}>
          <NavItemContent label={name.trim() || texts.nameLabel} icon={sectionIcon(icon)} />
        </div>
      </div>
      <IconPicker label={texts.iconLabel} icons={icons} selected={icon} onSelect={setIcon} />
      <Button type="submit" disabled={unchanged}>
        {dialog.submitLabel}
      </Button>
    </form>
  );
}
