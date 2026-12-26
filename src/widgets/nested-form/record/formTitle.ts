import type { FormConfig } from '@lib';
import { gristTsToDate } from '@lib';
import type { Values } from './recordStore';

/** Title of a form, derived from its record. Empty when there is nothing to show yet. */
export function formTitle(config: FormConfig, values: Values, titleType: string | undefined): string {
  if (config.titleFormula) return config.titleFormula(values);
  const value = values[config.titleColId];
  if (config.titlePrefix) {
    const date = typeof value === 'number' ? gristTsToDate(value) : null;
    if (date) {
      return config.titlePrefix + date.toLocaleDateString('fr-FR', {
        day: 'numeric', month: 'long', year: 'numeric',
        // A Date cell is midnight UTC: another timezone could show the day before
        timeZone: titleType === 'Date' ? 'UTC' : undefined,
      });
    }
    return '';
  }
  return value != null ? String(value) : '';
}
