import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { useCatalog } from '@/hooks/use-catalog'
import { AppIcon } from '@/components/common/AppIcon'
import { ProductCard } from '@/components/storefront/product-card'
import { ProductImage } from '@/components/storefront/product-image'
import { buttonVariants } from '@/components/ui/button'
import { cn, slugify } from '@/lib/utils'
import type { Product } from '@/types/product'

/* ---------------- Section helpers ---------------- */

function SectionHeading({
  title,
  subtitle,
  to,
  linkLabel = 'View all',
}: {
  title: string
  subtitle?: string
  to?: string
  linkLabel?: string
}) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-foreground-secondary">{subtitle}</p>}
      </div>
      {to && (
        <Link
          to={to}
          className="flex shrink-0 items-center gap-1 text-sm font-bold text-primary hover:underline"
        >
          {linkLabel} <AppIcon name="arrowRight" size="sm" />
        </Link>
      )}
    </div>
  )
}

function ProductGrid({ products }: { products: Product[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
      {products.map((p, i) => (
        <motion.li
          key={p.id}
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.3, delay: i * 0.05 }}
        >
          <ProductCard product={p} />
        </motion.li>
      ))}
    </ul>
  )
}

/* ---------------- Page ---------------- */

export function HomePage() {
  const { visible, activeCategories, activeBrands } = useCatalog()

  // New Arrivals — newest first by catalogue arrival date.
  const newArrivals = [...visible]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 4)

  // Recommended — deterministic catalogue ranking (rating × review depth),
  // de-duplicated against New Arrivals where the catalogue allows it.
  const newIds = new Set(newArrivals.map((p) => p.id))
  const ranked = [...visible].sort(
    (a, b) => b.rating * Math.log10(b.reviewCount + 1) - a.rating * Math.log10(a.reviewCount + 1),
  )
  const recommended = [
    ...ranked.filter((p) => !newIds.has(p.id)),
    ...ranked.filter((p) => newIds.has(p.id)),
  ].slice(0, 4)

  const brands = activeBrands.slice(0, 12)

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0">
          <ProductImage
            src="/images/hero/hero-1.jpg"
            alt=""
            className="h-full w-full"
            imgClassName="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-background/30" />
        </div>
        <div className="container-page relative py-16 sm:py-24 lg:py-28">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.32, 0.72, 0, 1] }}
            className="max-w-xl"
          >
            <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-border bg-surface/80 px-3 py-1 text-xs font-bold uppercase tracking-wider text-foreground-secondary backdrop-blur">
              <AppIcon name="starFat" size="sm" className="text-primary" />
              Curated shopping, simplified
            </p>
            <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              Everything you love, delivered.
            </h1>
            <p className="mt-4 max-w-md text-base text-foreground-secondary sm:text-lg">
              Electronics, fashion, home essentials and more — one storefront, honest prices,
              fast delivery.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/products" className={cn(buttonVariants({ size: 'lg' }))}>
                Shop now
                <AppIcon name="arrowRight" size="sm" />
              </Link>
              <a href="#categories" className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }))}>
                Explore categories
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      <div className="container-page space-y-section">
        {/* Shop by category */}
        <section id="categories" className="scroll-mt-28">
          <SectionHeading title="Shop by category" subtitle="Everything under one roof" to="/products" />
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-4 lg:grid-cols-7">
            {activeCategories.map((c, i) => (
              <motion.div
                key={c.slug}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.3, delay: i * 0.03 }}
              >
                <Link
                  to={`/category/${c.slug}`}
                  className="group flex flex-col items-center gap-2.5 rounded-xl border border-border bg-surface p-4 text-center shadow-xs transition-[box-shadow,transform] hover:-translate-y-0.5 hover:shadow-md"
                >
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-subtle text-primary transition-transform duration-300 group-hover:scale-110">
                    <AppIcon name={c.icon} size="category" />
                  </span>
                  <span className="text-sm font-bold leading-tight">{c.name}</span>
                </Link>
              </motion.div>
            ))}
          </div>
        </section>

        {/* New arrivals */}
        <section>
          <SectionHeading
            title="New arrivals"
            subtitle="Fresh to the catalogue"
            to="/products?sort=newest"
          />
          <ProductGrid products={newArrivals} />
        </section>

        {/* Recommended for you */}
        <section>
          <SectionHeading
            title="Recommended for you"
            subtitle="Top-rated picks from the catalogue"
            to="/products?sort=rating"
          />
          <ProductGrid products={recommended} />
        </section>

        {/* Popular brands */}
        <section>
          <SectionHeading title="Popular brands" subtitle="Trusted names, one storefront" to="/products" />
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {brands.map((b, i) => (
              <motion.div
                key={b.slug}
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.03 }}
              >
                <Link
                  to={`/products?brand=${encodeURIComponent(b.slug || slugify(b.name))}`}
                  className="flex h-16 items-center justify-center rounded-xl border border-border bg-surface px-3 text-center text-sm font-extrabold tracking-wide text-foreground-secondary shadow-xs transition-colors hover:border-primary hover:text-foreground"
                >
                  {b.name}
                </Link>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Benefits */}
        <section className="grid gap-4 rounded-2xl border border-border bg-surface p-6 shadow-xs sm:grid-cols-2 lg:grid-cols-4 sm:p-8">
          {[
            { icon: 'truckDelivery1' as const, title: 'Free delivery', desc: 'On orders above ₹499 across India' },
            { icon: 'refreshCircle1Clockwise' as const, title: 'Easy returns', desc: '7-day hassle-free returns' },
            { icon: 'shield2Check' as const, title: 'Secure payments', desc: 'UPI, cards & COD — demo checkout' },
            { icon: 'headphone' as const, title: 'Support', desc: 'Mon–Sat, 9am–9pm IST' },
          ].map((b) => (
            <div key={b.title} className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary-subtle text-primary">
                <AppIcon name={b.icon} size="lg" />
              </span>
              <div>
                <p className="font-extrabold">{b.title}</p>
                <p className="mt-0.5 text-sm text-foreground-secondary">{b.desc}</p>
              </div>
            </div>
          ))}
        </section>
      </div>
    </>
  )
}
