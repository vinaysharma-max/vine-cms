'use client';

import { useCallback, useEffect, useEffectEvent, useRef } from 'react';
import type { SaveEditorDraftData } from '@/hooks/useEditorPersistence';
import { removeDraftBackup, writeDraftBackup } from '@/lib/editor-draft';

const DRAFT_SAVE_DELAY_MS = 3000;

type Options = {
  localDraftKey: string;
  signature: string;
  enabled: boolean;
  changed: boolean;
  recovered: boolean;
  snapshot: () => SaveEditorDraftData;
  save: (data: SaveEditorDraftData) => Promise<unknown>;
  clear: () => Promise<unknown>;
};

export function useDraftBackup({
  localDraftKey,
  signature,
  enabled,
  changed,
  recovered,
  snapshot,
  save,
  clear,
}: Options) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSent = useRef<{ signature: string; pending: boolean } | null>(null);
  const pendingLocal = useRef<{ signature: string; raw: string } | null>(null);
  const cancel = useCallback(() => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  }, []);

  const reset = useCallback(() => {
    cancel();
    lastSent.current = null;
    pendingLocal.current = null;
    removeDraftBackup(localDraftKey);
  }, [cancel, localDraftKey]);

  // Mutation pending state and form re-renders must never restart the timer.
  const schedule = useEffectEvent(() => {
    const discardPending = () => {
      if (pendingLocal.current) {
        removeDraftBackup(localDraftKey, pendingLocal.current.raw);
        pendingLocal.current = null;
      }
    };

    if (!changed) {
      if (!pendingLocal.current && !lastSent.current) return;
      // Undo to a saved post. Don't resurrect the intermediate edit on reload.
      if (!recovered) {
        discardPending();
        if (lastSent.current) {
          lastSent.current = null;
          void clear().catch((error) =>
            console.error('Draft clear failed', error),
          );
        }
        return;
      }
    }
    const alreadySent = lastSent.current?.signature === signature;
    if (alreadySent && !lastSent.current?.pending) {
      discardPending();
      return;
    }

    const data = snapshot();
    const { contentJson, ...metadata } = data;
    const raw = writeDraftBackup(localDraftKey, {
      metadata: { ...metadata, publishedAt: metadata.publishedAt ?? null },
      contentJson,
      updatedAt: Date.now(),
    });
    pendingLocal.current = raw ? { signature, raw } : null;
    if (alreadySent) return;

    timer.current = setTimeout(async () => {
      timer.current = null;
      const request = { signature, pending: true };
      lastSent.current = request;
      try {
        await save(data);
        request.pending = false;
        if (
          lastSent.current === request &&
          pendingLocal.current?.signature === signature
        ) {
          discardPending();
        }
      } catch (error) {
        if (lastSent.current === request) lastSent.current = null;
        console.error('Draft sync failed', error);
      }
    }, DRAFT_SAVE_DELAY_MS);
  });

  useEffect(() => {
    if (enabled) schedule();
    return cancel;
  }, [cancel, changed, enabled, localDraftKey, recovered, signature]);

  return reset;
}
