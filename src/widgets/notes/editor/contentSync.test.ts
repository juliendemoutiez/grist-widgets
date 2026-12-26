import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AUTOSAVE_DELAY_MS, createContentSync, ECHO_DELAY_MS } from './contentSync';

function setup() {
  const save = vi.fn<(content: string) => Promise<boolean>>().mockResolvedValue(true);
  const show = vi.fn<(content: string) => void>();
  return { save, show, sync: createContentSync({ initial: 'start', save, show }) };
}

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

describe('saving', () => {
  it('saves nothing when the note is only opened and left', async () => {
    const { sync, save } = setup();
    sync.receive('start');
    await sync.flush();
    await vi.runAllTimersAsync();
    expect(save).not.toHaveBeenCalled();
  });

  it('saves once, after the last edit', async () => {
    const { sync, save } = setup();
    sync.edit('a');
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY_MS - 1);
    sync.edit('ab');
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY_MS - 1);
    expect(save).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(save.mock.calls).toEqual([['ab']]);
  });

  it('saves at once when leaving the note, and not again later', async () => {
    const { sync, save } = setup();
    sync.edit('a');
    await sync.flush();
    await vi.runAllTimersAsync();
    expect(save.mock.calls).toEqual([['a']]);
  });

  it('tries a failed save again when leaving the note', async () => {
    const { sync, save } = setup();
    save.mockResolvedValueOnce(false);
    sync.edit('a');
    await sync.flush();
    await sync.flush();
    expect(save.mock.calls).toEqual([['a'], ['a']]);
  });
});

describe('changes made elsewhere', () => {
  it('shows them when nothing is being edited', () => {
    const { sync, show } = setup();
    sync.receive('theirs');
    expect(show.mock.calls).toEqual([['theirs']]);
  });

  it('never replaces unsaved text', async () => {
    const { sync, save, show } = setup();
    sync.edit('mine');
    sync.receive('theirs');
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY_MS);
    sync.receive('mine');
    await vi.runAllTimersAsync();
    expect(show).not.toHaveBeenCalled();
    expect(save.mock.calls).toEqual([['mine']]);
  });

  it('never replaces text whose save failed', async () => {
    const { sync, save, show } = setup();
    save.mockResolvedValue(false);
    sync.edit('mine');
    await sync.flush();
    sync.receive('theirs');
    await vi.runAllTimersAsync();
    expect(show).not.toHaveBeenCalled();
  });

  it('does not take our own save coming back for a change', async () => {
    const { sync, show } = setup();
    sync.edit('a');
    await sync.flush();
    sync.edit('ab');
    sync.receive('a');
    await sync.flush();
    sync.receive('ab');
    await vi.runAllTimersAsync();
    expect(show).not.toHaveBeenCalled();
  });

  it('shows a change that arrived during a save once Grist has settled', async () => {
    const { sync, show } = setup();
    sync.edit('mine');
    await sync.flush();
    sync.receive('theirs, after mine');
    expect(show).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(ECHO_DELAY_MS);
    expect(show.mock.calls).toEqual([['theirs, after mine']]);
  });

  it('keeps the text when Grist is slow to send our save back', async () => {
    const { sync, show } = setup();
    sync.edit('mine');
    await sync.flush();
    await vi.advanceTimersByTimeAsync(ECHO_DELAY_MS * 5);
    sync.receive('mine');
    expect(show).not.toHaveBeenCalled();
  });
});
