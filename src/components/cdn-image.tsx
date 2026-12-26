import type { ComponentPropsWithoutRef } from 'react';
import { preload as preloadImage } from 'react-dom';
import { assetSources, isWebPImage, type ImageSource } from '@/lib/cdn';

type Props = Omit<ComponentPropsWithoutRef<'img'>, 'src' | 'srcSet'> & {
  src: string;
  alt: string;
  sources?: ImageSource[];
  preload?: boolean;
};

export function CDNImage({ src, alt, sources = assetSources(src), sizes, preload, loading, fetchPriority, decoding = 'async', ...props }: Props) {
  if (!isWebPImage(src) || sources.some((source) => !isWebPImage(source.src))) {
    throw new Error('Page images must be WebP files on cdn.0xmason.com.');
  }
  const srcSet = [...sources].sort((a, b) => a.width - b.width).map((source) => `${source.src} ${source.width}w`).join(', ') || undefined;
  const resolvedSizes = srcSet ? sizes : undefined;
  if (preload) preloadImage(src, { as: 'image', imageSrcSet: srcSet, imageSizes: resolvedSizes, fetchPriority: 'high' });
  return (
    <picture>
      <img
        {...props}
        src={src}
        srcSet={srcSet}
        sizes={resolvedSizes}
        alt={alt}
        decoding={decoding}
        loading={preload ? 'eager' : loading || 'lazy'}
        fetchPriority={preload ? 'high' : fetchPriority}
      />
    </picture>
  );
}
