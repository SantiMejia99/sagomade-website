import React, { useState, useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { usePageScroller, usePageWidthStep } from '@/lib/page-scroller';
import manifest from '@/data/imageManifest.json';

// Written by scripts/image_variants.py: the size of each project image and the widths of its smaller copies.
const IMAGES: Record<string, { w: number; h: number; variants: number[] } | undefined> = manifest;

// The project page's image column: 1184px wide from 1280px up, the viewport minus its side padding below that.
const SIZES = '(min-width: 1280px) 1184px, calc(100vw - 6rem)';

// The same column in a page that has its own scroll container, by page width. Rounded up, so an image is never too small.
const PAGE_STEPS = [480, 800, 1120];
const PAGE_SIZES = ['384px', '704px', '1024px', '1184px'];

function responsiveProps(src: string | undefined, sizes: string) {
  const image = src ? IMAGES[src] : undefined;
  if (!src || !image) return {};
  const candidates = image.variants.map(width => `${src.replace(/\.webp$/, `-${width}.webp`)} ${width}w`);
  return {
    width: image.w,
    height: image.h,
    srcSet: [...candidates, `${src} ${image.w}w`].join(', '),
    sizes,
  };
}

interface ImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  aspectRatio?: '1/1' | '4/3' | '16/9' | '3/2' | 'natural';
  className?: string;
  containerClassName?: string;
}

export function Image({ src, alt, aspectRatio = '1/1', className, containerClassName, ...props }: ImageProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const pageStep = usePageWidthStep(PAGE_STEPS);
  const sizes = usePageScroller() ? PAGE_SIZES[pageStep] : SIZES;

  const handleLoad = () => {
    setIsLoading(false);
    setHasError(false);
  };

  const handleError = () => {
    setIsLoading(false);
    setHasError(true);
  };

  // A cached image can finish loading before React attaches handlers; catch that case on mount.
  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete && img.naturalWidth > 0) setIsLoading(false);
  }, [src]);

  const aspectRatioClasses = {
    natural: 'aspect-auto',
    '1/1': 'aspect-square',
    '4/3': 'aspect-[4/3]',
    '16/9': 'aspect-video',
    '3/2': 'aspect-[3/2]',
  };

  return (
    <div
      className={cn(
        'relative overflow-hidden bg-muted rounded-none',
        aspectRatioClasses[aspectRatio],
        containerClassName
      )}
    >
      {/* Loading skeleton */}
      {isLoading && <div className='absolute inset-0 bg-gradient-to-r from-muted/50 to-muted animate-pulse' />}

      {/* Image */}
      <img
        ref={imgRef}
        {...responsiveProps(src, sizes)}
        src={src}
        alt={alt}
        className={cn(
          'w-full h-full object-cover transition-opacity duration-300',
          // A failed image stays invisible, so the browser's broken-image icon never shows.
          isLoading || hasError ? 'opacity-0' : 'opacity-100',
          className
        )}
        loading='lazy'
        onLoad={handleLoad}
        onError={handleError}
        {...props}
      />
    </div>
  );
}
