import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLongPressTooltip } from "../hooks/useLongPressTooltip.ts";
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
  const measureRef = useRef<HTMLSpanElement>(null);
  const [truncated, setTruncated] = useState(false);
  const { tooltipId, open, triggerProps } = useLongPressTooltip(truncated);
  const label = options.find((option): boolean => option.value === value)?.label ?? "";

  useEffect((): (() => void) => {
    const element = measureRef.current;
    const measure = (): void => {
      if (element?.textContent === label) setTruncated(element.scrollWidth > element.clientWidth);
    };
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    if (element) observer?.observe(element);
    return (): void => {
      observer?.disconnect();
    };
  }, [label]);

  return (
    <span className={styles.wrapper}>
      <select
        className={styles.select}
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
