import type { ColumnMeta } from '@lib';
import type { FieldDef } from '../config/types';

/** Props shared by the field components. FormField picks the component from the column type. */
export interface FieldProps {
  field: FieldDef;
  value: unknown;
  onChange: (value: unknown) => void;
  /** Persist the last change: on blur for inputs, on select for pickers. */
  onSave: () => void;
  columnMeta: ColumnMeta | undefined;
  readOnly: boolean;
}
