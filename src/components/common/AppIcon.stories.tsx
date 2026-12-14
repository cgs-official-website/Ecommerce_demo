import type { Meta, StoryObj } from '@storybook/react-vite'
import { AppIcon } from './AppIcon'
import { iconRegistry, type IconName } from './icon-registry'

const meta = {
  title: 'UI/AppIcon',
  component: AppIcon,
  tags: ['autodocs'],
  argTypes: {
    name: { control: 'select', options: Object.keys(iconRegistry) as IconName[] },
    size: { control: 'select', options: ['xs', 'sm', 'md', 'lg', 'xl', 'category'] },
  },
  args: { name: 'cart', size: 'md' },
} satisfies Meta<typeof AppIcon>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Sizes: Story = {
  render: () => (
    <div className="flex items-end gap-4">
      {(['xs', 'sm', 'md', 'lg', 'xl', 'category'] as const).map((size) => (
        <div key={size} className="flex flex-col items-center gap-1">
          <AppIcon name="cart" size={size} />
          <code className="text-[10px] text-foreground-muted">{size}</code>
        </div>
      ))}
    </div>
  ),
}

export const WithLabel: Story = {
  args: { name: 'search', label: 'Search products' },
}

export const Inventory: Story = {
  render: () => (
    <div className="grid max-w-3xl grid-cols-4 gap-3 sm:grid-cols-8">
      {(Object.keys(iconRegistry) as IconName[]).map((name) => (
        <div
          key={name}
          className="flex flex-col items-center gap-1 rounded-lg border border-border bg-surface p-2"
          title={name}
        >
          <AppIcon name={name} size="md" />
          <code className="max-w-full truncate text-[9px] text-foreground-muted">{name}</code>
        </div>
      ))}
    </div>
  ),
}
