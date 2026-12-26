import { useState } from 'react';

interface NumberInputProps {
  value: unknown;
  /** null when the field is cleared: 0 is a value like any other. */
  onChange: (value: number | null) => void;
  onBlur?: () => void;
  integer?: boolean;
}

export function NumberInput({ value, onChange, onBlur, integer }: NumberInputProps) {
  // Text being typed: going through a number would turn "0." or "1.50" into something else
  const [typed, setTyped] = useState<string | null>(null);
  const text = typed ?? (value == null || value === '' ? '' : String(value));

  return (
    <input
      type="number"
      className="meta-row__input"
      value={text}
      style={{ width: `${Math.max((text || 'Vide').length + 2, 3)}ch` }}
      min={0}
      step={integer ? 1 : 'any'}
      placeholder="Vide"
      onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
      onChange={(e) => {
        const next = e.target.value;
        setTyped(next);
        const number = integer ? parseInt(next, 10) : parseFloat(next);
        onChange(isNaN(number) ? null : number);
      }}
      onBlur={() => { setTyped(null); onBlur?.(); }}
    />
  );
}
