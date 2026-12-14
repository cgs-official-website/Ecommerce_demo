import { useState } from 'react'
import { cn } from '@/lib/utils'

interface ProductImageProps {
  src: string
  alt: string
  className?: string
  imgClassName?: string
}

/** Product/category image with graceful SVG fallback for missing assets. */
export function ProductImage({ src, alt, className, imgClassName }: ProductImageProps) {
  const [failed, setFailed] = useState(false)
  return (
    <div className={cn('relative overflow-hidden bg-surface-sunken', className)}>
      <img
        src={failed ? '/images/fallback.svg' : src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className={cn('h-full w-full object-cover', imgClassName)}
      />
    </div>
  )
}
