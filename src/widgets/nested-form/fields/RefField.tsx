import { decodeRefList, PickerSelect } from '@lib';
import type { FieldProps } from './types';
import { StaticChip, StaticValue } from './StaticValue';
import { useRefOptions } from './useRefOptions';

interface RefFieldProps extends FieldProps {
  /** Table the column refers to. */
  table: string;
  /** RefList column, as opposed to Ref. */
  multiple: boolean;
  reloadKey: number;
  onAdd?: () => void;
  onOpen?: (id: string, label: string) => void;
}

export function RefField({ field, value, onChange, onSave, readOnly, table, multiple, reloadKey, onAdd, onOpen }: RefFieldProps) {
  const options = useRefOptions(table, field.refLabelCol ?? 'Nom', reloadKey);
  const selected = multiple
    ? decodeRefList(value).map(String)
    : typeof value === 'number' && value !== 0 ? [String(value)] : []; // an empty Ref holds 0

  if (!options && selected.length > 0) {
    return <>{selected.map((id) => <span key={id} className="meta-row__skeleton" />)}</>;
  }

  const labelOf = (id: string) => options?.find((o) => o.value === id)?.label;

  if (readOnly) {
    return (
      <StaticValue>
        {selected.map((id) => (
          <StaticChip key={id} label={labelOf(id) ?? '—'} onOpen={onOpen && (() => onOpen(id, labelOf(id) ?? ''))} />
        ))}
      </StaticValue>
    );
  }

  const common = {
    options: options ?? [],
    placeholder: 'Choisir...',
    addLabel: field.addLabel,
    onAdd,
    relation: true,
    onClickSelected: onOpen && ((id: string) => onOpen(id, labelOf(id) ?? '')),
  };
  return multiple ? (
    <PickerSelect
      {...common}
      mode="multi"
      value={selected}
      onChange={(ids) => { onChange(ids.length > 0 ? ['L', ...ids.map(Number)] : null); onSave(); }}
    />
  ) : (
    <PickerSelect
      {...common}
      value={selected[0]}
      onChange={(id) => { onChange(id ? Number(id) : 0); onSave(); }}
    />
  );
}
