import { NodeViewWrapper } from '@tiptap/react';
import { useCallback, useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { thumbHashToDataURL } from 'thumbhash';
import { useWorkspaceSlug } from '@/hooks/useWorkspaceSlug';
import { useMediaItem } from '@/hooks/useMedia';
import type { NodeViewProps } from '@tiptap/react';
import { ImageIcon } from 'lucide-react';

export function ImageNodeView({ node, updateAttributes, selected }: NodeViewProps) {
  const src = node.attrs.src;
  const alt = (node.attrs.alt as string) || '';
  const mediaId = node.attrs['data-media-id'];
  const workspaceSlug = useWorkspaceSlug();

  const [imageLoaded, setImageLoaded] = useState(false);
  const media = useMediaItem(workspaceSlug || '', mediaId);
  const aspectRatio = media?.aspectRatio;
  const placeholderUrl = useMemo(() => {
    if (!media?.thumbhashBase64 || imageLoaded) return null;
    try {
      const bytes = Uint8Array.from(atob(media.thumbhashBase64), (c) => c.charCodeAt(0));
      return thumbHashToDataURL(bytes);
    } catch {
      return null;
    }
  }, [media, imageLoaded]);

  const handleImageLoad = () => {
    setImageLoaded(true);
  };

  const handleAltChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      updateAttributes({ alt: e.target.value });
    },
    [updateAttributes],
  );

  const containerStyle = aspectRatio
    ? { aspectRatio: aspectRatio.toString() }
    : undefined;

  return (
    <NodeViewWrapper className='tiptap-image-wrapper'>
      <div
        className={cn(
          'relative overflow-hidden rounded-lg ring-offset-background transition-shadow',
          selected && 'ring-2 ring-primary ring-offset-2',
        )}
        style={containerStyle}
      >
        {placeholderUrl && !imageLoaded && (
          <img
            src={placeholderUrl}
            alt=''
            className='absolute inset-0 w-full h-full object-cover'
            aria-hidden='true'
          />
        )}
        <img
          src={src}
          alt={alt}
          className={cn(
            'tiptap-image w-full h-full object-cover transition-opacity duration-300',
            imageLoaded ? 'opacity-100' : 'opacity-0',
          )}
          onLoad={handleImageLoad}
        />
      </div>
      {selected && (
        <div className='mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground'>
          <ImageIcon className='h-3 w-3 shrink-0' />
          <input
            type='text'
            value={alt}
            onChange={handleAltChange}
            placeholder='Add alt text for accessibility...'
            className='flex-1 bg-transparent outline-none placeholder:text-muted-foreground/60'
          />
        </div>
      )}
    </NodeViewWrapper>
  );
}
