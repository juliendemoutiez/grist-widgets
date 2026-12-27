import './PickerSelect.scss';
import { useState } from 'react';
import { Avatar } from '../../ui/Avatar';
import { Icon } from '../../ui/Icon';
import { Popover } from '../../ui/Popover';

export interface PickerOption {
  value: string;
  label: string;
  fillColor?: string;
  textColor?: string;
}

interface CommonProps {
  options: PickerOption[];
  placeholder?: string;
  addLabel?: string;
  onAdd?: () => void;
  /** When provided, shows a "Créer 'xxx'" option for unrecognized search text. */
  onCreate?: (label: string) => void;
  /** The options are records of another table. */
  relation?: boolean;
  /** Open a selected record. */
  onClickSelected?: (value: string) => void;
  avatar?: boolean;
}

interface SingleProps extends CommonProps {
  mode?: 'single';
  value: string | undefined;
  onChange: (value: string | undefined) => void;
}

interface MultiProps extends CommonProps {
  mode: 'multi';
  value: string[];
  onChange: (value: string[]) => void;
}

type PickerSelectProps = SingleProps | MultiProps;

// ─── Chip ─────────────────────────────────────────────────────────────────────

interface OptionChipProps {
  option: PickerOption;
  relation?: boolean;
  avatar?: boolean;
  /** Show the link icon of a relation; clicking it calls `onOpen` when provided. */
  link?: boolean;
  onOpen?: () => void;
}

function OptionChip({ option, relation, avatar, link, onOpen }: OptionChipProps) {
  if (relation) {
    return (
      <span className="picker-select__relation-chip">
        {link && (
          <Icon
            name="link"
            className={onOpen && 'picker-select__relation-link'}
            onClick={onOpen && ((e) => { e.stopPropagation(); onOpen(); })}
          />
        )}
        {option.label}
      </span>
    );
  }
  if (option.fillColor || option.textColor) {
    return (
      <span
        className="picker-select__color-chip"
        style={{ backgroundColor: option.fillColor || '#f0f0f0', color: option.textColor || '#333' }}
      >
        {option.label}
      </span>
    );
  }
  return (
    <span className="picker-select__chip">
      {avatar && <Avatar fullName={option.label} size="xsmall" />}
      {option.label}
    </span>
  );
}

// ─── Dropdown content ─────────────────────────────────────────────────────────

/** Mounted only while the dropdown is open, so the search starts empty each time. */
function PickerOptions({ onClose, ...props }: PickerSelectProps & { onClose: () => void }) {
  const { options, onCreate, onAdd, addLabel = 'Ajouter', relation, avatar } = props;
  const [search, setSearch] = useState('');

  const isMulti = props.mode === 'multi';
  const selected = props.mode === 'multi' ? props.value : props.value === undefined ? [] : [props.value];

  const newLabel = search.trim();
  const filtered = options.filter((o) => o.label.toLowerCase().includes(search.toLowerCase()));
  const canCreate = onCreate !== undefined && newLabel !== ''
    && !options.some((o) => o.label.toLowerCase() === newLabel.toLowerCase());

  const pick = (value: string) => {
    if (props.mode === 'multi') {
      props.onChange(selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value]);
    } else {
      props.onChange(value);
      onClose();
    }
  };

  const create = () => {
    onCreate?.(newLabel);
    setSearch('');
    if (!isMulti) onClose();
  };

  return (
    <>
      <div className="picker-select__search">
        <Icon name="search" className="picker-select__search-icon" />
        <input
          type="text"
          className="picker-select__search-input"
          placeholder="Rechercher..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <ul className="picker-select__list">
        {props.mode !== 'multi' && selected.length > 0 && (
          <li
            className="picker-select__option picker-select__option--clear"
            onClick={() => { props.onChange(undefined); onClose(); }}
          >
            <Icon name="close" />
            Effacer
          </li>
        )}
        {filtered.length === 0 && !canCreate && <li className="picker-select__empty">Aucun résultat</li>}
        {filtered.map((option) => {
          const isSelected = selected.includes(option.value);
          return (
            <li
              key={option.value}
              className={`picker-select__option${isSelected ? ' picker-select__option--selected' : ''}`}
              onClick={() => pick(option.value)}
            >
              {isMulti && (
                <span className={`picker-select__checkbox${isSelected ? ' picker-select__checkbox--checked' : ''}`}>
                  {isSelected && <Icon name="check" />}
                </span>
              )}
              <OptionChip option={option} relation={relation} avatar={avatar} link />
            </li>
          );
        })}
        {canCreate && (
          <li
            className={`picker-select__option picker-select__option--create${filtered.length > 0 ? ' picker-select__option--create--bordered' : ''}`}
            onClick={create}
          >
            <Icon name="add" />
            Créer &ldquo;{newLabel}&rdquo;
          </li>
        )}
      </ul>
      {onAdd && (
        <button type="button" className="picker-select__add" onClick={() => { onAdd(); onClose(); }}>
          <Icon name="add" />
          {addLabel}
        </button>
      )}
    </>
  );
}

// ─── Select ───────────────────────────────────────────────────────────────────

export function PickerSelect(props: PickerSelectProps) {
  const { options, placeholder = 'Choisir...', relation, avatar, onClickSelected } = props;
  const [open, setOpen] = useState(false);

  const optionOf = (value: string) => options.find((o) => o.value === value);
  const chipOf = (option: PickerOption) => (
    <OptionChip
      key={option.value}
      option={option}
      relation={relation}
      avatar={avatar}
      link={onClickSelected !== undefined}
      onOpen={onClickSelected && (() => onClickSelected(option.value))}
    />
  );

  const renderSelected = () => {
    if (props.mode === 'multi') {
      if (props.value.length === 0) return null;
      return (
        <span className="picker-select__chips">
          {props.value.map((value) => chipOf(optionOf(value) ?? { value, label: value }))}
        </span>
      );
    }
    const option = props.value === undefined ? undefined : optionOf(props.value);
    return option ? chipOf(option) : null;
  };

  return (
    <div className="picker-select">
      <Popover
        open={open}
        onOpenChange={setOpen}
        width={220}
        trigger={
          <button type="button" className="picker-select__trigger">
            {renderSelected() ?? <span className="picker-select__placeholder">{placeholder}</span>}
          </button>
        }
      >
        <PickerOptions {...props} onClose={() => setOpen(false)} />
      </Popover>
    </div>
  );
}
