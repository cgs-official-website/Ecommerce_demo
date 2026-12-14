import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from './button'
import { AppIcon } from '@/components/common/AppIcon'

const meta = {
  title: 'UI/Button',
  component: Button,
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['primary', 'secondary', 'outline', 'ghost', 'accent', 'destructive', 'success', 'link'],
    },
    size: { control: 'select', options: ['sm', 'md', 'lg', 'icon', 'icon-sm'] },
  },
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

export const Primary: Story = { args: { children: 'Add to cart', variant: 'primary' } }
export const Secondary: Story = { args: { children: 'Save for later', variant: 'secondary' } }
export const Outline: Story = { args: { children: 'Compare', variant: 'outline' } }
export const Ghost: Story = { args: { children: 'Learn more', variant: 'ghost' } }
export const Accent: Story = { args: { children: 'Deal of the day', variant: 'accent' } }
export const Destructive: Story = { args: { children: 'Remove', variant: 'destructive' } }
export const WithIcon: Story = {
  args: { children: 'Wishlist', variant: 'outline' },
  render: (args) => (
    <Button {...args}>
      <AppIcon name="heart" size="sm" /> {args.children}
    </Button>
  ),
}
export const Disabled: Story = { args: { children: 'Out of stock', disabled: true } }
export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <Button size="sm">Small</Button>
      <Button size="md">Medium</Button>
      <Button size="lg">Large</Button>
      <Button size="icon" aria-label="Like">
        <AppIcon name="heart" size="md" />
      </Button>
    </div>
  ),
}
