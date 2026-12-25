import type { Meta, StoryObj } from '@storybook/react-vite';
import { Plus } from 'lucide-react';
import { Button } from './button';

const meta = {
  title: 'Design System/Button',
  component: Button,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { children: <><Plus size={16} /> Add transaction</> } };
export const Secondary: Story = { args: { variant: 'secondary', children: 'Cancel' } };
export const Destructive: Story = { args: { variant: 'destructive', children: 'Reset demo' } };
export const Small: Story = { args: { size: 'sm', variant: 'secondary', children: 'Review' } };
