import * as React from 'react';
import type { PostMetadata } from '@/types/editor';
import type { TiptapHandle } from '@/components/editor/Tiptap';

export type EditorContextValue = {
  isExpanded: boolean;
  setIsExpanded: (value: boolean) => void;
  metadata: PostMetadata;
  setMetadata: React.Dispatch<React.SetStateAction<PostMetadata>>;
  onTitleChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  editorRef: (handle: TiptapHandle | null) => void;
  editor: TiptapHandle['editor'];
  localDraftKey: string;
  hasRecoveredDraft: boolean;
  setHasRecoveredDraft: (value: boolean) => void;
  workspaceSlug: string;
  postSlug?: string;
  isEditing: boolean;
  originalPublishedAt?: Date;
  originalSlug?: string;
  originalMetadata: PostMetadata | null;
  setOriginalMetadata: React.Dispatch<
    React.SetStateAction<PostMetadata | null>
  >;
  originalContent: string | null;
  setOriginalContent: React.Dispatch<React.SetStateAction<string | null>>;
  shouldSkipBlockerRef: { current: boolean };
  saveRef: React.RefObject<(() => void) | null>;
  hasUnsavedChangesRef: React.RefObject<(() => boolean) | null>;
};

const EditorContext = React.createContext<EditorContextValue | null>(null);

export function EditorProvider({
  value,
  children,
}: {
  value: EditorContextValue;
  children: React.ReactNode;
}) {
  return (
    <EditorContext.Provider value={value}>{children}</EditorContext.Provider>
  );
}

export function useEditorContext(): EditorContextValue {
  const ctx = React.useContext(EditorContext);
  if (!ctx) {
    throw new Error('useEditorContext must be used within an EditorProvider');
  }
  return ctx;
}
