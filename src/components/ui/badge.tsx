import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-wide',
  {
    variants: {
      variant: {
        default: 'bg-primary-subtle text-foreground',
        primary: 'bg-primary text-primary-foreground',
        discount: 'bg-discount text-discount-foreground',
        success: 'bg-success-subtle text-success',
        error: 'bg-error-subtle text-error',
        warning: 'bg-warning-subtle text-warning',
        info: 'bg-info-subtle text-info',
        outline: 'border border-border-strong text-foreground-secondary bg-transparent',
        highlight: 'bg-highlight text-highlight-foreground',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
