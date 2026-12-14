import type { Meta, StoryObj } from '@storybook/react-vite'
import { Input, Textarea } from './input'

const meta = {
  title: 'UI/Input',
  component: Input,
  tags: ['autodocs'],
} satisfies Meta<typeof Input>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = { args: { placeholder: 'Search products…' } }
export const Invalid: Story = { args: { invalid: true, defaultValue: 'bad-value' } }
export const Disabled: Story = { args: { disabled: true, placeholder: 'Unavailable' } }

export const TextareaStory: StoryObj<typeof Textarea> = {
  render: () => <Textarea placeholder="Write a review…" />,
}
