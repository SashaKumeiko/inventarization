/** Варіант випадного списку (`TruncatedSelect`). */
export interface SelectOption<Value extends string> {
  value: Value;
  label: string;
}

/** Група варіантів випадного списку з підписом (`<optgroup>`). */
export interface SelectGroup<Value extends string> {
  label: string;
  options: readonly SelectOption<Value>[];
}
