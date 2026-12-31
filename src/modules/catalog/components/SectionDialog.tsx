import { useLayoutEffect, useRef } from "react";
import { Button } from "../../../shared/ui/Button.tsx";
import { Sheet } from "../../../shared/ui/Sheet.tsx";
import type { SectionInput } from "../types/sectionInput.ts";
import type { SectionDialogView, SectionsView } from "../types/sectionsView.ts";
import { SectionForm } from "./SectionForm.tsx";

interface SectionDialogProps {
  texts: SectionsView["texts"];
  dialog: SectionDialogView;
  icons: SectionsView["icons"];
  onEdit: () => void;
  /** Повертає текст помилки або `null`, і тоді панель закривається. */
  onSave: (input: SectionInput) => string | null;
  onClose: () => void;
}

/**
 * Панель нового розділу чи меню [⋯], з якого відкривається форма редагування. Відкривається, коли
 * з'являється, і закривається хрестиком, Escape чи дотиком поза нею.
 */
export function SectionDialog({
  texts,
  dialog,
  icons,
  onEdit,
  onSave,
  onClose,
}: SectionDialogProps): React.JSX.Element {
  const ref = useRef<HTMLDialogElement>(null);

  // До ефектів форми: у закритій панелі вони не поставили б фокус і не прокрутили б сітку іконок.
  useLayoutEffect((): void => {
    ref.current?.showModal();
  }, []);

  // Збережена панель зникає з DOM, а фокус на кнопку, що її відкрила, повертає лише close().
  const save = (input: SectionInput): string | null => {
    const error = onSave(input);
    if (error === null) {
      ref.current?.close();
    }
    return error;
  };

  return (
    <Sheet ref={ref} title={dialog.title} closable onClose={onClose}>
      {dialog.kind === "menu" ? (
        <Button variant="secondary" onClick={onEdit}>
          {texts.edit}
        </Button>
      ) : (
        <SectionForm texts={texts} dialog={dialog} icons={icons} onSave={save} />
      )}
    </Sheet>
  );
}
