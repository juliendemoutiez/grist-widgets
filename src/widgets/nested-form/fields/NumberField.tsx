import { useState } from 'react';
import type { FieldProps } from './types';
import { StaticValue } from './StaticValue';

export function NumberField({ value, onChange, onSave, columnMeta, readOnly }: FieldProps) {
  // Text being typed: going through a number would turn "0." or "1.50" into something else
  const [typed, setTyped] = useState<string | null>(null);
  const text = typed ?? (value == null || value === '' ? '' : String(value));
  const isInteger = columnMeta?.type === 'Int';

  if (readOnly) return <StaticValue>{text}</StaticValue>;
  return (
    <input
      type="number"
      className="meta-row__input"
      value={text}
      style={{ width: `${Math.max((text || 'Vide').length + 2, 3)}ch` }}
      min={0}
      step={isInteger ? 1 : 'any'}
      placeholder="Vide"
      onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
      onChange={(e) => {
        const next = e.target.value;
        setTyped(next);
        const number = isInteger ? parseInt(next, 10) : parseFloat(next);
        onChange(isNaN(number) ? null : number); // null when cleared: 0 is a value like any other
      }}
      onBlur={() => { setTyped(null); onSave(); }}
    />
  );
}
