import { useState } from 'react'
import { motion } from 'motion/react'
import { AppIcon, type IconName } from '@/components/common/AppIcon'
import { ThemeSwitcher } from '@/components/common/ThemeSwitcher'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input, Textarea } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { iconRegistry } from '@/components/common/icon-registry'
import { formatINR } from '@/lib/currency'
import { cn } from '@/lib/utils'
import { useResolvedTheme } from '@/hooks/use-resolved-theme'

/* ------------------------------------------------------------------ */
/* Section scaffolding                                                 */
/* ------------------------------------------------------------------ */

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string
  title: string
  description?: string
  children: React.ReactNode
}) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-border py-section first:border-t-0">
      <div className="mb-8 max-w-2xl space-y-2">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h2>
        {description ? <p className="text-foreground-secondary">{description}</p> : null}
      </div>
      {children}
    </section>
  )
}

function Swatch({ name, value }: { name: string; value: string }) {
  return (
    <div className="space-y-2">
      <div
        className="h-20 rounded-lg border border-border"
        style={{ backgroundColor: value }}
      />
      <p className="text-xs font-semibold text-foreground-secondary">{name}</p>
      <code className="block text-[11px] text-foreground-muted">{value}</code>
    </div>
  )
}

const SPACING = [4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96]
const RADII = [
  { name: 'xs', cls: 'rounded-xs' },
  { name: 'sm', cls: 'rounded-sm' },
  { name: 'md', cls: 'rounded-md' },
  { name: 'lg', cls: 'rounded-lg' },
  { name: 'xl', cls: 'rounded-xl' },
  { name: '2xl', cls: 'rounded-2xl' },
  { name: 'full', cls: 'rounded-full' },
]

const SEMANTIC_TOKENS = [
  'background',
  'surface',
  'surface-elevated',
  'surface-sunken',
  'foreground',
  'foreground-secondary',
  'foreground-muted',
  'foreground-inverse',
  'border',
  'border-strong',
  'primary',
  'primary-hover',
  'primary-active',
  'primary-foreground',
  'primary-subtle',
  'secondary',
  'accent',
  'highlight',
  'ring',
  'overlay',
  'skeleton',
  'success',
  'success-subtle',
  'error',
  'error-subtle',
  'warning',
  'warning-subtle',
  'info',
  'info-subtle',
  'discount',
  'price',
] as const

