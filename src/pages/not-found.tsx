import { Link } from 'react-router-dom'
import { AppIcon } from '@/components/common/AppIcon'
import { buttonVariants } from '@/components/ui/button'

export function NotFoundPage() {
  return (
    <section className="container-page flex flex-col items-center gap-4 py-section text-center">
      <AppIcon name="search" size="xl" className="text-foreground-muted" />
      <h1 className="text-3xl font-extrabold">Page not found</h1>
      <p className="text-foreground-secondary">The page you're looking for doesn't exist.</p>
      <Link to="/" className={buttonVariants()}>
        Back to home
      </Link>
    </section>
  )
}
