import { useEffect, useId, useRef, useState } from "react";
import { Button } from "../../../shared/ui/Button.tsx";
import field from "../../../shared/ui/field.module.css";
import { FormFeedback } from "../../../shared/ui/FormFeedback.tsx";
import { NavItemContent } from "../../../shared/ui/NavItemContent.tsx";
import type { SectionInput } from "../types/sectionInput.ts";
import type { SectionDialogView, SectionsView } from "../types/sectionsView.ts";
import { sectionIcon } from "../utils/sectionIcon.ts";
import { IconPicker } from "./IconPicker.tsx";
import styles from "./SectionForm.module.css";

interface SectionFormProps {
  texts: SectionsView["texts"];
  dialog: Exclude<SectionDialogView, { kind: "menu" }>;
  icons: SectionsView["icons"];
  /** Повертає текст помилки або `null`, і тоді панель закривається. */
  onSave: (input: SectionInput) => string | null;
}

/**
 * Назва й іконка розділу з прев'ю пункту нижньої панелі (REQ-CAT-02). Довжину назви поле не
 * обмежує: задовгу пояснює повідомлення під ним, а не мовчазне обрізання вставленого тексту.
 */
export function SectionForm({ texts, dialog, icons, onSave }: SectionFormProps): React.JSX.Element {
  const [name, setName] = useState(dialog.name);
  const [icon, setIcon] = useState(dialog.icon);
  const [error, setError] = useState<string | null>(null);
  const errorId = useId();
  const nameRef = useRef<HTMLInputElement>(null);
  const unchanged = dialog.kind === "edit" && name === dialog.name && icon === dialog.icon;

  // Не autoFocus: у новій формі він спрацював би ще до відкриття панелі, і фокус дістався б хрестику.
  useEffect((): void => {
    nameRef.current?.focus();
  }, []);

  return (
    <form
      className={styles.form}
      onSubmit={(event): void => {
        event.preventDefault();
        setError(onSave({ name, icon }));
      }}
    >
      <label className={field.label}>
        {texts.nameLabel}
        <input
          ref={nameRef}
          className={field.text}
          value={name}
          autoComplete="off"
          enterKeyHint="done"
          aria-invalid={error !== null}
          aria-describedby={errorId}
          onChange={(event): void => {
            setName(event.currentTarget.value);
            setError(null);
          }}
        />
      </label>
      <div id={errorId}>
        <FormFeedback error={error} />
      </div>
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
