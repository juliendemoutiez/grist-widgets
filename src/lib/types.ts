/** Navigation screen identifier — apps define a stricter union locally. */
export type ScreenName = string;

export interface ScreenEntry {
  screen: ScreenName;
  props?: Record<string, unknown>;
}
