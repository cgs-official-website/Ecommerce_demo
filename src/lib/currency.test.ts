import { describe, expect, it } from 'vitest'
import { formatINR } from '@/lib/currency'

describe('formatINR', () => {
  it('formats whole rupees with Indian grouping', () => {
    expect(formatINR(1299)).toBe('₹1,299')
    expect(formatINR(129999)).toBe('₹1,29,999')
  })

  it('formats paise when requested', () => {
    expect(formatINR(1299.5, { paise: true })).toBe('₹1,299.50')
  })
})
