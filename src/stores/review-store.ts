import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ProductReview } from '@/types/admin'

/**
 * Shared review store — customer-submitted and seeded demo reviews.
 * Product pages show only APPROVED reviews; admin moderates the rest.
 */

interface ReviewState {
  reviews: ProductReview[]
  addReview: (r: Omit<ProductReview, 'id' | 'status' | 'createdAt'>) => ProductReview
  setStatus: (id: string, status: ProductReview['status']) => void
  deleteReview: (id: string) => void
}

function seedReviews(): ProductReview[] {
  const day = 24 * 3600 * 1000
  const now = Date.now()
  const mk = (
    id: string,
    productId: string,
    name: string,
    rating: number,
    text: string,
    daysAgo: number,
    status: ProductReview['status'] = 'approved',
  ): ProductReview => ({
    id,
    productId,
    customerName: name,
    rating,
    text,
    status,
    createdAt: new Date(now - daysAgo * day).toISOString(),
  })

  return [
    mk('rev-1', 'mo-001', 'Priya Nair', 5, 'Excellent camera quality for the price. Battery easily lasts a full day with heavy use.', 12),
    mk('rev-2', 'mo-001', 'Rohan Mehta', 4, 'Great display and smooth performance. Wish the charger was faster.', 30),
    mk('rev-3', 'mo-001', 'Sneha Kulkarni', 3, 'Decent phone overall. Low-light photos could be better.', 45, 'approved'),
    mk('rev-4', 'el-001', 'Arjun Patel', 5, 'The ANC is genuinely impressive for this price range. Very comfortable for long calls.', 8),
    mk('rev-5', 'el-001', 'Meera Iyer', 4, 'Good soundstage, slightly bass-heavy. App EQ helps a lot.', 21),
    mk('rev-6', 'el-004', 'Karan Singh', 5, 'Battery life is as advertised — went 9 days without charging.', 15),
    mk('rev-7', 'el-006', 'Divya Rao', 4, 'Lightweight and the keyboard is superb. Display could be brighter outdoors.', 25),
    mk('rev-8', 'el-008', 'Ishaan Bose', 5, 'Worth every rupee. Instant app launches and the trackpad is best-in-class.', 40),
    mk('rev-9', 'mo-002', 'Ananya Gupta', 5, 'The 3x zoom camera is fantastic. Feels premium in hand.', 5),
    mk('rev-10', 'el-002', 'Vikram Joshi', 3, 'Call quality is average in noisy areas. ANC is decent indoors.', 18, 'pending'),
    mk('rev-11', 'el-003', 'Neha Sharma', 2, 'Speaker distorts at max volume. Works fine at 70%.', 60, 'hidden'),
    mk('rev-12', 'el-005', 'Farhan Ali', 5, 'Gorgeous watch. The leather strap quality is a pleasant surprise.', 33),
  ]
}

export const useReviewStore = create<ReviewState>()(
  persist(
    (set) => ({
      reviews: seedReviews(),

      addReview: (r) => {
        const review: ProductReview = {
          ...r,
          id: `rev-${Date.now().toString(36)}`,
          status: 'pending',
          createdAt: new Date().toISOString(),
        }
        set((s) => ({ reviews: [review, ...s.reviews] }))
        return review
      },

      setStatus: (id, status) =>
        set((s) => ({ reviews: s.reviews.map((r) => (r.id === id ? { ...r, status } : r)) })),

      deleteReview: (id) => set((s) => ({ reviews: s.reviews.filter((r) => r.id !== id) })),
    }),
    {
      name: 'ecom.reviews',
      version: 1,
      partialize: (s) => ({ reviews: s.reviews }),
      merge: (persisted, current) => ({
        ...current,
        reviews: (persisted as { reviews?: ProductReview[] } | undefined)?.reviews ?? current.reviews,
      }),
    },
  ),
)
