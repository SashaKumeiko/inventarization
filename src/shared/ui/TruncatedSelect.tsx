import { ChevronDown } from "lucide-react";
import { useIsTruncated } from "../hooks/useIsTruncated.ts";
import { useLongPressTooltip } from "../hooks/useLongPressTooltip.ts";
import field from "./field.module.css";
import styles from "./TruncatedSelect.module.css";

interface TruncatedSelectProps<Value extends string> {
  value: Value;
  options: readonly { value: Value; label: string }[];
  disabled?: boolean;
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
  onChange,
}: TruncatedSelectProps<Value>): React.JSX.Element {
  const label = options.find((option): boolean => option.value === value)?.label ?? "";
  const { ref: measureRef, truncated } = useIsTruncated(label, "width");
  const { tooltipId, open, triggerProps } = useLongPressTooltip(truncated);

  return (
    <span className={styles.wrapper}>
      <select
        className={`${field.control} ${styles.select}`}
        value={value}
        disabled={disabled}
        aria-describedby={truncated ? tooltipId : undefined}
        {...triggerProps}
        onChange={(event): void => {
          const selected = options.find(
            (option): boolean => option.value === event.currentTarget.value,
          );
          if (selected) onChange(selected.value);
        }}
      >
        {options.map((option): React.JSX.Element => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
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
