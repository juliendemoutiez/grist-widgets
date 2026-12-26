import type { FieldProps } from './types';

export function BoolField({ field, value, onChange, onSave, readOnly }: FieldProps) {
  const checked = Boolean(value);
  return (
    <div className="meta-row__toggle-wrap">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={field.label}
        className={`form-toggle${checked ? ' form-toggle--on' : ''}${readOnly ? ' form-toggle--readonly' : ''}`}
        disabled={readOnly}
        onClick={() => { onChange(!checked); onSave(); }}
      >
        <span className="form-toggle__thumb" />
      </button>
    </div>
  );
}
