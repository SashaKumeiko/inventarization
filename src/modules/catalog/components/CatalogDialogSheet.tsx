import { useLayoutEffect, useRef } from "react";
import { Sheet } from "../../../shared/ui/Sheet.tsx";
import type { SectionInput } from "../types/sectionInput.ts";
import type { CatalogDialogView, MenuActionId, SectionsView } from "../types/sectionsView.ts";
import { ActionsMenu } from "./ActionsMenu.tsx";
import { CategoryForm } from "./CategoryForm.tsx";
import { Confirmation } from "./Confirmation.tsx";
import { SectionForm } from "./SectionForm.tsx";

interface CatalogDialogSheetProps {
  texts: SectionsView["texts"];
  dialog: CatalogDialogView;
  icons: SectionsView["icons"];
  /** `true` — розділ сховано, і панель закривається. */
  onAction: (id: MenuActionId) => boolean;
  /** `onSave…` і `onConfirm` повертають текст помилки або `null`, і тоді панель закривається. */
  onSaveSection: (input: SectionInput) => string | null;
  onSaveCategory: (name: string) => string | null;
  onConfirm: () => string | null;
  onClose: () => void;
  /** Елемент прибрано з дерева, а з ним і кнопку, яка відкрила панель: фокус має перейти деінде. */
  onRemoved: () => void;
}

/**
 * Панель меню [⋯], форми розділу чи категорії й підтвердження. Відкривається, коли з'являється, і
 * закривається хрестиком, Escape чи дотиком поза нею.
 */
export function CatalogDialogSheet({
  texts,
  dialog,
  icons,
  onAction,
  onSaveSection,
  onSaveCategory,
  onConfirm,
  onClose,
  onRemoved,
}: CatalogDialogSheetProps): React.JSX.Element {
  const ref = useRef<HTMLDialogElement>(null);

  // До ефектів форми: у закритій панелі вони не поставили б фокус і не прокрутили б сітку іконок.
  useLayoutEffect((): void => {
    ref.current?.showModal();
  }, []);

  // Збережена панель зникає з DOM, а фокус на кнопку, що її відкрила, повертає лише close().
  const closeAfter = (error: string | null): string | null => {
    if (error === null) {
      ref.current?.close();
    }
    return error;
  };

  return (
    <Sheet ref={ref} title={dialog.title} closable onClose={onClose}>
      {dialog.kind === "menu" && (
        <ActionsMenu
          actions={dialog.actions}
          onAction={(id): void => {
            if (onAction(id)) {
              ref.current?.close();
              onRemoved();
            }
          }}
        />
      )}
      {dialog.kind === "section" && (
        <SectionForm
          texts={texts}
          dialog={dialog}
          icons={icons}
          onSave={(input): string | null => closeAfter(onSaveSection(input))}
        />
      )}
      {dialog.kind === "category" && (
        <CategoryForm
          texts={texts}
          dialog={dialog}
          onSave={(name): string | null => closeAfter(onSaveCategory(name))}
        />
      )}
      {dialog.kind === "confirm" && (
        <Confirmation
          texts={texts}
          dialog={dialog}
          onConfirm={(): string | null => {
            const error = closeAfter(onConfirm());
            if (error === null) onRemoved();
            return error;
          }}
          onCancel={(): void => ref.current?.close()}
        />
      )}
    </Sheet>
  );
}
