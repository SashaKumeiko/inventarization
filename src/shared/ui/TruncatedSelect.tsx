import { ChevronDown } from "lucide-react";
import { useIsTruncated } from "../hooks/useIsTruncated.ts";
import { useLongPressTooltip } from "../hooks/useLongPressTooltip.ts";
import type { SelectGroup, SelectOption } from "../types/select.ts";
import field from "./field.module.css";
import styles from "./TruncatedSelect.module.css";

interface TruncatedSelectProps<Value extends string> {
  value: Value;
  /** Варіанти підряд або групами з підписом (`<optgroup>`). */
  options: readonly SelectOption<Value>[] | readonly SelectGroup<Value>[];
  disabled?: boolean;
  "aria-label"?: string;
  /** Клас обгортки — розташування поля в рядку. */
  className?: string;
  onChange: (value: Value) => void;
}

/**
 * Випадний список із власною стрілкою. У вузькому полі обрізає назву вибраного варіанта трьома
 * крапками, а повну показує тултіпом на довгий дотик (лише коли назва справді не влазить).
 */
export function TruncatedSelect<Value extends string>({
  value,
  options,
  disabled = false,
  "aria-label": ariaLabel,
  className,
  onChange,
}: TruncatedSelectProps<Value>): React.JSX.Element {
  const flat = options.flatMap((entry): readonly SelectOption<Value>[] =>
    "options" in entry ? entry.options : [entry],
  );
  const label = flat.find((option): boolean => option.value === value)?.label ?? "";
  const { ref: measureRef, truncated } = useIsTruncated(label);
  const { tooltipId, open, triggerProps } = useLongPressTooltip(truncated);

  return (
    <span className={className ? `${styles.wrapper} ${className}` : styles.wrapper}>
      <select
        className={`${field.control} ${styles.select}`}
        value={value}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-describedby={truncated ? tooltipId : undefined}
        {...triggerProps}
        onChange={(event): void => {
          const selected = flat.find(
            (option): boolean => option.value === event.currentTarget.value,
          );
          if (selected) onChange(selected.value);
        }}
      >
        {options.map((entry): React.JSX.Element =>
          "options" in entry ? (
            <optgroup key={entry.label} label={entry.label}>
              {entry.options.map(optionElement)}
            </optgroup>
          ) : (
            optionElement(entry)
          ),
        )}
      </select>
      <ChevronDown className={styles.chevron} aria-hidden="true" />
      <span ref={measureRef} className={styles.measure} aria-hidden="true">
        {label}
      </span>
      {truncated && (
        <span id={tooltipId} role="tooltip" className={styles.tooltip} data-open={open}>
          {label}
        </span>
      )}
    </span>
  );
}

function optionElement<Value extends string>(option: SelectOption<Value>): React.JSX.Element {
  return (
    <option key={option.value} value={option.value}>
      {option.label}
    </option>
  );
}
