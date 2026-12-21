import { Ellipsis, Plus } from "lucide-react";
import { useId } from "react";
import { Button } from "../../../shared/ui/Button.tsx";
import { TruncatedSelect } from "../../../shared/ui/TruncatedSelect.tsx";
import type { SelectGroup } from "../../../shared/types/select.ts";
import type { TripMenuAction, TripScreenView } from "../types/tripScreenView.ts";
import styles from "./TripListHeader.module.css";

interface TripListHeaderProps {
  texts: TripScreenView["texts"];
  listGroups: readonly SelectGroup<string>[];
  selectedId: string;
  create: TripMenuAction;
  onSelect: (listId: string) => void;
  onCreate: () => void;
  onMenu: () => void;
}

/**
 * Шапка сторінки: випадний список з групами «Активні» і «Архів» (рідний `select` — системний
 * вибір на телефоні), [+] «Новий список» і [⋯] «Дії зі списком» (REQ-TRIP-01). Коли активних 10,
 * [+] неактивна, а під шапкою — підказка (REQ-TRIP-02).
 */
export function TripListHeader({
  texts,
  listGroups,
  selectedId,
  create,
  onSelect,
  onCreate,
  onMenu,
}: TripListHeaderProps): React.JSX.Element {
  const hintId = useId();

  return (
    <header className={styles.header}>
      <div className={styles.row}>
        <TruncatedSelect
          className={styles.picker}
          aria-label={texts.listLabel}
          value={selectedId}
          options={listGroups}
          onChange={onSelect}
        />
        <Button
          variant="secondary"
          className={styles.iconButton}
          aria-label={texts.newList}
          aria-haspopup="dialog"
          aria-describedby={create.hint === null ? undefined : hintId}
          disabled={!create.enabled}
          onClick={onCreate}
        >
          <Plus aria-hidden="true" />
        </Button>
        <Button
          variant="secondary"
          className={styles.iconButton}
          aria-label={texts.listActions}
          aria-haspopup="dialog"
          onClick={onMenu}
        >
          <Ellipsis aria-hidden="true" />
        </Button>
      </div>
      {create.hint !== null && (
        <p id={hintId} className={styles.hint}>
          {create.hint}
        </p>
      )}
    </header>
  );
}
