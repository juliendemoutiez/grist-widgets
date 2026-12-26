import { gristTsToDate } from '@lib';
import type { ScreenConfig } from '../config/types';
import type { Values } from './recordStore';

/** Title of a form, derived from its record. Empty when there is nothing to show yet. */
export function formTitle(config: ScreenConfig, values: Values, titleType: string | undefined): string {
  if (config.titleText != null) return config.titleText;
  const value = config.titleColId ? values[config.titleColId] : null;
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
