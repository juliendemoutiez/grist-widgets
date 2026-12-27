import { useState } from 'react';

function read<T>(key: string, allowed: readonly T[], initial: T): T {
  try {
    const saved = localStorage.getItem(key);
    return allowed.find((value) => String(value) === saved) ?? initial;
  } catch {
    return initial; // the browser may block storage in an embedded page
  }
}

/** State remembered in the browser. A saved value that is not one of `allowed` is ignored. */
export function useStoredState<T extends string | boolean>(key: string, allowed: readonly T[], initial: T) {
  const [value, setValue] = useState<T>(() => read(key, allowed, initial));

  const store = (next: T) => {
    setValue(next);
    try {
      localStorage.setItem(key, String(next));
    } catch {
      // not remembered, but still applied
    }
  };

  return [value, store] as const;
}
