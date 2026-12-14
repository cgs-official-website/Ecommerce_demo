import type { Meta, StoryObj } from '@storybook/react-vite'
import { Badge } from './badge'

const meta = {
  title: 'UI/Badge',
  component: Badge,
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['default', 'primary', 'discount', 'success', 'error', 'warning', 'info', 'outline', 'highlight'],
    },
  },
} satisfies Meta<typeof Badge>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = { args: { children: 'Default' } }
export const Discount: Story = { args: { children: '−40%', variant: 'discount' } }
export const Success: Story = { args: { children: 'In stock', variant: 'success' } }
export const All: Story = {
  render: () => (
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
  ),
}
