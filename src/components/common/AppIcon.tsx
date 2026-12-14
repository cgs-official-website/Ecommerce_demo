import { Icon } from '@iconify/react'
import { cn } from '@/lib/utils'
import { iconRegistry, type IconName } from './icon-registry'

export type { IconName }

export type IconSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'category'

const SIZE_MAP: Record<IconSize, number> = {
  xs: 12,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 32,
  category: 44,
}

export interface AppIconProps {
  /** Semantic icon name from the Lineicons registry. */
  name: IconName
  size?: IconSize | number
  className?: string
  /**
   * Accessible label. When provided the icon is exposed to assistive
   * technology (role="img"); otherwise it is decorative and aria-hidden.
   */
  label?: string
}

/**
 * Centralized, strongly-typed icon component backed by locally bundled
 * Lineicons data — no runtime Iconify API calls.
 */
export function AppIcon({ name, size = 'md', className, label }: AppIconProps) {
  const px = typeof size === 'number' ? size : SIZE_MAP[size]
  const data = iconRegistry[name]

  return (
    <Icon
      icon={data}
      width={px}
      height={px}
      className={cn('shrink-0', className)}
      aria-hidden={label ? false : true}
      role={label ? 'img' : undefined}
      aria-label={label}
    />
  )
}
