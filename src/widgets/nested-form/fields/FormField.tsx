import './FormField.scss';
import type { ReactNode } from 'react';
import { Icon, parseRefListTarget, parseRefTarget } from '@lib';
import type { FieldProps } from './types';
import { AttachmentsField } from './AttachmentsField';
import { BoolField } from './BoolField';
import { ChoiceField } from './ChoiceField';
import { DateField, DateTimeField } from './DateField';
import { HyperlinkField } from './HyperlinkField';
import { NumberField } from './NumberField';
import { RefField } from './RefField';
import { TextField } from './TextField';

export interface FormFieldProps extends FieldProps {
  /** Create a choice in the column (Choice and ChoiceList). */
  onCreateChoice: (label: string) => Promise<void>;
  /** Open a sub-form to add a related record (Ref and RefList). */
  onAddRef: () => void;
  /** Open the sub-form of a related record (Ref and RefList). */
  onOpenRef: (id: string, label: string) => void;
  /** Changes when the related records must be read again. */
  refReloadKey: number;
}

function renderField({ onCreateChoice, onAddRef, onOpenRef, refReloadKey, ...props }: FormFieldProps): ReactNode {
  const { field, columnMeta } = props;
  const type = columnMeta?.type ?? 'Text';

  const refTable = parseRefTarget(type) ?? parseRefListTarget(type);
  if (refTable) {
    return (
      <RefField
        {...props}
        table={refTable}
        multiple={type.startsWith('RefList:')}
        reloadKey={refReloadKey}
        onAdd={field.refAddScreen ? onAddRef : undefined}
        onOpen={field.refEditScreen ? onOpenRef : undefined}
      />
    );
  }

  // "DateTime:Europe/Paris" → "DateTime"
  switch (type.split(':')[0]) {
    case 'Attachments': return <AttachmentsField {...props} />;
    case 'Bool':        return <BoolField {...props} />;
    case 'Choice':
    case 'ChoiceList':
      return (
        <ChoiceField
          {...props}
          multiple={type === 'ChoiceList'}
          onCreate={field.createChoice ? onCreateChoice : undefined}
        />
      );
    case 'Date':        return <DateField {...props} />;
    case 'DateTime':    return <DateTimeField {...props} />;
    case 'Int':
    case 'Numeric':     return <NumberField {...props} />;
  }
  if (columnMeta?.widgetOptions?.widget === 'HyperLink') return <HyperlinkField {...props} />;

  // Without a known type, saving a reference or a date as text would damage the cell
  const isText = props.value == null || typeof props.value === 'string';
  return <TextField {...props} readOnly={props.readOnly || (!columnMeta && !isText)} />;
}

/** One row of the form: icon, label, and the input matching the column type. */
export function FormField(props: FormFieldProps) {
  return (
    <div className="meta-row">
      <div className="meta-row__label">
        <Icon name={props.field.icon} />
        <span>{props.field.label}</span>
      </div>
      <div className="meta-row__value">{renderField(props)}</div>
    </div>
  );
}
