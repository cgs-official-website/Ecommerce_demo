import { AppIcon } from '@/components/common/AppIcon'
import { cn } from '@/lib/utils'

interface RatingStarsProps {
  rating: number
  className?: string
  size?: 'xs' | 'sm' | 'md'
}

const STAR_SIZE = { xs: 11, sm: 13, md: 15 } as const

/** Renders a rating as full/half/empty Lineicons stars. */
export function RatingStars({ rating, className, size = 'sm' }: RatingStarsProps) {
  const px = STAR_SIZE[size]
  const rounded = Math.round(rating * 2) / 2
  const full = Math.floor(rounded)
  const half = rounded % 1 !== 0
  const empty = 5 - full - (half ? 1 : 0)

  return (
    <span
      className={cn('inline-flex items-center gap-0.5 text-warning', className)}
      role="img"
      aria-label={`Rated ${rating} out of 5`}
    >
      {Array.from({ length: full }).map((_, i) => (
        <AppIcon key={`f${i}`} name="starFill" size={px} />
      ))}
      {half && <AppIcon name="starHalf" size={px} />}
      {Array.from({ length: empty }).map((_, i) => (
        <AppIcon key={`e${i}`} name="starEmpty" size={px} />
      ))}
    </span>
  )
}
