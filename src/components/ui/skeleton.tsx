import { cn } from '@/lib/utils'

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Render as a different element, e.g. 'span' for inline skeletons. */
  as?: 'div' | 'span'
}

/** Animated placeholder that respects prefers-reduced-motion via globals.css. */
function Skeleton({ className, as: Comp = 'div', ...props }: SkeletonProps) {
  return (
    <Comp
      aria-hidden="true"
      className={cn('skeleton-shimmer rounded-md', className)}
      {...props}
    />
  )
}

export { Skeleton }
