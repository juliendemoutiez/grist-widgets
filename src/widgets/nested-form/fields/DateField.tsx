import { DatePickerSelect, formatDate, formatDateTime, fromDateTimeLocal, toDateTimeLocal } from '@lib';
import type { FieldProps } from './types';
import { StaticValue } from './StaticValue';

export function DateField({ field, value, onChange, onSave, readOnly }: FieldProps) {
  if (readOnly) return <StaticValue>{formatDate(value)}</StaticValue>;
  return (
    <DatePickerSelect
      value={value as number | null}
      onChange={(v) => { onChange(v); onSave(); }}
      placeholder="Choisir..."
      required={field.required}
    />
  );
}

export function DateTimeField({ value, onChange, onSave, readOnly }: FieldProps) {
  if (readOnly) return <StaticValue>{formatDateTime(value)}</StaticValue>;
  return (
    <input
      type="datetime-local"
      className="meta-row__input"
      value={toDateTimeLocal(value)}
      onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
      onChange={(e) => onChange(e.target.value ? fromDateTimeLocal(e.target.value) : null)}
      onBlur={onSave}
    />
  );
}
