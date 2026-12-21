// Run with bun test tests/editor-draft.test.tsx
import { afterEach, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { act, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { useDraftBackup } from '@/hooks/useDraftBackup';
import {
  latestDraft,
  readDraftBackup,
  writeDraftBackup,
} from '@/lib/editor-draft';

const browser = new Window();
Object.assign(globalThis, {
  window: browser,
  document: browser.document,
  localStorage: browser.localStorage,
  IS_REACT_ACT_ENVIRONMENT: true,
});

const key = 'vine:draft:v1:alice:team:post';
const metadata = {
  title: 'Test',
  slug: '',
  excerpt: '',
  tagSlugs: [],
  status: 'draft' as const,
  publishedAt: 123,
};
const contentJson = { type: 'doc', content: [{ type: 'paragraph' }] };

function setup() {
  const container = document.createElement('div');
  const root = createRoot(container);
  const writes: string[] = [];
  let clears = 0;
  let finish: (() => void) | undefined;
  const request = new Promise<void>((resolve) => {
    finish = resolve;
  });

  function Editor({ title, enabled }: { title: string; enabled: boolean }) {
    const clearBackup = useDraftBackup({
      localDraftKey: key,
      signature: title,
      enabled,
      changed: !!title,
      recovered: false,
      snapshot: () => ({ ...metadata, title, contentJson }),
      save: async (data) => {
        writes.push(data.title);
        await request;
      },
      clear: async () => {
        clears++;
      },
    });
    return <button onClick={clearBackup}>Clear</button>;
  }

  const render = (title: string, enabled = true) => {
    act(() =>
      root.render(
        <StrictMode>
          <Editor title={title} enabled={enabled} />
        </StrictMode>,
      ),
    );
  };
  const unmount = () => act(() => root.unmount());
  return {
    render,
    writes,
    unmount,
    finish,
    clears: () => clears,
    reset: () =>
      act(() => (container.firstElementChild as HTMLButtonElement).click()),
  };
}

afterEach(() => localStorage.clear());

test('recovery respects user scope and newer remote drafts or posts', () => {
  const local = { metadata, contentJson, updatedAt: 15 };
  writeDraftBackup(key, local);
  expect(readDraftBackup(key)).toEqual(local);
  expect(readDraftBackup('vine:draft:v1:bob:team:post')).toBeNull();
  const remote = { ...local, updatedAt: 12 };
  expect(latestDraft(local, remote, 10)).toBe(local);
  expect(latestDraft(local, remote, 15)).toBeNull();
  expect(latestDraft(remote, local, 10)).toBe(local);
  localStorage.setItem(key, '{bad data');
  expect(readDraftBackup(key)).toBeNull();
});

test('rapid edits, status renders and slow saves keep the latest draft', async () => {
  const editor = setup();
  try {
    editor.render('a');
    await Bun.sleep(400);
    editor.render('ab');
    await Bun.sleep(1200);
    editor.render('ab');
    await Bun.sleep(1550);
    expect(editor.writes).toEqual([]);
    expect(readDraftBackup(key)?.metadata.title).toBe('ab');
    await Bun.sleep(450);
    expect(editor.writes).toEqual(['ab']);
    editor.render('abc');
    editor.render('ab');
    expect(readDraftBackup(key)?.metadata.title).toBe('ab');
    editor.render('abc');
    editor.finish?.();
    await Bun.sleep(0);
    expect(readDraftBackup(key)?.metadata.title).toBe('abc');
    editor.render('ab');
    editor.render('ab', false);
    editor.render('ab');
    await Bun.sleep(3200);
    expect(editor.writes).toEqual(['ab']);
    expect(readDraftBackup(key)).toBeNull();
    editor.render('');
    expect(editor.clears()).toBe(1);
  } finally {
    editor.unmount();
  }
}, 10000);

test('clear cancels a queued save, unmount leaves recovery available', async () => {
  const editor = setup();
  editor.render('draft');
  editor.reset();
  expect(readDraftBackup(key)).toBeNull();
  const next = setup();
  next.render('unsynced');
  next.unmount();
  expect(readDraftBackup(key)?.metadata.title).toBe('unsynced');
  await Bun.sleep(3200);
  expect(editor.writes).toEqual([]);
  expect(next.writes).toEqual([]);
  editor.unmount();
});
