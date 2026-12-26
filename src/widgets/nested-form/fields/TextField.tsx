import { useRef } from 'react';
import { applyTransform, Avatar, Icon } from '@lib';
import type { FieldProps } from './types';
import { StaticValue } from './StaticValue';

function MailLink({ address }: { address: string }) {
  return (
    <a href={`mailto:${address}`} className="meta-row__mailto" title={`Envoyer un email à ${address}`}>
      <Icon name="mail" />
    </a>
  );
}

export function TextField({ field, value, onChange, onSave, readOnly }: FieldProps) {
  const edited = useRef(false);
  const text = value != null ? String(value) : '';

  if (readOnly) {
    if (!text) return <StaticValue />;
    return (
      <StaticValue>
        {field.avatar && <Avatar fullName={text} size="xsmall" />}
        {text}
        {field.mailto && <MailLink address={text} />}
      </StaticValue>
    );
  }

  const handleBlur = () => {
    // Only a text the user typed is transformed, not one they merely clicked in
    if (edited.current && field.transform) onChange(applyTransform(text, field.transform));
    edited.current = false;
    onSave();
  };

  const input = (
    <span
      className={`meta-row__input-sizer${field.mailto ? ' meta-row__input-sizer--capped' : ''}`}
      data-value={text}
    >
      <input
        type="text"
        className="meta-row__input"
        value={text}
        placeholder="Vide"
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
        onChange={(e) => { edited.current = true; onChange(e.target.value); }}
        onBlur={handleBlur}
      />
    </span>
  );
  if (!field.mailto) return input;
  return (
    <div className="meta-row__link-wrap">
      {input}
      {text && <MailLink address={text} />}
    </div>
  );
}
