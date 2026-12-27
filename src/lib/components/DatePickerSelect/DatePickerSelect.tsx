import './DatePickerSelect.scss';
import { useState } from 'react';
import { Icon } from '../../ui/Icon';
import { Popover } from '../../ui/Popover';
import { formatDate, gristTsToDate } from '../../utils/grist';
import { addMonths, getMonthCells, isSameDay, startOfMonth, today } from './calendar';

const MONTHS_FR = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
];

const WEEKDAYS_FR = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

/** Mounted only while the dropdown is open, so it always starts on the selected month. */
function Calendar({ selected, onPick }: { selected: Date | null; onPick: (day: Date) => void }) {
  const now = today();
  const [month, setMonth] = useState(() => startOfMonth(selected ?? now));

  return (
    <>
      <div className="date-picker-select__nav-row">
        <button type="button" className="date-picker-select__nav" aria-label="Mois précédent" onClick={() => setMonth(addMonths(month, -1))}>
          <Icon name="chevron_left" />
        </button>
        <span className="date-picker-select__month-label">
          {MONTHS_FR[month.getUTCMonth()]} {month.getUTCFullYear()}
        </span>
        <button type="button" className="date-picker-select__nav" aria-label="Mois suivant" onClick={() => setMonth(addMonths(month, 1))}>
          <Icon name="chevron_right" />
        </button>
      </div>

      <div className="date-picker-select__grid">
        {WEEKDAYS_FR.map((weekday, i) => (
          <span key={i} className="date-picker-select__weekday">{weekday}</span>
        ))}
        {getMonthCells(month).map((day, i) => day ? (
          <button
            key={i}
            type="button"
            className={[
              'date-picker-select__day',
              isSameDay(day, now) ? 'date-picker-select__day--today' : '',
              selected && isSameDay(day, selected) ? 'date-picker-select__day--selected' : '',
            ].filter(Boolean).join(' ')}
            onClick={() => onPick(day)}
          >
            {day.getUTCDate()}
          </button>
        ) : <span key={i} />)}
      </div>
    </>
  );
}

interface DatePickerSelectProps {
  /** Grist date: seconds at midnight UTC. */
  value: number | null | undefined;
  onChange: (value: number | null) => void;
  placeholder?: string;
  required?: boolean;
}

export function DatePickerSelect({ value, onChange, placeholder = 'Choisir une date...', required }: DatePickerSelectProps) {
  const [open, setOpen] = useState(false);
  const selected = gristTsToDate(value);

  return (
    <div className="date-picker-select">
      <Popover
        open={open}
        onOpenChange={setOpen}
        width={228}
        trigger={
          <button
            type="button"
            className={`date-picker-select__trigger${selected ? '' : ' date-picker-select__trigger--empty'}`}
          >
            {selected ? formatDate(value) : placeholder}
          </button>
        }
      >
        <div className="date-picker-select__panel">
          <Calendar selected={selected} onPick={(day) => { onChange(day.getTime() / 1000); setOpen(false); }} />
          {selected && !required && (
            <button type="button" className="date-picker-select__clear" onClick={() => { onChange(null); setOpen(false); }}>
              <Icon name="close" />
              Effacer
            </button>
          )}
        </div>
      </Popover>

      {!required && (
        <button
          type="button"
          className="date-picker-select__reset"
          title="Effacer"
          style={selected ? undefined : { visibility: 'hidden' }}
          onClick={() => onChange(null)}
        >
          <Icon name="close" />
        </button>
      )}
    </div>
  );
}
