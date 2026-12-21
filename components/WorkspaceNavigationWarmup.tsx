'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useWorkspaceVerification } from '@/hooks/useWorkspace';
import { useWorkspaceAuthors } from '@/hooks/useAuthor';
import { useUserCategories } from '@/hooks/useCategory';
import { useWorkspaceTags } from '@/hooks/useTag';
import { DEFAULT_WORKSPACE_ROUTE } from '@/lib/navigation';
import { getWorkspacePath } from '@/lib/utils';

export function WorkspaceNavigationWarmup({
  workspaceSlug,
}: {
  workspaceSlug?: string;
}) {
  const router = useRouter();
  const { data: workspace } = useWorkspaceVerification(workspaceSlug);
  const activeWorkspaceSlug = workspace?.slug ?? '';

  useWorkspaceAuthors(activeWorkspaceSlug);
  useUserCategories(activeWorkspaceSlug);
  useWorkspaceTags(activeWorkspaceSlug);

  useEffect(() => {
    if (!activeWorkspaceSlug) return;

    const basePath = getWorkspacePath(activeWorkspaceSlug, DEFAULT_WORKSPACE_ROUTE);
    const commonRoutes = [
      basePath,
      getWorkspacePath(activeWorkspaceSlug, 'editor'),
      getWorkspacePath(activeWorkspaceSlug, 'posts'),
      getWorkspacePath(activeWorkspaceSlug, 'authors'),
      getWorkspacePath(activeWorkspaceSlug, 'categories'),
      getWorkspacePath(activeWorkspaceSlug, 'tags'),
      getWorkspacePath(activeWorkspaceSlug, 'keys'),
    ];

    commonRoutes.forEach((route) => {
      void router.prefetch(route);
    });
  }, [activeWorkspaceSlug, router]);

  return null;
}
