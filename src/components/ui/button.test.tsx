import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Button } from '@/components/ui/button'

describe('Button', () => {
  it('renders children and handles clicks', () => {
    let clicks = 0
    render(<Button onClick={() => clicks++}>Add to cart</Button>)

    fireEvent.click(screen.getByRole('button', { name: 'Add to cart' }))
    expect(clicks).toBe(1)
  })

  it('does not fire clicks when disabled', () => {
    let clicks = 0
    render(
      <Button disabled onClick={() => clicks++}>
        Disabled
      </Button>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Disabled' }))
    expect(clicks).toBe(0)
  })
})