const ICON_NAMES = Object.keys(iconRegistry) as IconName[]

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export function DesignSystemPage() {
  const resolved = useResolvedTheme()
  const [demoInput, setDemoInput] = useState('')
  const [pressed, setPressed] = useState(false)

  return (
    <div className="container-page py-section">
      {/* Hero */}
      <header className="mb-16 max-w-3xl space-y-4 animate-fade-in-up">
        <Badge variant="primary">Design System · Phase 01</Badge>
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
          Golden Taupe Design System
        </h1>
        <p className="text-lg text-foreground-secondary">
          The visual foundation for the E-Commerce storefront — colours, typography, icons,
          spacing, motion and components. Active theme:{' '}
          <strong className="text-foreground">{resolved}</strong>.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <ThemeSwitcher />
          <Badge variant="outline">Mulish Variable</Badge>
          <Badge variant="outline">Lineicons</Badge>
          <Badge variant="outline">INR ₹</Badge>
        </div>
      </header>

      <div className="space-y-section">
        {/* Brand colours */}
        <Section
          id="brand"
          title="Brand colours"
          description="Approved immutable brand tokens. These hex values must never change."
        >
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Swatch name="Primary Gold" value="#D4AF37" />
            <Swatch name="Muted Olive" value="#BDB76B" />
            <Swatch name="Highlight Cream" value="#FDFBD4" />
            <Swatch name="Accent Copper" value="#CE8946" />
          </div>
        </Section>

        {/* Semantic tokens */}
        <Section
          id="tokens"
          title="Semantic colour tokens"
          description="Theme-aware tokens. Values shown reflect the currently resolved theme."
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {SEMANTIC_TOKENS.map((token) => (
              <div
                key={token}
                className="flex items-center gap-2.5 rounded-lg border border-border bg-surface p-2.5"
              >
                <span
                  className="h-8 w-8 shrink-0 rounded-md border border-border"
                  style={{ backgroundColor: `var(--color-${token})` }}
                />
                <code className="truncate text-[11px] font-semibold text-foreground-secondary">
                  {token}
                </code>
              </div>
            ))}
          </div>
        </Section>

        {/* Typography */}
        <Section
          id="typography"
          title="Typography"
          description="Mulish Variable is the only typeface. Sizes shown are the production scale."
        >
          <Card>
            <CardContent className="space-y-5">
              <p className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
                Display hero — ₹2,499 <span className="text-2xl font-bold">800</span>
              </p>
              <p className="text-3xl font-extrabold tracking-tight">Page title — 800</p>
              <p className="text-2xl font-bold">Section heading — 700</p>
              <p className="text-xl font-bold">Subheading — 700</p>
              <p className="text-lg font-semibold">Product title — 600</p>
              <p className="text-xl font-extrabold tabular-nums">Product price — {formatINR(2499)}</p>
              <p>
                Body text — 400. The quick brown fox jumps over the lazy dog. ₹1,29,999.00
                Handcrafted goods, delivered across India.
              </p>
              <p className="text-sm font-semibold">Navigation — 600 · Buttons — 700</p>
              <p className="text-xs font-medium text-foreground-secondary">
                Captions — 500 · {formatINR(1299.5, { paise: true })}
              </p>
            </CardContent>
          </Card>
        </Section>

        {/* Icons */}
        <Section
          id="icons"
          title="Icon inventory"
          description="Lineicons only, bundled locally — zero runtime API calls. Decorative icons are aria-hidden."
        >
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
            {ICON_NAMES.map((name) => (
              <div
                key={name}
                className="flex flex-col items-center gap-2 rounded-lg border border-border bg-surface p-3"
                title={name}
              >
                <AppIcon name={name} size="lg" />
                <code className="max-w-full truncate text-[10px] text-foreground-muted">{name}</code>
              </div>
            ))}
          </div>
        </Section>

        {/* Spacing */}
        <Section
          id="spacing"
          title="Spacing scale"
          description="4px-based spacing system."
        >
          <div className="space-y-2">
            {SPACING.map((px) => (
              <div key={px} className="flex items-center gap-4">
                <code className="w-12 text-right text-xs font-semibold text-foreground-muted">
                  {px}
                </code>
                <div className="h-4 rounded-sm bg-primary" style={{ width: px }} />
              </div>
            ))}
          </div>
        </Section>

        {/* Radius & elevation */}
        <Section id="radius" title="Radius & elevation" description="Moderate corner radii and soft shadows.">
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-3">
              <p className="text-sm font-semibold text-foreground-secondary">Border radius</p>
              <div className="flex flex-wrap gap-4">
                {RADII.map((r) => (
                  <div key={r.name} className="flex flex-col items-center gap-2">
                    <div className={cn('h-14 w-14 border-2 border-primary bg-primary-subtle', r.cls)} />
                    <code className="text-[11px] text-foreground-muted">{r.name}</code>
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-3">
              <p className="text-sm font-semibold text-foreground-secondary">Elevation</p>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {(['xs', 'sm', 'md', 'lg', 'xl'] as const).map((s) => (
                  <div
                    key={s}
                    className={cn(
                      'flex h-16 items-center justify-center rounded-lg bg-surface text-xs font-semibold text-foreground-secondary',
                      s === 'xs' && 'shadow-xs',
                      s === 'sm' && 'shadow-sm',
                      s === 'md' && 'shadow-md',
                      s === 'lg' && 'shadow-lg',
                      s === 'xl' && 'shadow-xl',
                    )}
                  >
                    {s}
                  </div>
                ))}
                <div className="shadow-pop flex h-16 items-center justify-center rounded-lg bg-surface text-xs font-semibold text-foreground-secondary">
                  pop
                </div>
              </div>
            </div>
          </div>
        </Section>

        {/* Buttons */}
        <Section
          id="buttons"
          title="Buttons"
          description="Variants, sizes and states. Gold primary uses dark foreground for WCAG AA contrast."
        >
          <Card>
            <CardContent className="space-y-6">
              <div className="flex flex-wrap items-center gap-3">
                <Button>Primary</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="accent">Accent</Button>
                <Button variant="destructive">Destructive</Button>
                <Button variant="success">Success</Button>
                <Button variant="link">Link</Button>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button size="sm">Small</Button>
                <Button size="md">Medium</Button>
                <Button size="lg">Large</Button>
                <Button size="icon" aria-label="Icon button">
                  <AppIcon name="heart" size="md" />
                </Button>
                <Button disabled>Disabled</Button>
              </div>
            </CardContent>
          </Card>
        </Section>

        {/* Inputs */}
        <Section
          id="inputs"
          title="Inputs"
          description="Focus rings, invalid states and disabled states."
        >
          <Card>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="ds-input" className="text-sm font-semibold">
                  Default
                </label>
                <Input
                  id="ds-input"
                  placeholder="Search products…"
                  value={demoInput}
                  onChange={(e) => setDemoInput(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="ds-invalid" className="text-sm font-semibold">
                  Invalid
                </label>
                <Input id="ds-invalid" invalid defaultValue="not-an-email" aria-describedby="ds-invalid-msg" />
                <p id="ds-invalid-msg" className="text-xs text-error">
                  Please enter a valid value.
                </p>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="ds-disabled" className="text-sm font-semibold">
                  Disabled
                </label>
                <Input id="ds-disabled" disabled placeholder="Unavailable" />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="ds-textarea" className="text-sm font-semibold">
                  Textarea
                </label>
                <Textarea id="ds-textarea" placeholder="Write a review…" />
              </div>
            </CardContent>
          </Card>
        </Section>

        {/* Badges */}
        <Section id="badges" title="Badges" description="Status, discount and promotional indicators.">
          <div className="flex flex-wrap gap-2">
            <Badge>Default</Badge>
            <Badge variant="primary">Primary</Badge>
            <Badge variant="discount">−40%</Badge>
            <Badge variant="success">In stock</Badge>
            <Badge variant="error">Out of stock</Badge>
            <Badge variant="warning">Low stock</Badge>
            <Badge variant="info">New</Badge>
            <Badge variant="outline">Outline</Badge>
            <Badge variant="highlight">Featured</Badge>
          </div>
        </Section>

        {/* Motion */}
        <Section
          id="motion"
          title="Motion"
          description="Micro 120ms · Standard 220ms · Overlay 320ms · Page 420ms. Respects prefers-reduced-motion."
        >
          <Card>
            <CardContent className="flex flex-wrap items-center gap-4">
              <Button onClick={() => setPressed((p) => !p)}>Toggle demo</Button>
              <motion.div
                animate={{
                  x: pressed ? 120 : 0,
                  backgroundColor: pressed ? 'var(--color-accent)' : 'var(--color-primary)',
                }}
                transition={{ duration: 0.32, ease: [0.2, 0, 0, 1] }}
                className="flex h-14 w-14 items-center justify-center rounded-xl text-primary-foreground shadow-md"
              >
                <AppIcon name="arrowRight" size="lg" />
              </motion.div>
              <div className="flex-1 animate-fade-in-up rounded-lg border border-border bg-surface-sunken p-4 text-sm text-foreground-secondary">
                fade-in-up preset (page transition)
              </div>
              <div className="animate-scale-in rounded-lg border border-border bg-surface p-4 text-sm shadow-md">
                scale-in preset (overlay)
              </div>
              <Skeleton className="h-14 w-40" />
            </CardContent>
          </Card>
        </Section>

        {/* Responsive */}
        <Section
          id="responsive"
          title="Responsive layout"
          description="Fluid from 320px to 2560px+. Resize to verify."
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {Array.from({ length: 12 }, (_, i) => (
              <div
                key={i}
                className="flex aspect-square items-center justify-center rounded-xl border border-border bg-surface font-bold text-foreground-muted"
              >
                {i + 1}
              </div>
            ))}
          </div>
        </Section>
      </div>
    </div>
  )
}
