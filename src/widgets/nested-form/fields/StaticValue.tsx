import type { ReactNode } from 'react';
import { Icon } from '@lib';
import type { PickerOption } from '@lib';

/** Read-only value, with a dash when there is nothing to show. */
export function StaticValue({ children }: { children?: ReactNode }) {
  const isEmpty = children == null || children === '' || (Array.isArray(children) && children.length === 0);
  return <span className="meta-row__value-static">{isEmpty ? '—' : children}</span>;
}

interface StaticChipProps {
  label: string;
  option?: PickerOption;
  /** Adds a link icon opening the related record. */
  onOpen?: () => void;
}

export function StaticChip({ label, option, onOpen }: StaticChipProps) {
  return (
    <span
      className="picker-select__relation-chip"
      style={option?.fillColor ? { backgroundColor: option.fillColor, color: option.textColor } : undefined}
    >
      {onOpen && <Icon name="link" className="picker-select__relation-link" onClick={onOpen} />}
      {label}
    </span>
  );
}
