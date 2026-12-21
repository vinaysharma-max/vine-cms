import { z } from 'zod';
import type { EditorDraftRecord } from '@/hooks/useEditorPersistence';
import type { ProseMirrorJSON } from '@/components/editor/persistence';
import { postMetadataSchema } from '@/lib/validations/post';

// An unfinished draft can have an empty title or an incomplete slug.
const backupSchema = z.object({
  updatedAt: z.number(),
  metadata: postMetadataSchema.extend({
    title: z.string(),
    slug: z.string(),
    excerpt: z.string(),
    publishedAt: z.number().nullable(),
  }),
  contentJson: z.custom<ProseMirrorJSON>(
    (value) =>
      !!value &&
      typeof value === 'object' &&
      'type' in value &&
      value.type === 'doc' &&
      (!('content' in value) || Array.isArray(value.content)),
  ),
});

export function latestDraft(
  local: EditorDraftRecord | null,
  remote: EditorDraftRecord | null | undefined,
  postUpdatedAt: number,
) {
  const latest =
    local && local.updatedAt > (remote?.updatedAt ?? 0) ? local : remote;
  return latest && latest.updatedAt > postUpdatedAt ? latest : null;
}

export function readDraftBackup(key: string): EditorDraftRecord | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? backupSchema.parse(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function writeDraftBackup(key: string, draft: EditorDraftRecord) {
  try {
    const raw = JSON.stringify(draft);
    localStorage.setItem(key, raw);
    return raw;
  } catch {
    // Private browsing and storage quotas must not block Convex saves.
    return null;
  }
}

export function removeDraftBackup(key: string, expected?: string) {
  try {
    // A slower request may finish after a new edit or a save in another tab.
    if (expected === undefined || localStorage.getItem(key) === expected) {
      localStorage.removeItem(key);
    }
  } catch {
    // Storage may be disabled.
  }
}
