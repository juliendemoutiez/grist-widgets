import { useMemo } from 'react';
import { decodeChoiceList, PickerSelect } from '@lib';
import type { ColumnMeta, PickerOption } from '@lib';
import type { FieldProps } from './types';
import { StaticChip, StaticValue } from './StaticValue';

interface ChoiceFieldProps extends FieldProps {
  /** ChoiceList column, as opposed to Choice. */
  multiple: boolean;
  onCreate?: (label: string) => Promise<void>;
}

function choiceOptions(meta: ColumnMeta | undefined): PickerOption[] {
  const { choices = [], choiceOptions: styles = {} } = meta?.widgetOptions ?? {};
  return [...choices]
    .sort((a, b) => a.localeCompare(b, 'fr'))
    .map((label) => ({
      value: label,
      label,
      fillColor: styles[label]?.fillColor,
      textColor: styles[label]?.textColor,
    }));
}

export function ChoiceField({ field, value, onChange, onSave, columnMeta, readOnly, multiple, onCreate }: ChoiceFieldProps) {
  const options = useMemo(() => choiceOptions(columnMeta), [columnMeta]);
  const selected = multiple ? decodeChoiceList(value) : value != null && value !== '' ? [String(value)] : [];

  if (readOnly) {
    return (
      <StaticValue>
        {selected.map((v) => <StaticChip key={v} label={v} option={options.find((o) => o.value === v)} />)}
      </StaticValue>
    );
  }

  const handleCreate = onCreate && ((label: string) => {
    onChange(multiple ? ['L', ...selected, label] : label);
    // Save once the choice exists, so widgets refreshing on the record change see it
    onCreate(label).catch(() => {}).finally(onSave);
  });

  if (multiple) {
    return (
      <PickerSelect
        mode="multi"
        options={options}
        value={selected}
        onChange={(v) => { onChange(['L', ...v]); onSave(); }}
        onCreate={handleCreate}
      />
    );
  }
  return (
    <PickerSelect
      options={options}
      value={selected[0]}
      onChange={(v) => { onChange(v ?? ''); onSave(); }}
      placeholder="Choisir..."
      avatar={field.avatar}
      onCreate={handleCreate}
    />
  );
}
