import { useCallback, useEffect, useRef, useState } from 'react';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

/** Overall status of possibly concurrent saves. `trackSave` resolves to whether the save succeeded. */
export function useSaveStatus() {
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const pending = useRef(0);
  const failed = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const trackSave = useCallback(async (save: () => Promise<void>): Promise<boolean> => {
    clearTimeout(timer.current);
    if (pending.current === 0) failed.current = false;
    pending.current += 1;
    setSaveStatus('saving');
    let ok = true;
    try {
      await save();
    } catch {
      ok = false;
      failed.current = true;
    }
    pending.current -= 1;
    if (pending.current === 0) {
      setSaveStatus(failed.current ? 'error' : 'saved');
      // An error stays until the next save: the text on screen is not in Grist.
      if (!failed.current) timer.current = setTimeout(() => setSaveStatus('idle'), 2000);
    }
    return ok;
  }, []);

  return { saveStatus, trackSave };
}
