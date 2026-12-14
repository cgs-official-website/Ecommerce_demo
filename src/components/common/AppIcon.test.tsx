import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AppIcon } from '@/components/common/AppIcon'
import { iconRegistry, type IconName } from '@/components/common/icon-registry'

describe('AppIcon', () => {
  it('renders an svg for a registry icon', () => {
    const { container } = render(<AppIcon name="cart" />)
    const svg = container.querySelector('svg')
    expect(svg).toBeInTheDocument()
    expect(svg).toHaveAttribute('aria-hidden', 'true')
  })

  it('exposes an accessible name when label is provided', () => {
    render(<AppIcon name="search" label="Search products" />)
    expect(screen.getByRole('img', { name: 'Search products' })).toBeInTheDocument()
  })

  it('applies numeric pixel size', () => {
    const { container } = render(<AppIcon name="starFill" size={40} />)
    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('width', '40')
    expect(svg).toHaveAttribute('height', '40')
  })

  it('registry contains only non-empty icon data', () => {
    const names = Object.keys(iconRegistry) as IconName[]
    expect(names.length).toBeGreaterThan(50)
    for (const name of names) {
      expect(iconRegistry[name].body?.length ?? 0).toBeGreaterThan(0)
    }
  })

  it('every icon declares explicit width and height (prevents viewBox cropping)', () => {
    // @iconify/react defaults missing dimensions to 16×16, which crops any
    // artwork authored on a larger grid. All assets must carry explicit dims.
    for (const [name, icon] of Object.entries(iconRegistry)) {
      expect(typeof icon.width, `${name}.width`).toBe('number')
      expect(typeof icon.height, `${name}.height`).toBe('number')
      expect(icon.width, `${name}.width`).toBeGreaterThan(0)
      expect(icon.height, `${name}.height`).toBeGreaterThan(0)
    }
  })

  it('all 14 category icons resolve to registry entries with artwork', () => {
    const required = [
      'monitor', 'mobile', 'laptop', 'tShirt', 'dress', 'shoe', 'home', 'sofa',
      'basketShopping3', 'brush2', 'dumbbell', 'watchBeat1', 'notebook1', 'gamePadModern1',
    ] as IconName[]
    for (const name of required) {
      expect(iconRegistry[name], name).toBeDefined()
      expect(iconRegistry[name].body.length).toBeGreaterThan(0)
    }
  })
})
