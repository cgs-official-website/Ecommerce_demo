import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  [
    'inline-flex items-center justify-center gap-2 whitespace-nowrap',
    'font-semibold select-none cursor-pointer',
    'transition-[background-color,color,border-color,transform,box-shadow] duration-200 ease-out',
    'focus-visible:outline-none',
    'disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed',
    'active:translate-y-px',
    '[&_svg]:pointer-events-none [&_svg]:shrink-0',
  ],
  {
    variants: {
      variant: {
        primary: [
          'bg-primary text-primary-foreground',
          'hover:bg-primary-hover active:bg-primary-active',
          'shadow-xs hover:shadow-sm',
        ],
        secondary: [
          'bg-surface text-foreground border border-border-strong',
          'hover:bg-surface-sunken hover:border-foreground-muted/40 active:bg-surface-sunken',
        ],
        outline: [
          'bg-transparent text-foreground border border-border-strong',
          'hover:bg-surface-sunken hover:border-foreground-muted/40',
        ],
        ghost: ['bg-transparent text-foreground-secondary', 'hover:bg-surface-sunken hover:text-foreground'],
        accent: [
          'bg-accent text-accent-foreground',
          'hover:brightness-105 active:brightness-95',
        ],
        destructive: [
          'bg-error text-error-foreground',
          'hover:brightness-110 active:brightness-95',
        ],
        link: ['bg-transparent text-primary underline-offset-4 hover:underline px-0'],
        success: ['bg-success text-success-foreground hover:brightness-110 active:brightness-95'],
      },
      size: {
        sm: 'h-9 px-3 text-sm rounded-md',
        md: 'h-11 px-5 text-base rounded-md',
        lg: 'h-13 px-7 text-base rounded-lg',
        icon: 'h-11 w-11 rounded-md',
        'icon-sm': 'h-9 w-9 rounded-md',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = 'button', ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    )
  },
)
Button.displayName = 'Button'

export { Button, buttonVariants }
